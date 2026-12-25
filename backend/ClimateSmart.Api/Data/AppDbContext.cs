using ClimateSmart.Api.Entities;
using Microsoft.EntityFrameworkCore;

namespace ClimateSmart.Api.Data;

public class AppDbContext : DbContext
{
    public AppDbContext(DbContextOptions<AppDbContext> options) : base(options) { }

    public DbSet<Project> Projects => Set<Project>();
    public DbSet<BuildingModel> BuildingModels => Set<BuildingModel>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<Project>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.Name).HasMaxLength(200).IsRequired();
            b.Property(x => x.BuildingType).HasMaxLength(100);
            b.Property(x => x.AnalysisStatus).HasMaxLength(50);
            b.OwnsOne(x => x.Location);
            b.OwnsOne(x => x.BuildingInfo);
            b.OwnsOne(x => x.Materials);
            b.OwnsOne(x => x.Openings);
            b.HasMany(x => x.Models)
                .WithOne(x => x.Project)
                .HasForeignKey(x => x.ProjectId)
                .OnDelete(DeleteBehavior.Cascade);
            b.HasOne(x => x.CurrentModel)
                .WithMany()
                .HasForeignKey(x => x.CurrentModelId)
                .OnDelete(DeleteBehavior.SetNull);
        });

        modelBuilder.Entity<BuildingModel>(b =>
        {
            b.HasKey(x => x.Id);
            b.Property(x => x.OriginalFileName).HasMaxLength(260);
            b.Property(x => x.FileExtension).HasMaxLength(20);
            b.Property(x => x.ContentType).HasMaxLength(120);
            b.Property(x => x.OriginalStorageKey).HasMaxLength(500);
            b.Property(x => x.ProcessedStorageKey).HasMaxLength(500);
            b.Property(x => x.UploadStatus).HasMaxLength(40);
            b.Property(x => x.ProcessingStatus).HasMaxLength(40);
            b.Property(x => x.ModelKind).HasMaxLength(40);
            b.Property(x => x.DisplayFormat).HasMaxLength(20);
            b.HasIndex(x => x.ProjectId);
            b.HasIndex(x => new { x.ProjectId, x.IsCurrent });
        });
    }
}
