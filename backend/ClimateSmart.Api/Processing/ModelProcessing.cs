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
                model.ProcessingStage = "Validating";
                model.ProcessingProgress = 15;
                model.ProcessingError = null;
                await db.SaveChangesAsync(stoppingToken);

                // Conversion stage — the Blender import/export runs here.
                model.ProcessingStage = "Converting to GLB";
                model.ProcessingProgress = 45;
                await db.SaveChangesAsync(stoppingToken);

                var result = await processor.ProcessAsync(model, storage, stoppingToken, async (stage, pct) =>
                {
                    // Progress updates arrive from Blender while conversion runs.
                    // Use a fresh scope so we never share the worker's DbContext.
                    try
                    {
                        using var progressScope = _scopeFactory.CreateScope();
                        var progressDb = progressScope.ServiceProvider.GetRequiredService<AppDbContext>();
                        var current = await progressDb.BuildingModels.FirstOrDefaultAsync(m => m.Id == modelId, stoppingToken);
                        if (current != null && current.ProcessingStatus == "Processing")
                        {
                            current.ProcessingStage = stage;
                            current.ProcessingProgress = Math.Clamp(pct, 10, 94);
                            await progressDb.SaveChangesAsync(stoppingToken);
                        }
                    }
                    catch (Exception ex)
                    {
                        _logger.LogDebug(ex, "Could not persist intermediate progress for {ModelId}", modelId);
                    }
                });

                model.ProcessedStorageKey = result.ProcessedStorageKey;
                model.ProcessingStatus = result.Status;
                model.ProcessingStage = "Preparing 3D preview";
                model.ProcessingProgress = 90;
                await db.SaveChangesAsync(stoppingToken);

                model.ProcessingStage = result.ProcessingStage ?? "Ready";
                model.ProcessingProgress = result.ProcessingProgress;
                model.ProcessingError = result.Error;
                model.ProcessedAt = result.Status == "Completed" ? DateTime.UtcNow : null;
                model.WidthMeters = result.WidthMeters ?? model.WidthMeters;
                model.DepthMeters = result.DepthMeters ?? model.DepthMeters;
                model.HeightMeters = result.HeightMeters ?? model.HeightMeters;
                model.MeshCount = result.MeshCount ?? model.MeshCount;
                model.TriangleCount = result.TriangleCount ?? model.TriangleCount;
                model.MaterialCount = result.MaterialCount ?? model.MaterialCount;
                model.TextureCount = result.TextureCount ?? model.TextureCount;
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
                        model.ProcessingStage = "Failed";
                        model.ProcessingProgress = 100;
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
    string ProcessingStage,
    int ProcessingProgress,
    string? Error,
    double? WidthMeters,
    double? DepthMeters,
    double? HeightMeters,
    int? MeshCount,
    int? TriangleCount,
    int? MaterialCount,
    int? TextureCount,
    string? Notes
);

public interface IModelProcessor
{
    Task<ModelProcessingResult> ProcessAsync(
        BuildingModel model,
        IFileStorage storage,
        CancellationToken ct,
        Func<string, int, Task>? onProgress = null);
}
