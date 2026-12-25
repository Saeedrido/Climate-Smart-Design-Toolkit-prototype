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
            migrationBuilder.AddColumn<string>(
                name: "ProcessingStage",
                table: "BuildingModels",
                type: "TEXT",
                maxLength: 60,
                nullable: false,
                defaultValue: "Uploading");

            migrationBuilder.AddColumn<int>(
                name: "ProcessingProgress",
                table: "BuildingModels",
                type: "INTEGER",
                nullable: false,
                defaultValue: 0);

            migrationBuilder.AddColumn<string>(
                name: "ProcessedFormat",
                table: "BuildingModels",
                type: "TEXT",
                maxLength: 20,
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "TriangleCount",
                table: "BuildingModels",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "MaterialCount",
                table: "BuildingModels",
                type: "INTEGER",
                nullable: true);

            migrationBuilder.AddColumn<int>(
                name: "TextureCount",
                table: "BuildingModels",
                type: "INTEGER",
                nullable: true);
        }

        /// <inheritdoc />
        protected override void Down(MigrationBuilder migrationBuilder)
        {
            migrationBuilder.DropColumn(
                name: "TextureCount",
                table: "BuildingModels");

            migrationBuilder.DropColumn(
                name: "MaterialCount",
                table: "BuildingModels");

            migrationBuilder.DropColumn(
                name: "TriangleCount",
                table: "BuildingModels");

            migrationBuilder.DropColumn(
                name: "ProcessedFormat",
                table: "BuildingModels");

            migrationBuilder.DropColumn(
                name: "ProcessingProgress",
                table: "BuildingModels");

            migrationBuilder.DropColumn(
                name: "ProcessingStage",
                table: "BuildingModels");
        }
    }
}
