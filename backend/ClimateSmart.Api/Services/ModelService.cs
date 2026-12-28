using ClimateSmart.Api.Data;
using ClimateSmart.Api.Dtos;
using ClimateSmart.Api.Entities;
using ClimateSmart.Api.Processing;
using ClimateSmart.Api.Storage;
using Microsoft.EntityFrameworkCore;

namespace ClimateSmart.Api.Services;

public class ModelService
{
    private readonly AppDbContext _db;
    private readonly IFileStorage _storage;
    private readonly IModelProcessingQueue _queue;
    private readonly IConfiguration _config;
    private static readonly HashSet<string> Allowed = new(StringComparer.OrdinalIgnoreCase)
        { ".fbx", ".glb", ".gltf", ".obj", ".ifc", ".skp", ".rvt" };

    public ModelService(AppDbContext db, IFileStorage storage, IModelProcessingQueue queue, IConfiguration config)
    {
        _db = db; _storage = storage; _queue = queue; _config = config;
    }

    public async Task<(ModelMetadataDto? dto, string? error)> UploadAsync(Guid projectId, IFormFile file, CancellationToken ct)
    {
        var project = await _db.Projects.Include(p => p.Models).FirstOrDefaultAsync(p => p.Id == projectId, ct);
        if (project == null) return (null, "Project not found.");

        if (file.Length == 0) return (null, "File is empty.");
        var maxMb = _config.GetValue<int?>("Storage:MaxUploadMb") ?? 200;
        if (file.Length > (long)maxMb * 1024 * 1024) return (null, $"File exceeds {maxMb} MB limit.");

        var originalName = Path.GetFileName(file.FileName);
        var ext = Path.GetExtension(originalName).ToLowerInvariant();
        if (!Allowed.Contains(ext)) return (null, $"Format '{ext}' is not supported. Supported: {string.Join(", ", Allowed.Select(x => x.TrimStart('.').ToUpperInvariant()))}");

        // Basic content sniffing (magic bytes) where possible
        using (var sniff = file.OpenReadStream())
        {
            var header = new byte[64];
            var read = await sniff.ReadAsync(header.AsMemory(0, header.Length), ct);
            if (!LooksLikeExpected(ext, header, read))
                return (null, $"File content does not appear to match {ext.ToUpperInvariant()} format.");
        }

        var modelId = Guid.NewGuid();
        var safeName = SanitizeFileName(originalName);
        var storageKey = $"projects/{projectId}/models/{modelId}/original{ext}";

        using (var stream = file.OpenReadStream())
        {
            await _storage.SaveAsync(stream, storageKey, file.ContentType ?? "application/octet-stream", ct);
        }

        // Mark previous current models as not current (keep records/files for history)
        foreach (var existing in project.Models.Where(m => m.IsCurrent))
        {
            existing.IsCurrent = false;
        }

        var model = new BuildingModel
        {
            Id = modelId,
            ProjectId = projectId,
            OriginalFileName = safeName,
            FileExtension = ext,
            ContentType = string.IsNullOrWhiteSpace(file.ContentType) ? GuessContentType(ext) : file.ContentType,
            FileSizeBytes = file.Length,
            OriginalStorageKey = storageKey,
            UploadStatus = "Uploaded",
            // GLB/GLTF are directly browser-renderable; everything else needs Blender conversion.
            ProcessingStatus = NeedsProcessing(ext) ? "Queued" : "Completed",
            ProcessingStage = NeedsProcessing(ext) ? "Converting to GLB" : "Ready",
            ProcessingProgress = NeedsProcessing(ext) ? 10 : 100,
            UploadedAt = DateTime.UtcNow,
            ProcessedAt = NeedsProcessing(ext) ? null : DateTime.UtcNow,
            ProcessedStorageKey = NeedsProcessing(ext) ? null : storageKey,
            IsCurrent = true,
            DisplayFormat = ext.TrimStart('.').ToUpperInvariant(),
            ProcessedFormat = NeedsProcessing(ext) ? null : ext.TrimStart('.').ToUpperInvariant(),
            ModelKind = InferKind(project.BuildingInfo.BuildingType, project.BuildingInfo.Floors),
            Notes = NeedsProcessing(ext) ? "Queued for GLB conversion via Blender." : "Directly browser-renderable."
        };

        _db.BuildingModels.Add(model);
        project.CurrentModel = model;
        project.CurrentModelId = model.Id;
        project.AnalysisStatus = "ready";
        project.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);

        if (NeedsProcessing(ext))
        {
            await _queue.QueueAsync(model.Id);
        }

        return (ProjectService.ModelToDto(model), null);
    }

    /// <summary>
    /// Re-run the real conversion pipeline from the stored original file.
    /// Useful when the converter changed (e.g. Draco disabled) and existing
    /// processed GLBs need to be regenerated without re-uploading.
    /// </summary>
    public async Task<(ModelMetadataDto? dto, string? error)> ReprocessAsync(Guid modelId, CancellationToken ct)
    {
        var model = await _db.BuildingModels.FirstOrDefaultAsync(m => m.Id == modelId, ct);
        if (model == null) return (null, "Model not found.");
        if (!NeedsProcessing(model.FileExtension))
            return (null, "GLB/GLTF models are served directly and do not need conversion.");

        model.ProcessingStatus = "Queued";
        model.ProcessingStage = "Converting to GLB";
        model.ProcessingProgress = 10;
        model.ProcessingError = null;
        model.ProcessedAt = null;
        await _db.SaveChangesAsync(ct);
        await _queue.QueueAsync(modelId);
        return (await GetAsync(modelId, ct), null);
    }

    public async Task<ModelMetadataDto?> GetAsync(Guid modelId, CancellationToken ct)
    {
        var m = await _db.BuildingModels.FirstOrDefaultAsync(x => x.Id == modelId, ct);
        return m == null ? null : ProjectService.ModelToDto(m);
    }

    public async Task<ModelMetadataDto?> GetCurrentForProjectAsync(Guid projectId, CancellationToken ct)
    {
        var m = await _db.BuildingModels.Where(x => x.ProjectId == projectId && x.IsCurrent)
            .OrderByDescending(x => x.UploadedAt).FirstOrDefaultAsync(ct);
        return m == null ? null : ProjectService.ModelToDto(m);
    }

    public async Task<(BuildingModel? model, Stream? stream, string? contentType, string? downloadName, string? error)> OpenOriginalAsync(Guid modelId, CancellationToken ct)
    {
        var m = await _db.BuildingModels.FirstOrDefaultAsync(x => x.Id == modelId, ct);
        if (m == null) return (null, null, null, null, "Model not found.");
        if (!await _storage.ExistsAsync(m.OriginalStorageKey, ct)) return (m, null, null, null, "Original file missing from storage.");
        var stream = await _storage.OpenReadAsync(m.OriginalStorageKey, ct);
        return (m, stream, m.ContentType, m.OriginalFileName, null);
    }

    public async Task<(BuildingModel? model, Stream? stream, string? contentType, string? downloadName, string? error)> OpenProcessedAsync(Guid modelId, CancellationToken ct)
    {
        var m = await _db.BuildingModels.FirstOrDefaultAsync(x => x.Id == modelId, ct);
        if (m == null) return (null, null, null, null, "Model not found.");
        if (string.IsNullOrWhiteSpace(m.ProcessedStorageKey))
            return (m, null, null, null, "Processed model not available.");
        if (!await _storage.ExistsAsync(m.ProcessedStorageKey, ct)) return (m, null, null, null, "Processed file missing from storage.");
        var stream = await _storage.OpenReadAsync(m.ProcessedStorageKey, ct);
        var name = Path.GetFileNameWithoutExtension(m.OriginalFileName) + Path.GetExtension(m.ProcessedStorageKey);
        var ctType = GuessContentType(Path.GetExtension(m.ProcessedStorageKey));
        return (m, stream, ctType, name, null);
    }

    public async Task<bool> DeleteAsync(Guid modelId, CancellationToken ct)
    {
        var m = await _db.BuildingModels.FirstOrDefaultAsync(x => x.Id == modelId, ct);
        if (m == null) return false;
        if (await _storage.ExistsAsync(m.OriginalStorageKey, ct)) await _storage.DeleteAsync(m.OriginalStorageKey, ct);
        if (!string.IsNullOrWhiteSpace(m.ProcessedStorageKey) && m.ProcessedStorageKey != m.OriginalStorageKey && await _storage.ExistsAsync(m.ProcessedStorageKey, ct))
            await _storage.DeleteAsync(m.ProcessedStorageKey, ct);

        var project = await _db.Projects.FirstOrDefaultAsync(p => p.Id == m.ProjectId, ct);
        _db.BuildingModels.Remove(m);
        await _db.SaveChangesAsync(ct);

        if (project != null && project.CurrentModelId == modelId)
        {
            var next = await _db.BuildingModels.Where(x => x.ProjectId == project.Id).OrderByDescending(x => x.UploadedAt).FirstOrDefaultAsync(ct);
            if (next != null) { next.IsCurrent = true; project.CurrentModelId = next.Id; project.AnalysisStatus = "ready"; }
            else { project.CurrentModelId = null; project.AnalysisStatus = "draft"; }
            project.UpdatedAt = DateTime.UtcNow;
            await _db.SaveChangesAsync(ct);
        }
        return true;
    }

    // Only GLB/GLTF are directly browser-renderable without conversion.
    // FBX/OBJ/IFC/SKP/RVT are stored, then converted to GLB via Blender.
    private static bool NeedsProcessing(string ext) => ext is ".fbx" or ".obj" or ".ifc" or ".skp" or ".rvt";
    private static string InferKind(string buildingType, int floors)
    {
        var t = (buildingType ?? "").ToLowerInvariant();
        if (t.Contains("office") || t.Contains("commercial")) return "office";
        if (floors >= 3) return "apartment";
        return "residential";
    }

    private static string GuessContentType(string ext) => ext.ToLowerInvariant() switch
    {
        ".glb" => "model/gltf-binary",
        ".gltf" => "model/gltf+json",
        ".fbx" => "application/octet-stream",
        ".obj" => "text/plain",
        ".ifc" => "application/x-step",
        ".skp" => "application/octet-stream",
        ".rvt" => "application/octet-stream",
        _ => "application/octet-stream"
    };

    private static string SanitizeFileName(string name)
    {
        var cleaned = new string(name.Where(c => !Path.GetInvalidFileNameChars().Contains(c)).ToArray());
        return string.IsNullOrWhiteSpace(cleaned) ? "model" : cleaned;
    }

    private static bool LooksLikeExpected(string ext, byte[] header, int read)
    {
        if (read < 4) return false;
        // GLB: magic "glTF"
        if (ext == ".glb") return header[0] == 'g' && header[1] == 'l' && header[2] == 'T' && header[3] == 'F';
        // FBX binary: "Kaydara FBX Binary"
        if (ext == ".fbx")
        {
            var s = System.Text.Encoding.ASCII.GetString(header, 0, Math.Min(read, 18));
            if (s.StartsWith("Kaydara FBX Binary", StringComparison.Ordinal)) return true;
            // ASCII FBX often starts with ';' or comment lines and contains "FBX"
            var text = System.Text.Encoding.ASCII.GetString(header, 0, read);
            return text.Contains("FBX") || text.TrimStart().StartsWith(";");
        }
        // glTF JSON
        if (ext == ".gltf")
        {
            var text = System.Text.Encoding.UTF8.GetString(header, 0, read).TrimStart();
            return text.StartsWith("{");
        }
        // OBJ is text
        if (ext == ".obj")
        {
            var text = System.Text.Encoding.UTF8.GetString(header, 0, read);
            return text.Any(c => !char.IsControl(c) || c == '\n' || c == '\r' || c == '\t');
        }
        // IFC is text STEP-like
        if (ext == ".ifc")
        {
            var text = System.Text.Encoding.UTF8.GetString(header, 0, read).TrimStart();
            return text.StartsWith("ISO-") || text.StartsWith("HEADER", StringComparison.OrdinalIgnoreCase) || text.Contains("IFC");
        }
        // SKP/RVT are binary; accept non-empty (can't reliably sniff without full spec here)
        return true;
    }
}
