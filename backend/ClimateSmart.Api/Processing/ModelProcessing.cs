using System.Threading.Channels;
using ClimateSmart.Api.Data;
using ClimateSmart.Api.Entities;
using ClimateSmart.Api.Storage;
using Microsoft.EntityFrameworkCore;

namespace ClimateSmart.Api.Processing;

public interface IModelProcessingQueue
{
    ValueTask QueueAsync(Guid modelId);
    ValueTask<Guid> DequeueAsync(CancellationToken ct);
}

public class InMemoryModelProcessingQueue : IModelProcessingQueue
{
    private readonly Channel<Guid> _channel = Channel.CreateUnbounded<Guid>();
    public ValueTask QueueAsync(Guid modelId) => _channel.Writer.WriteAsync(modelId);
    public ValueTask<Guid> DequeueAsync(CancellationToken ct) => _channel.Reader.ReadAsync(ct);
}

public class ModelProcessingWorker : BackgroundService
{
    private readonly IModelProcessingQueue _queue;
    private readonly IServiceScopeFactory _scopeFactory;
    private readonly ILogger<ModelProcessingWorker> _logger;

    public ModelProcessingWorker(IModelProcessingQueue queue, IServiceScopeFactory scopeFactory, ILogger<ModelProcessingWorker> logger)
    {
        _queue = queue;
        _scopeFactory = scopeFactory;
        _logger = logger;
    }

    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            Guid modelId;
            try { modelId = await _queue.DequeueAsync(stoppingToken); }
            catch (OperationCanceledException) { break; }

            try
            {
                using var scope = _scopeFactory.CreateScope();
                var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                var storage = scope.ServiceProvider.GetRequiredService<IFileStorage>();
                var processor = scope.ServiceProvider.GetRequiredService<IModelProcessor>();
                var model = await db.BuildingModels.FirstOrDefaultAsync(m => m.Id == modelId, stoppingToken);
                if (model == null) continue;

                model.ProcessingStatus = "Processing";
                model.ProcessingError = null;
                await db.SaveChangesAsync(stoppingToken);

                var result = await processor.ProcessAsync(model, storage, stoppingToken);
                model.ProcessedStorageKey = result.ProcessedStorageKey;
                model.ProcessingStatus = result.Status;
                model.ProcessingError = result.Error;
                model.ProcessedAt = result.Status == "Completed" ? DateTime.UtcNow : null;
                model.WidthMeters = result.WidthMeters ?? model.WidthMeters;
                model.DepthMeters = result.DepthMeters ?? model.DepthMeters;
                model.HeightMeters = result.HeightMeters ?? model.HeightMeters;
                model.MeshCount = result.MeshCount ?? model.MeshCount;
                model.Notes = result.Notes;
                await db.SaveChangesAsync(stoppingToken);
            }
            catch (Exception ex)
            {
                _logger.LogError(ex, "Model processing failed for {ModelId}", modelId);
                try
                {
                    using var scope = _scopeFactory.CreateScope();
                    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
                    var model = await db.BuildingModels.FirstOrDefaultAsync(m => m.Id == modelId, stoppingToken);
                    if (model != null)
                    {
                        model.ProcessingStatus = "Failed";
                        model.ProcessingError = ex.Message;
                        await db.SaveChangesAsync(stoppingToken);
                    }
                }
                catch { /* best effort */ }
            }
        }
    }
}

public record ModelProcessingResult(
    string Status,
    string? ProcessedStorageKey,
    string? Error,
    double? WidthMeters,
    double? DepthMeters,
    double? HeightMeters,
    int? MeshCount,
    string? Notes
);

public interface IModelProcessor
{
    Task<ModelProcessingResult> ProcessAsync(BuildingModel model, IFileStorage storage, CancellationToken ct);
}

// Default processor: validates existence, marks browser-renderable formats as completed.
// Formats requiring conversion (IFC/SKP/RVT/OBJ optionally) are marked Failed with an honest message
// unless a converter adapter is configured later.
public class DefaultModelProcessor : IModelProcessor
{
    private readonly ILogger<DefaultModelProcessor> _logger;
    public DefaultModelProcessor(ILogger<DefaultModelProcessor> logger) { _logger = logger; }

    public async Task<ModelProcessingResult> ProcessAsync(BuildingModel model, IFileStorage storage, CancellationToken ct)
    {
        var exists = await storage.ExistsAsync(model.OriginalStorageKey, ct);
        if (!exists)
            return new ModelProcessingResult("Failed", null, "Original file missing from storage.", null, null, null, null, null);

        var ext = model.FileExtension.ToLowerInvariant();
        // Browser-renderable with existing frontend loaders:
        // FBX -> FbxModelLoader (three-stdlib) works from URL/ArrayBuffer. We serve original.
        // GLB/GLTF -> GltfModelLoader works.
        if (ext is ".fbx" or ".glb" or ".gltf")
        {
            // No server-side geometry parse here (no Three.js runtime). Mark completed; frontend renders original.
            // Dimensions/mesh count can be enriched by a future converter/inspection service.
            return new ModelProcessingResult(
                Status: "Completed",
                ProcessedStorageKey: model.OriginalStorageKey, // original is directly renderable
                Error: null,
                WidthMeters: model.WidthMeters,
                DepthMeters: model.DepthMeters,
                HeightMeters: model.HeightMeters,
                MeshCount: model.MeshCount,
                Notes: "Original file is browser-renderable; served directly."
            );
        }

        if (ext is ".obj")
        {
            // OBJ can be rendered with an OBJ loader, but current frontend has no OBJ loader.
            // Keep original stored; mark as completed but note frontend support needed.
            return new ModelProcessingResult(
                Status: "Completed",
                ProcessedStorageKey: model.OriginalStorageKey,
                Error: null,
                WidthMeters: model.WidthMeters,
                DepthMeters: model.DepthMeters,
                HeightMeters: model.HeightMeters,
                MeshCount: model.MeshCount,
                Notes: "OBJ stored. Browser rendering requires OBJ loader support in frontend."
            );
        }

        // IFC/SKP/RVT require conversion tooling (e.g. IfcOpenShell/Blender/Autodesk APIs). Be honest.
        if (ext is ".ifc" or ".skp" or ".rvt")
        {
            _logger.LogWarning("No converter configured for {Ext} model {ModelId}", ext, model.Id);
            return new ModelProcessingResult(
                Status: "Failed",
                ProcessedStorageKey: null,
                Error: $"Format {ext.ToUpperInvariant()} was uploaded and stored, but no server-side converter is configured to produce a browser-renderable GLB. Integrate a conversion adapter (e.g. IFC->GLB via IfcConvert/Blender) to enable rendering.",
                WidthMeters: null, DepthMeters: null, HeightMeters: null, MeshCount: null,
                Notes: "Original file preserved in storage."
            );
        }

        return new ModelProcessingResult("Failed", null, $"Unsupported format {ext}.", null, null, null, null, null);
    }
}
