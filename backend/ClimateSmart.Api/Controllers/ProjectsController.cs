using ClimateSmart.Api.Dtos;
using ClimateSmart.Api.Services;
using Microsoft.AspNetCore.Mvc;

namespace ClimateSmart.Api.Controllers;

[ApiController]
[Route("api/projects")]
public class ProjectsController : ControllerBase
{
    private readonly ProjectService _projects;
    private readonly ModelService _models;
    public ProjectsController(ProjectService projects, ModelService models) { _projects = projects; _models = models; }

    [HttpGet]
    public async Task<ActionResult<List<ProjectDto>>> GetAll(CancellationToken ct)
        => Ok(await _projects.GetAllAsync(ct));

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<ProjectDto>> GetById(Guid id, CancellationToken ct)
    {
        var p = await _projects.GetByIdAsync(id, ct);
        return p == null ? NotFound() : Ok(p);
    }

    [HttpPost]
    public async Task<ActionResult<ProjectDto>> Create([FromBody] ProjectCreateDto dto, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(dto.Name)) return BadRequest(new { message = "Project name is required." });
        var created = await _projects.CreateAsync(dto, ct);
        return CreatedAtAction(nameof(GetById), new { id = created.Id }, created);
    }

    [HttpPut("{id:guid}")]
    public async Task<ActionResult<ProjectDto>> Update(Guid id, [FromBody] ProjectUpdateDto dto, CancellationToken ct)
    {
        if (string.IsNullOrWhiteSpace(dto.Name)) return BadRequest(new { message = "Project name is required." });
        var updated = await _projects.UpdateAsync(id, dto, ct);
        return updated == null ? NotFound() : Ok(updated);
    }

    [HttpDelete("{id:guid}")]
    public async Task<IActionResult> Delete(Guid id, CancellationToken ct)
    {
        var ok = await _projects.DeleteAsync(id, ct);
        return ok ? NoContent() : NotFound();
    }

    [HttpGet("{id:guid}/model")]
    public async Task<ActionResult<ModelMetadataDto>> GetCurrentModel(Guid id, CancellationToken ct)
    {
        var m = await _models.GetCurrentForProjectAsync(id, ct);
        return m == null ? NotFound(new { message = "No model attached to this project." }) : Ok(m);
    }

    [HttpPost("{id:guid}/models")]
    [RequestSizeLimit(250_000_000)]
    public async Task<ActionResult<UploadModelResponseDto>> UploadModel(Guid id, [FromForm] IFormFile file, CancellationToken ct)
    {
        var (dto, error) = await _models.UploadAsync(id, file, ct);
        if (error != null)
        {
            if (error.Contains("not found", StringComparison.OrdinalIgnoreCase)) return NotFound(new { message = error });
            return BadRequest(new { message = error });
        }
        return Ok(new UploadModelResponseDto(dto!));
    }
}
