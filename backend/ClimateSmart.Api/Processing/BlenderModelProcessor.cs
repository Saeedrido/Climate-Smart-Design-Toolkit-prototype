using ClimateSmart.Api.Data;
using ClimateSmart.Api.Entities;
using ClimateSmart.Api.Storage;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.Logging;
using System.Diagnostics;
using System.IO;
using System.Text;
using System.Text.Json;

namespace ClimateSmart.Api.Processing;

/// <summary>
/// Server-side model conversion processor backed by Blender.
///
/// Pipeline:
///   Uploading  -> Validating -> Converting to GLB -> Optimising model -> Preparing 3D preview -> Ready/Failed
///
/// Behaviour:
///   - GLB/GLTF files are validated and served directly (no conversion needed).
///   - FBX files are imported into Blender and re-exported as an optimised GLB
///     (preserving geometry, materials, textures, hierarchy and object names).
///   - OBJ files are imported and exported as GLB.
///   - IFC/SKP/RVT are imported where Blender has native support and exported
///     as GLB; if import fails the model is marked Failed with an honest message.
///   - No conversion is ever faked: a missing converter or a failed Blender run
///     leaves ProcessingStatus = "Failed" with the original file preserved.
/// </summary>
public class BlenderModelProcessor : IModelProcessor
{
    private readonly IFileStorage _storage;
    private readonly IConfiguration _config;
    private readonly ILogger<BlenderModelProcessor> _logger;

    private static readonly HashSet<string> RenderableAsIs = new(StringComparer.OrdinalIgnoreCase) { ".glb", ".gltf" };
    private static readonly HashSet<string> Convertible = new(StringComparer.OrdinalIgnoreCase)
        { ".fbx", ".obj", ".ifc", ".skp", ".rvt" };

    public BlenderModelProcessor(IFileStorage storage, IConfiguration config, ILogger<BlenderModelProcessor> logger)
    {
        _storage = storage;
        _config = config;
        _logger = logger;
    }

    public async Task<ModelProcessingResult> ProcessAsync(
        BuildingModel model,
        IFileStorage storage,
        CancellationToken ct,
        Func<string, int, Task>? onProgress = null)
    {
        var ext = model.FileExtension.ToLowerInvariant();

        // --- GLB/GLTF: directly browser-renderable, no conversion ---
        if (RenderableAsIs.Contains(ext))
        {
            var exists = await storage.ExistsAsync(model.OriginalStorageKey, ct);
            if (!exists)
                return new ModelProcessingResult(
                    Status: "Failed", ProcessedStorageKey: null, ProcessingStage: "Failed", ProcessingProgress: 100,
                    Error: "Original file missing from storage.",
                    WidthMeters: null, DepthMeters: null, HeightMeters: null,
                    MeshCount: null, TriangleCount: null, MaterialCount: null, TextureCount: null,
                    Notes: null);

            return new ModelProcessingResult(
                Status: "Completed",
                ProcessedStorageKey: model.OriginalStorageKey,
                ProcessingStage: "Ready",
                ProcessingProgress: 100,
                Error: null,
                WidthMeters: model.WidthMeters,
                DepthMeters: model.DepthMeters,
                HeightMeters: model.HeightMeters,
                MeshCount: model.MeshCount,
                TriangleCount: model.TriangleCount,
                MaterialCount: model.MaterialCount,
                TextureCount: model.TextureCount,
                Notes: "Browser-renderable GLTF/GLB; served directly."
            );
        }

        // --- Conversion-required formats ---
        if (!Convertible.Contains(ext))
        {
            return new ModelProcessingResult(
                Status: "Failed", ProcessedStorageKey: null, ProcessingStage: "Failed", ProcessingProgress: 100,
                Error: $"Format '{ext.ToUpperInvariant()}' is not supported for conversion.",
                WidthMeters: null, DepthMeters: null, HeightMeters: null,
                MeshCount: null, TriangleCount: null, MaterialCount: null, TextureCount: null,
                Notes: "Original file preserved in storage."
            );
        }

        var blenderPath = _config["Processing:BlenderPath"] ?? FindBlender();
        if (string.IsNullOrWhiteSpace(blenderPath) || !File.Exists(blenderPath))
        {
            _logger.LogError("Blender executable not found at {BlenderPath}. Cannot convert {Ext} model {ModelId}", blenderPath, ext, model.Id);
            return new ModelProcessingResult(
                Status: "Failed", ProcessedStorageKey: null, ProcessingStage: "Failed", ProcessingProgress: 100,
                Error: "Blender is not installed on the server. Cannot convert this format to GLB. Install Blender and set Processing:BlenderPath.",
                WidthMeters: null, DepthMeters: null, HeightMeters: null,
                MeshCount: null, TriangleCount: null, MaterialCount: null, TextureCount: null,
                Notes: "Original file preserved in storage."
            );
        }

        var workingDir = Path.Combine(Path.GetTempPath(), "climatesmart", "models", model.Id.ToString("N"));
        Directory.CreateDirectory(workingDir);

        var originalPath = Path.Combine(workingDir, $"original{ext}");
        var convertedPath = Path.Combine(workingDir, $"converted.glb");
        var statsPath = Path.Combine(workingDir, "stats.json");
        var progressPath = Path.Combine(workingDir, "progress.json");
        if (File.Exists(progressPath)) File.Delete(progressPath);

        try
        {
            // Download original from storage to a temp file for Blender.
            using var originalStream = await storage.OpenReadAsync(model.OriginalStorageKey, ct);
            await using var fs = new FileStream(originalPath, FileMode.Create, FileAccess.Write);
            await originalStream.CopyToAsync(fs, 81920, ct);

            // Run Blender headless conversion.
            var processInfo = new ProcessStartInfo
            {
                FileName = blenderPath,
                ArgumentList =
                {
                    "--background", "--factory-startup",
                    "--python", BlenderConversionScriptPath,
                    "--", originalPath, convertedPath, statsPath, progressPath
                },
                RedirectStandardOutput = true,
                RedirectStandardError = true,
                UseShellExecute = false,
                CreateNoWindow = true,
                WorkingDirectory = workingDir
            };

            // Make Blender's shared libs discoverable on Linux (dev/Docker without system X11 libs).
            var blenderDir = Path.GetDirectoryName(blenderPath);
            var libPaths = new List<string>();
            if (!string.IsNullOrEmpty(blenderDir))
            {
                var bundledLib = Path.Combine(blenderDir, "lib");
                if (Directory.Exists(bundledLib)) libPaths.Add(bundledLib);
            }
            var configuredLibPath = _config["Processing:BlenderLibPath"];
            if (!string.IsNullOrEmpty(configuredLibPath) && Directory.Exists(configuredLibPath))
                libPaths.Add(configuredLibPath);
            if (libPaths.Count > 0)
            {
                var existing = processInfo.Environment.ContainsKey("LD_LIBRARY_PATH") ? processInfo.Environment["LD_LIBRARY_PATH"] : "";
                processInfo.Environment["LD_LIBRARY_PATH"] = string.Join(":", libPaths) + (string.IsNullOrEmpty(existing) ? "" : ":" + existing);
            }

            using var process = Process.Start(processInfo);
            if (process == null)
                throw new InvalidOperationException("Failed to start Blender process.");

            var stdout = new StringBuilder();
            var stderr = new StringBuilder();
            process.OutputDataReceived += (_, e) => { if (e.Data != null) stdout.AppendLine(e.Data); };
            process.ErrorDataReceived += (_, e) => { if (e.Data != null) stderr.AppendLine(e.Data); };
            process.BeginOutputReadLine();
            process.BeginErrorReadLine();

            var progressReporter = onProgress == null
                ? Task.CompletedTask
                : Task.Run(async () =>
                {
                    while (!process.HasExited && !ct.IsCancellationRequested)
                    {
                        try
                        {
                            if (File.Exists(progressPath))
                            {
                                using var doc = JsonDocument.Parse(File.ReadAllText(progressPath));
                                var stage = doc.RootElement.TryGetProperty("stage", out var s) ? s.GetString() : null;
                                var pct = doc.RootElement.TryGetProperty("progress", out var p) ? p.GetInt32() : 0;
                                if (!string.IsNullOrWhiteSpace(stage))
                                    await onProgress(stage, pct);
                            }
                        }
                        catch { /* progress file may be mid-write; try again next tick */ }
                        try { await Task.Delay(1200, ct); }
                        catch (OperationCanceledException) { break; }
                    }
                });

            await process.WaitForExitAsync(ct);
            try { await progressReporter; } catch (OperationCanceledException) { /* cancelled */ }

            var exitCode = process.ExitCode;
            var outText = stdout.ToString();
            var errText = stderr.ToString();

            if (ct.IsCancellationRequested)
            {
                process.Kill();
                return new ModelProcessingResult(
                    Status: "Failed", ProcessedStorageKey: null, ProcessingStage: "Failed", ProcessingProgress: 0,
                    Error: "Conversion cancelled.",
                    WidthMeters: null, DepthMeters: null, HeightMeters: null,
                    MeshCount: null, TriangleCount: null, MaterialCount: null, TextureCount: null,
                    Notes: null);
            }

            if (exitCode != 0 || !File.Exists(convertedPath))
            {
                _logger.LogError("Blender conversion failed for {ModelId} (exit {ExitCode}): {Err}", model.Id, exitCode, errText);
                return new ModelProcessingResult(
                    Status: "Failed", ProcessedStorageKey: null, ProcessingStage: "Failed", ProcessingProgress: 100,
                    Error: $"Blender conversion failed ({ext.ToUpperInvariant()} to GLB). {Trim(errText, 1500)}",
                    WidthMeters: null, DepthMeters: null, HeightMeters: null,
                    MeshCount: null, TriangleCount: null, MaterialCount: null, TextureCount: null,
                    Notes: "Original file preserved in storage."
                );
            }

            // Parse stats emitted by the Blender script.
            int? meshCount = null, triCount = null, matCount = null, texCount = null;
            string? origBoundsJson = null, glbBoundsJson = null, conversionInfoJson = null;
            if (File.Exists(statsPath))
            {
                try
                {
                    using var statsDoc = JsonDocument.Parse(File.ReadAllText(statsPath));
                    var root = statsDoc.RootElement;
                    if (root.TryGetProperty("mesh_count", out var mc)) meshCount = mc.GetInt32();
                    if (root.TryGetProperty("tri_count", out var tc)) triCount = tc.GetInt32();
                    if (root.TryGetProperty("mat_count", out var mac)) matCount = mac.GetInt32();
                    if (root.TryGetProperty("tex_count", out var txc)) texCount = txc.GetInt32();
                    if (root.TryGetProperty("orig_bounds", out var ob)) origBoundsJson = ob.GetRawText();
                    if (root.TryGetProperty("glb_bounds", out var gb)) glbBoundsJson = gb.GetRawText();
                    if (root.TryGetProperty("conversion_preserved_geometry", out var cg)) conversionInfoJson = cg.GetRawText();
                }
                catch (Exception ex)
                {
                    _logger.LogWarning(ex, "Failed to parse Blender stats for model {ModelId}", model.Id);
                }
            }

            // Log detailed bounds comparison for flat-model investigation
            if (!string.IsNullOrEmpty(origBoundsJson))
                _logger.LogInformation("Blender conversion bounds (ORIGINAL) for model {ModelId}: {OrigBounds}", model.Id, origBoundsJson);
            if (!string.IsNullOrEmpty(glbBoundsJson))
                _logger.LogInformation("Blender conversion bounds (CONVERTED GLB) for model {ModelId}: {GlbBounds}", model.Id, glbBoundsJson);
            if (!string.IsNullOrEmpty(conversionInfoJson))
                _logger.LogInformation("Blender conversion geometry preservation for model {ModelId}: {ConvInfo}", model.Id, conversionInfoJson);

            // Save converted GLB back to storage.
            var processedStorageKey = $"projects/{model.ProjectId}/models/{model.Id}/processed.glb";
            using (var convertedStream = new FileStream(convertedPath, FileMode.Open, FileAccess.Read))
            {
                await storage.SaveAsync(convertedStream, processedStorageKey, "model/gltf-binary", ct);
            }

            _logger.LogInformation("Converted {Ext} model {ModelId} to GLB ({SizeBytes} bytes, {MeshCount} meshes, {TriCount} tris)",
                ext, model.Id, new FileInfo(convertedPath).Length, meshCount, triCount);

            return new ModelProcessingResult(
                Status: "Completed",
                ProcessedStorageKey: processedStorageKey,
                ProcessingStage: "Ready",
                ProcessingProgress: 100,
                Error: null,
                WidthMeters: model.WidthMeters,
                DepthMeters: model.DepthMeters,
                HeightMeters: model.HeightMeters,
                MeshCount: meshCount,
                TriangleCount: triCount,
                MaterialCount: matCount,
                TextureCount: texCount,
                Notes: $"Converted {ext.ToUpperInvariant()} to optimised GLB via Blender."
            );
        }
        catch (OperationCanceledException)
        {
            return new ModelProcessingResult(
                Status: "Failed", ProcessedStorageKey: null, ProcessingStage: "Failed", ProcessingProgress: 0,
                Error: "Conversion cancelled.",
                WidthMeters: null, DepthMeters: null, HeightMeters: null,
                MeshCount: null, TriangleCount: null, MaterialCount: null, TextureCount: null,
                Notes: null);
        }
        catch (Exception ex)
        {
            _logger.LogError(ex, "Conversion exception for model {ModelId}", model.Id);
            return new ModelProcessingResult(
                Status: "Failed", ProcessedStorageKey: null, ProcessingStage: "Failed", ProcessingProgress: 100,
                Error: $"Conversion error: {ex.Message}",
                WidthMeters: null, DepthMeters: null, HeightMeters: null,
                MeshCount: null, TriangleCount: null, MaterialCount: null, TextureCount: null,
                Notes: "Original file preserved in storage."
            );
        }
        finally
        {
            try { Directory.Delete(workingDir, true); } catch { /* best effort cleanup */ }
        }
    }

    private static string Trim(string? s, int max)
    {
        if (s == null) return "";
        return s.Length > max ? s[..max] + "…" : s;
    }

    /// <summary>
    /// Embedded Blender Python conversion script. Import the source file, then
    /// export an optimised GLB preserving geometry/materials/hierarchy/names.
    /// Emits a stats JSON with mesh/triangle/material/texture counts.
    /// </summary>
    private static string BlenderConversionScriptPath
    {
        get
        {
            // In `dotnet run` the base dir is bin/... so the source script may not be copied.
            // Probe common locations and prefer the source-tree script for dev.
            var candidates = new[]
            {
                Path.Combine(AppContext.BaseDirectory, "Processing", "blender_convert.py"),
                Path.Combine(Directory.GetCurrentDirectory(), "Processing", "blender_convert.py"),
                Path.Combine(AppContext.BaseDirectory, "..", "..", "..", "Processing", "blender_convert.py"),
            };
            foreach (var c in candidates)
            {
                var full = Path.GetFullPath(c);
                if (File.Exists(full)) return full;
            }
            return Path.GetFullPath(candidates[0]);
        }
    }

    private static string? FindBlender()
    {
        var candidates = new[]
        {
            "/usr/local/bin/blender",
            "/usr/bin/blender",
            "/opt/blender/blender",
            "/tmp/opencode/blender/blender-4.2.9-linux-x64/blender",
        };
        return candidates.FirstOrDefault(System.IO.File.Exists);
    }
}
