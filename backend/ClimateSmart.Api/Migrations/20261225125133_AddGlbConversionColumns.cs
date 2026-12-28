using System;
using Microsoft.EntityFrameworkCore.Migrations;

#nullable disable

namespace ClimateSmart.Api.Migrations
{
    /// <inheritdoc />
    public partial class AddGlbConversionColumns : Migration
    {
        /// <inheritdoc />
        protected override void Up(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.CreateTable(
                name: "BuildingModels",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    ProjectId = table.Column<Guid>(type: "TEXT", nullable: false),
                    OriginalFileName = table.Column<string>(type: "TEXT", maxLength: 260, nullable: false),
                    FileExtension = table.Column<string>(type: "TEXT", maxLength: 20, nullable: false),
                    ContentType = table.Column<string>(type: "TEXT", maxLength: 120, nullable: false),
                    FileSizeBytes = table.Column<long>(type: "INTEGER", nullable: false),
                    OriginalStorageKey = table.Column<string>(type: "TEXT", maxLength: 500, nullable: false),
                    ProcessedStorageKey = table.Column<string>(type: "TEXT", maxLength: 500, nullable: true),
                    UploadStatus = table.Column<string>(type: "TEXT", maxLength: 40, nullable: false),
                    ProcessingStatus = table.Column<string>(type: "TEXT", maxLength: 40, nullable: false),
                    ProcessingStage = table.Column<string>(type: "TEXT", nullable: false),
                    ProcessingProgress = table.Column<int>(type: "INTEGER", nullable: false),
                    ProcessingError = table.Column<string>(type: "TEXT", nullable: true),
                    UploadedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    ProcessedAt = table.Column<DateTime>(type: "TEXT", nullable: true),
                    WidthMeters = table.Column<double>(type: "REAL", nullable: true),
                    DepthMeters = table.Column<double>(type: "REAL", nullable: true),
                    HeightMeters = table.Column<double>(type: "REAL", nullable: true),
                    MeshCount = table.Column<int>(type: "INTEGER", nullable: true),
                    TriangleCount = table.Column<int>(type: "INTEGER", nullable: true),
                    MaterialCount = table.Column<int>(type: "INTEGER", nullable: true),
                    TextureCount = table.Column<int>(type: "INTEGER", nullable: true),
                    FloorCount = table.Column<int>(type: "INTEGER", nullable: true),
                    DetectedSurfaces = table.Column<int>(type: "INTEGER", nullable: true),
                    DetectedOpenings = table.Column<int>(type: "INTEGER", nullable: true),
                    IsCurrent = table.Column<bool>(type: "INTEGER", nullable: false),
                    ModelKind = table.Column<string>(type: "TEXT", maxLength: 40, nullable: false),
                    DisplayFormat = table.Column<string>(type: "TEXT", maxLength: 20, nullable: false),
                    ProcessedFormat = table.Column<string>(type: "TEXT", nullable: true),
                    Notes = table.Column<string>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_BuildingModels", x => x.Id);
                });

            migrationBuilder.CreateTable(
                name: "Projects",
                columns: table => new
                {
                    Id = table.Column<Guid>(type: "TEXT", nullable: false),
                    Name = table.Column<string>(type: "TEXT", maxLength: 200, nullable: false),
                    Description = table.Column<string>(type: "TEXT", nullable: false),
                    BuildingType = table.Column<string>(type: "TEXT", maxLength: 100, nullable: false),
                    AnalysisStatus = table.Column<string>(type: "TEXT", maxLength: 50, nullable: false),
                    CreatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    UpdatedAt = table.Column<DateTime>(type: "TEXT", nullable: false),
                    Location_Country = table.Column<string>(type: "TEXT", nullable: false),
                    Location_State = table.Column<string>(type: "TEXT", nullable: false),
                    Location_City = table.Column<string>(type: "TEXT", nullable: false),
                    Location_Address = table.Column<string>(type: "TEXT", nullable: false),
                    BuildingInfo_BuildingType = table.Column<string>(type: "TEXT", nullable: false),
                    BuildingInfo_Floors = table.Column<int>(type: "INTEGER", nullable: false),
                    BuildingInfo_FloorArea = table.Column<double>(type: "REAL", nullable: false),
                    BuildingInfo_Height = table.Column<double>(type: "REAL", nullable: false),
                    BuildingInfo_Length = table.Column<double>(type: "REAL", nullable: false),
                    BuildingInfo_Width = table.Column<double>(type: "REAL", nullable: false),
                    BuildingInfo_Orientation = table.Column<double>(type: "REAL", nullable: false),
                    BuildingInfo_NorthDirection = table.Column<double>(type: "REAL", nullable: false),
                    BuildingInfo_Rooms = table.Column<int>(type: "INTEGER", nullable: false),
                    BuildingInfo_OccupancyType = table.Column<string>(type: "TEXT", nullable: false),
                    Materials_ExternalWall = table.Column<string>(type: "TEXT", nullable: false),
                    Materials_WallThickness = table.Column<double>(type: "REAL", nullable: false),
                    Materials_Roof = table.Column<string>(type: "TEXT", nullable: false),
                    Materials_RoofFinish = table.Column<string>(type: "TEXT", nullable: false),
                    Materials_Ceiling = table.Column<string>(type: "TEXT", nullable: false),
                    Materials_WindowGlass = table.Column<string>(type: "TEXT", nullable: false),
                    Materials_WindowFrame = table.Column<string>(type: "TEXT", nullable: false),
                    Materials_Floor = table.Column<string>(type: "TEXT", nullable: false),
                    Materials_Insulation = table.Column<string>(type: "TEXT", nullable: false),
                    Openings_WindowToWallRatio = table.Column<double>(type: "REAL", nullable: false),
                    Openings_WindowSizes = table.Column<string>(type: "TEXT", nullable: false),
                    Openings_WindowPositions = table.Column<string>(type: "TEXT", nullable: false),
                    Openings_WindowOrientation = table.Column<double>(type: "REAL", nullable: false),
                    Openings_NumberOfOpenings = table.Column<int>(type: "INTEGER", nullable: false),
                    Openings_ExternalShading = table.Column<bool>(type: "INTEGER", nullable: false),
                    Openings_RoofOverhang = table.Column<double>(type: "REAL", nullable: false),
                    Openings_Louvers = table.Column<bool>(type: "INTEGER", nullable: false),
                    Openings_ShadingType = table.Column<string>(type: "TEXT", nullable: false),
                    CurrentModelId = table.Column<Guid>(type: "TEXT", nullable: true)
                },
                constraints: table =>
                {
                    table.PrimaryKey("PK_Projects", x => x.Id);
                    table.ForeignKey(
                        name: "FK_Projects_BuildingModels_CurrentModelId",
                        column: x => x.CurrentModelId,
                        principalTable: "BuildingModels",
                        principalColumn: "Id",
                        onDelete: ReferentialAction.SetNull);
                });

            migrationBuilder.CreateIndex(
                name: "IX_BuildingModels_ProjectId",
                table: "BuildingModels",
                column: "ProjectId");

            migrationBuilder.CreateIndex(
                name: "IX_BuildingModels_ProjectId_IsCurrent",
                table: "BuildingModels",
                columns: new[] { "ProjectId", "IsCurrent" });

            migrationBuilder.CreateIndex(
                name: "IX_Projects_CurrentModelId",
                table: "Projects",
                column: "CurrentModelId");

            migrationBuilder.AddForeignKey(
                name: "FK_BuildingModels_Projects_ProjectId",
                table: "BuildingModels",
                column: "ProjectId",
                principalTable: "Projects",
                principalColumn: "Id",
                onDelete: ReferentialAction.Cascade);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropForeignKey(
                name: "FK_BuildingModels_Projects_ProjectId",
                table: "BuildingModels");

            migrationBuilder.DropTable(
                name: "Projects");

            migrationBuilder.DropTable(
                name: "BuildingModels");
        }
    }
}
