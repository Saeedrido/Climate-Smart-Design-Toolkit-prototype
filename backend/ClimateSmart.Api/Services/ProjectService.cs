using ClimateSmart.Api.Data;
using ClimateSmart.Api.Dtos;
using ClimateSmart.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace ClimateSmart.Api.Services;

public class ProjectService
{
    private readonly AppDbContext _db;
    public ProjectService(AppDbContext db) { _db = db; }

    public async Task<List<ProjectDto>> GetAllAsync(CancellationToken ct)
    {
        var projects = await _db.Projects
            .Include(p => p.CurrentModel)
            .OrderByDescending(p => p.UpdatedAt)
            .ToListAsync(ct);
        return projects.Select(p => ToDto(p, p.CurrentModel)).ToList();
    }

    public async Task<ProjectDto?> GetByIdAsync(Guid id, CancellationToken ct)
    {
        var p = await _db.Projects.Include(x => x.CurrentModel).FirstOrDefaultAsync(x => x.Id == id, ct);
        return p == null ? null : ToDto(p, p.CurrentModel);
    }

    public async Task<ProjectDto> CreateAsync(ProjectCreateDto dto, CancellationToken ct)
    {
        var now = DateTime.UtcNow;
        var p = new Project
        {
            Id = Guid.NewGuid(),
            Name = dto.Name.Trim(),
            Description = dto.Description?.Trim() ?? "",
            BuildingType = dto.BuildingType,
            AnalysisStatus = string.IsNullOrWhiteSpace(dto.AnalysisStatus) ? "draft" : dto.AnalysisStatus,
            CreatedAt = now,
            UpdatedAt = now,
            Location = Map(dto.Location),
            BuildingInfo = Map(dto.BuildingInfo),
            Materials = Map(dto.Materials),
            Openings = Map(dto.Openings)
        };
        _db.Projects.Add(p);
        await _db.SaveChangesAsync(ct);
        return ToDto(p, null);
    }

    public async Task<ProjectDto?> UpdateAsync(Guid id, ProjectUpdateDto dto, CancellationToken ct)
    {
        var p = await _db.Projects.Include(x => x.CurrentModel).FirstOrDefaultAsync(x => x.Id == id, ct);
        if (p == null) return null;
        p.Name = dto.Name.Trim();
        p.Description = dto.Description?.Trim() ?? "";
        p.BuildingType = dto.BuildingType;
        p.AnalysisStatus = string.IsNullOrWhiteSpace(dto.AnalysisStatus) ? p.AnalysisStatus : dto.AnalysisStatus;
        p.Location = Map(dto.Location);
        p.BuildingInfo = Map(dto.BuildingInfo);
        p.Materials = Map(dto.Materials);
        p.Openings = Map(dto.Openings);
        p.UpdatedAt = DateTime.UtcNow;
        await _db.SaveChangesAsync(ct);
        return ToDto(p, p.CurrentModel);
    }

    public async Task<bool> DeleteAsync(Guid id, CancellationToken ct)
    {
        var p = await _db.Projects.Include(x => x.Models).FirstOrDefaultAsync(x => x.Id == id, ct);
        if (p == null) return false;
        // Break the Project -> CurrentModel -> Project FK cycle before deleting,
        // otherwise EF Core cannot topological-sort the delete commands.
        p.CurrentModelId = null;
        await _db.SaveChangesAsync(ct);
        _db.Projects.Remove(p);
        await _db.SaveChangesAsync(ct);
        return true;
    }

    public static ProjectDto ToDto(Project p, BuildingModel? m, Func<Guid, string>? originalUrl = null, Func<Guid, string?>? processedUrl = null)
    {
        return new ProjectDto(
            p.Id,
            p.Name,
            p.Description,
            p.BuildingType,
            new LocationDto(p.Location.Country, p.Location.State, p.Location.City, p.Location.Address),
            new BuildingInfoDto(p.BuildingInfo.BuildingType, p.BuildingInfo.Floors, p.BuildingInfo.FloorArea, p.BuildingInfo.Height, p.BuildingInfo.Length, p.BuildingInfo.Width, p.BuildingInfo.Orientation, p.BuildingInfo.NorthDirection, p.BuildingInfo.Rooms, p.BuildingInfo.OccupancyType),
            new MaterialsDto(p.Materials.ExternalWall, p.Materials.WallThickness, p.Materials.Roof, p.Materials.RoofFinish, p.Materials.Ceiling, p.Materials.WindowGlass, p.Materials.WindowFrame, p.Materials.Floor, p.Materials.Insulation),
            new OpeningsDto(p.Openings.WindowToWallRatio, p.Openings.WindowSizes, p.Openings.WindowPositions, p.Openings.WindowOrientation, p.Openings.NumberOfOpenings, p.Openings.ExternalShading, p.Openings.RoofOverhang, p.Openings.Louvers, p.Openings.ShadingType),
            p.AnalysisStatus,
            p.CreatedAt,
            p.UpdatedAt,
            m == null ? null : ModelToDto(m, originalUrl, processedUrl)
        );
    }

    public static ModelMetadataDto ModelToDto(BuildingModel m, Func<Guid, string>? originalUrl = null, Func<Guid, string?>? processedUrl = null)
    {
        var hasProcessed = !string.IsNullOrWhiteSpace(m.ProcessedStorageKey) && m.ProcessingStatus == "Completed";
        var processedFormat = hasProcessed ? Path.GetExtension(m.ProcessedStorageKey!).TrimStart('.').ToUpperInvariant() : null;
        var canRender = hasProcessed && processedFormat == "GLB";
        var msg = m.ProcessingStatus == "Failed"
            ? m.ProcessingError ?? "Processing failed."
            : canRender
                ? "Processed GLB ready for browser rendering."
                : "Waiting for GLB conversion to complete.";
        return new ModelMetadataDto(
            m.Id, m.ProjectId, m.OriginalFileName, m.FileExtension, m.ContentType, m.FileSizeBytes,
            m.UploadStatus, m.ProcessingStatus, m.ProcessingStage, m.ProcessingProgress, m.ProcessingError, m.UploadedAt, m.ProcessedAt,
            m.WidthMeters, m.DepthMeters, m.HeightMeters, m.MeshCount, m.TriangleCount, m.MaterialCount, m.TextureCount,
            m.FloorCount, m.DetectedSurfaces, m.DetectedOpenings,
            m.IsCurrent, m.ModelKind, m.DisplayFormat, processedFormat,
            originalUrl?.Invoke(m.Id) ?? $"/api/models/{m.Id}/original",
            processedUrl?.Invoke(m.Id) ?? (hasProcessed ? $"/api/models/{m.Id}/processed?v={m.ProcessedAt?.Ticks ?? 0}" : null),
            canRender,
            msg
        );
    }

    private static ProjectLocation Map(LocationDto dto) => new() { Country = dto.Country, State = dto.State, City = dto.City, Address = dto.Address };
    private static BuildingInfo Map(BuildingInfoDto dto) => new() { BuildingType = dto.BuildingType, Floors = dto.Floors, FloorArea = dto.FloorArea, Height = dto.Height, Length = dto.Length, Width = dto.Width, Orientation = dto.Orientation, NorthDirection = dto.NorthDirection, Rooms = dto.Rooms, OccupancyType = dto.OccupancyType };
    private static MaterialInfo Map(MaterialsDto dto) => new() { ExternalWall = dto.ExternalWall, WallThickness = dto.WallThickness, Roof = dto.Roof, RoofFinish = dto.RoofFinish, Ceiling = dto.Ceiling, WindowGlass = dto.WindowGlass, WindowFrame = dto.WindowFrame, Floor = dto.Floor, Insulation = dto.Insulation };
    private static OpeningInfo Map(OpeningsDto dto) => new() { WindowToWallRatio = dto.WindowToWallRatio, WindowSizes = dto.WindowSizes, WindowPositions = dto.WindowPositions, WindowOrientation = dto.WindowOrientation, NumberOfOpenings = dto.NumberOfOpenings, ExternalShading = dto.ExternalShading, RoofOverhang = dto.RoofOverhang, Louvers = dto.Louvers, ShadingType = dto.ShadingType };
}
