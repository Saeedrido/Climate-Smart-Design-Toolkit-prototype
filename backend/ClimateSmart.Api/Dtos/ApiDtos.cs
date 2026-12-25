namespace ClimateSmart.Api.Dtos;

public record LocationDto(string Country, string State, string City, string Address);
public record BuildingInfoDto(string BuildingType, int Floors, double FloorArea, double Height, double Length, double Width, double Orientation, double NorthDirection, int Rooms, string OccupancyType);
public record MaterialsDto(string ExternalWall, double WallThickness, string Roof, string RoofFinish, string Ceiling, string WindowGlass, string WindowFrame, string Floor, string Insulation);
public record OpeningsDto(double WindowToWallRatio, string WindowSizes, string WindowPositions, double WindowOrientation, int NumberOfOpenings, bool ExternalShading, double RoofOverhang, bool Louvers, string ShadingType);

public record ProjectCreateDto(
    string Name,
    string? Description,
    string BuildingType,
    LocationDto Location,
    BuildingInfoDto BuildingInfo,
    MaterialsDto Materials,
    OpeningsDto Openings,
    string? AnalysisStatus
);

public record ProjectUpdateDto(
    string Name,
    string? Description,
    string BuildingType,
    LocationDto Location,
    BuildingInfoDto BuildingInfo,
    MaterialsDto Materials,
    OpeningsDto Openings,
    string? AnalysisStatus
);

public record ModelMetadataDto(
    Guid Id,
    Guid ProjectId,
    string OriginalFileName,
    string FileExtension,
    string ContentType,
    long FileSizeBytes,
    string UploadStatus,
    string ProcessingStatus,
    string ProcessingStage,
    int ProcessingProgress,
    string? ProcessingError,
    DateTime UploadedAt,
    DateTime? ProcessedAt,
    double? WidthMeters,
    double? DepthMeters,
    double? HeightMeters,
    int? MeshCount,
    int? TriangleCount,
    int? MaterialCount,
    int? TextureCount,
    int? FloorCount,
    int? DetectedSurfaces,
    int? DetectedOpenings,
    bool IsCurrent,
    string ModelKind,
    string DisplayFormat,
    string? ProcessedFormat,
    string OriginalFileUrl,
    string? ProcessedModelUrl,
    bool CanRenderInBrowser,
    string? RenderMessage
);

public record FormatSupportDto(
    string Extension,
    string DisplayName,
    bool Supported,
    string ProcessingMethod,
    string Message
);

public record CapabilitiesDto(
    bool BlenderAvailable,
    string? BlenderVersion,
    string PrimaryViewingFormat,
    List<FormatSupportDto> Formats
);

public record ProjectDto(
    Guid Id,
    string Name,
    string Description,
    string BuildingType,
    LocationDto Location,
    BuildingInfoDto BuildingInfo,
    MaterialsDto Materials,
    OpeningsDto Openings,
    string AnalysisStatus,
    DateTime CreatedAt,
    DateTime UpdatedAt,
    ModelMetadataDto? CurrentModel
);

public record UploadModelResponseDto(ModelMetadataDto Model);
