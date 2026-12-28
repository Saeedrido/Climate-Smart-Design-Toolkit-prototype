using ClimateSmart.Api.Dtos;
using ClimateSmart.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace ClimateSmart.Api.Controllers;

[ApiController]
[Route("api/models")]
public class ModelsController : ControllerBase
{
    private readonly ModelService _models;
    public ModelsController(ModelService models) { _models = models; }

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ModelMetadataDto>> Get(Guid id, CancellationToken ct)
    {
        var m = await _models.GetAsync(id, ct);
        return m == null ? NotFound() : Ok(m);
    }

    [HttpGet("{id:guid}/status")]
    public async Task<ActionResult<object>> GetStatus(Guid id, CancellationToken ct)
    {
        var m = await _models.GetAsync(id, ct);
        if (m == null) return NotFound();
        return Ok(new
        {
            m.Id,
            m.UploadStatus,
            m.ProcessingStatus,
            m.ProcessingStage,
            m.ProcessingProgress,
            m.ProcessingError,
            m.ProcessedAt,
            m.ProcessedModelUrl,
            m.ProcessedFormat,
            m.CanRenderInBrowser,
            m.RenderMessage,
            m.MeshCount,
            m.TriangleCount,
            m.MaterialCount,
            m.TextureCount
        });
    }

    [HttpGet("{id:guid}/original")]
    public async Task<IActionResult> DownloadOriginal(Guid id, CancellationToken ct)
    {
        var (model, stream, contentType, name, error) = await _models.OpenOriginalAsync(id, ct);
        if (error != null || stream == null || model == null) return NotFound(new { message = error ?? "Not found" });
        return File(stream, contentType ?? "application/octet-stream", name);
    }

    [HttpGet("{id:guid}/processed")]
    public async Task<IActionResult> DownloadProcessed(Guid id, CancellationToken ct)
    {
        var (model, stream, contentType, name, error) = await _models.OpenProcessedAsync(id, ct);
        if (error != null || stream == null || model == null) return NotFound(new { message = error ?? "Not found" });
        return File(stream, contentType ?? "application/octet-stream", name);
    }

    [HttpPost("{id:guid}/reprocess")]
    public async Task<ActionResult<ModelMetadataDto>> Reprocess(Guid id, CancellationToken ct)
    {
        var (dto, error) = await _models.ReprocessAsync(id, ct);
        if (error != null) return BadRequest(new { message = error });
        return Ok(dto);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var ok = await _models.DeleteAsync(id, ct);
        return ok ? NoContent() : NotFound();
    }
}
