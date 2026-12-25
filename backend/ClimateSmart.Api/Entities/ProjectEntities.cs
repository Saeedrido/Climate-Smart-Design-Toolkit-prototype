namespace ClimateSmart.Api.Entities;

public class Project
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public string Name { get; set; } = string.Empty;
    public string Description { get; set; } = string.Empty;
    public string BuildingType { get; set; } = string.Empty;
    public string AnalysisStatus { get; set; } = "draft";
    public DateTime CreatedAt { get; set; } = DateTime.UtcNow;
    public DateTime UpdatedAt { get; set; } = DateTime.UtcNow;

    public ProjectLocation Location { get; set; } = new();
    public BuildingInfo BuildingInfo { get; set; } = new();
    public MaterialInfo Materials { get; set; } = new();
    public OpeningInfo Openings { get; set; } = new();

    public Guid? CurrentModelId { get; set; }
    public BuildingModel? CurrentModel { get; set; }
    public List<BuildingModel> Models { get; set; } = new();
}

public class ProjectLocation
{
    public string Country { get; set; } = "Nigeria";
    public string State { get; set; } = string.Empty;
    public string City { get; set; } = string.Empty;
    public string Address { get; set; } = string.Empty;
}

public class BuildingInfo
{
    public string BuildingType { get; set; } = string.Empty;
    public int Floors { get; set; }
    public double FloorArea { get; set; }
    public double Height { get; set; }
    public double Length { get; set; }
    public double Width { get; set; }
    public double Orientation { get; set; }
    public double NorthDirection { get; set; }
    public int Rooms { get; set; }
    public string OccupancyType { get; set; } = string.Empty;
}

public class MaterialInfo
{
    public string ExternalWall { get; set; } = string.Empty;
    public double WallThickness { get; set; }
    public string Roof { get; set; } = string.Empty;
    public string RoofFinish { get; set; } = string.Empty;
    public string Ceiling { get; set; } = string.Empty;
    public string WindowGlass { get; set; } = string.Empty;
    public string WindowFrame { get; set; } = string.Empty;
    public string Floor { get; set; } = string.Empty;
    public string Insulation { get; set; } = string.Empty;
}

public class OpeningInfo
{
    public double WindowToWallRatio { get; set; }
    public string WindowSizes { get; set; } = string.Empty;
    public string WindowPositions { get; set; } = string.Empty;
    public double WindowOrientation { get; set; }
    public int NumberOfOpenings { get; set; }
    public bool ExternalShading { get; set; }
    public double RoofOverhang { get; set; }
    public bool Louvers { get; set; }
    public string ShadingType { get; set; } = string.Empty;
}

public class BuildingModel
{
    public Guid Id { get; set; } = Guid.NewGuid();
    public Guid ProjectId { get; set; }
    public Project? Project { get; set; }

    public string OriginalFileName { get; set; } = string.Empty;
    public string FileExtension { get; set; } = string.Empty;
    public string ContentType { get; set; } = string.Empty;
    public long FileSizeBytes { get; set; }

    public string OriginalStorageKey { get; set; } = string.Empty;
    public string? ProcessedStorageKey { get; set; }

    public string UploadStatus { get; set; } = "Uploaded"; // Uploaded, Validating, Failed
    public string ProcessingStatus { get; set; } = "Queued"; // Uploaded, Validating, Queued, Processing, Completed, Failed
    public string ProcessingStage { get; set; } = "Uploading"; // Uploading, Validating, Converting to GLB, Optimising model, Preparing 3D preview, Ready, Failed
    public int ProcessingProgress { get; set; }
    public string? ProcessingError { get; set; }

    public DateTime UploadedAt { get; set; } = DateTime.UtcNow;
    public DateTime? ProcessedAt { get; set; }

    public double? WidthMeters { get; set; }
    public double? DepthMeters { get; set; }
    public double? HeightMeters { get; set; }
    public int? MeshCount { get; set; }
    public int? TriangleCount { get; set; }
    public int? MaterialCount { get; set; }
    public int? TextureCount { get; set; }
    public int? FloorCount { get; set; }
    public int? DetectedSurfaces { get; set; }
    public int? DetectedOpenings { get; set; }

    public bool IsCurrent { get; set; } = true;
    public string ModelKind { get; set; } = "residential";
    public string DisplayFormat { get; set; } = string.Empty; // FBX/GLB/etc (source format)
    public string? ProcessedFormat { get; set; } // GLB when converted, null until conversion completes
    public string? Notes { get; set; }
}
