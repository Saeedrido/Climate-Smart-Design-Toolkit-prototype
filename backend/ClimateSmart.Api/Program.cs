using ClimateSmart.Api.Data;
using ClimateSmart.Api.Processing;
using ClimateSmart.Api.Services;
using ClimateSmart.Api.Storage;
using Microsoft.AspNetCore.Http.Features;
using Microsoft.EntityFrameworkCore;

var builder = WebApplication.CreateBuilder(args);

builder.Services.AddControllers();
builder.Services.AddEndpointsApiExplorer();
builder.Services.AddSwaggerGen();

var dbPath = builder.Configuration["Database:Path"];
if (string.IsNullOrWhiteSpace(dbPath))
{
    var dataDir = Path.Combine(AppContext.BaseDirectory, "App_Data");
    Directory.CreateDirectory(dataDir);
    dbPath = Path.Combine(dataDir, "climatesmart.db");
}
else
{
    Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(dbPath)) ?? AppContext.BaseDirectory);
}

builder.Services.AddDbContext<AppDbContext>(opt => opt.UseSqlite($"Data Source={dbPath}"));

builder.Services.Configure<FormOptions>(o =>
{
    o.MultipartBodyLengthLimit = 250_000_000; // 250 MB
});

builder.Services.AddSingleton<LocalFileStorage>();
builder.Services.AddSingleton<IFileStorage>(sp =>
{
    var config = sp.GetRequiredService<IConfiguration>();
    var provider = config["Storage:Provider"] ?? "Local";
    if (provider.Equals("S3", StringComparison.OrdinalIgnoreCase))
        return new S3CompatibleFileStorage(sp.GetRequiredService<LocalFileStorage>(), sp.GetRequiredService<ILogger<S3CompatibleFileStorage>>());
    return sp.GetRequiredService<LocalFileStorage>();
});

builder.Services.AddSingleton<IModelProcessingQueue, InMemoryModelProcessingQueue>();
builder.Services.AddSingleton<IModelProcessor, BlenderModelProcessor>();
builder.Services.AddHostedService<ModelProcessingWorker>();
builder.Services.AddScoped<ProjectService>();
builder.Services.AddScoped<ModelService>();

builder.Services.AddCors(opt =>
{
    opt.AddPolicy("frontend", p => p
        // Vite auto-increments its dev port when 5173 is busy, so allow any
        // local dev/preview port while keeping cross-origin access local-only.
        .SetIsOriginAllowed(origin =>
            Uri.TryCreate(origin, UriKind.Absolute, out var uri) &&
            uri.Scheme == Uri.UriSchemeHttp &&
            uri.DnsSafeHost is "localhost" or "127.0.0.1" or "::1")
        .AllowAnyHeader()
        .AllowAnyMethod()
        .WithExposedHeaders("Content-Disposition"));
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();

    // Re-convert previously stored GLBs that need the current pipeline:
    //  - older Draco-compressed GLBs failed to load in the browser;
    //  - older material-less sources received one flat neutral clay material,
    //    which hid window openings; the current pipeline derives a semantic
    //    preview palette from real object names (transparent glazing, dark frames).
    // Re-queue from the stored original; original uploads are never modified.
    var storage = scope.ServiceProvider.GetRequiredService<IFileStorage>();
    var queue = scope.ServiceProvider.GetRequiredService<IModelProcessingQueue>();
    var logger = scope.ServiceProvider.GetRequiredService<ILogger<Program>>();
    var completed = await db.BuildingModels
        .Where(m => m.ProcessingStatus == "Completed" && m.ProcessedStorageKey != null && m.ProcessedStorageKey.EndsWith(".glb"))
        .ToListAsync();
    foreach (var model in completed)
    {
        try
        {
            await using var stream = await storage.OpenReadAsync(model.ProcessedStorageKey!, CancellationToken.None);
            using var reader = new BinaryReader(stream);
            var header = reader.ReadBytes(20);
            if (header.Length >= 20)
            {
                var jsonLen = BitConverter.ToInt32(header, 12);
                if (jsonLen > 0 && jsonLen < 2_000_000)
                {
                    var json = System.Text.Encoding.UTF8.GetString(reader.ReadBytes(jsonLen));
                    var needsDracoFix = json.Contains("KHR_draco_mesh_compression");
                    var needsPaletteFix = json.Contains("Source had no materials (neutral preview)");
                    if (needsDracoFix || needsPaletteFix)
                    {
                        model.ProcessingStatus = "Queued";
                        model.ProcessingStage = "Converting to GLB";
                        model.ProcessingProgress = 10;
                        model.ProcessedAt = null;
                        logger.LogInformation(
                            "Re-queuing model {ModelId} ({Reason}) for current GLB conversion",
                            model.Id, needsDracoFix ? "Draco" : "semantic preview palette");
                        await queue.QueueAsync(model.Id);
                    }
                }
            }
        }
        catch (Exception ex)
        {
            logger.LogWarning(ex, "Could not inspect stored GLB for model {ModelId}", model.Id);
        }
    }
    await db.SaveChangesAsync();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

// When the built React app is bundled into wwwroot (Docker/Render deployment),
// serve it from the same origin as the API so no cross-origin config is needed.
var indexFile = app.Environment.WebRootPath is { } webRoot
    ? Path.Combine(webRoot, "index.html")
    : null;
if (indexFile is not null && File.Exists(indexFile))
{
    app.UseDefaultFiles();
    app.UseStaticFiles();
    app.MapFallback(async context =>
    {
        if (context.Request.Path.StartsWithSegments("/api"))
        {
            context.Response.StatusCode = StatusCodes.Status404NotFound;
            return;
        }
        context.Response.ContentType = "text/html; charset=utf-8";
        await context.Response.SendFileAsync(indexFile);
    });
}

app.UseCors("frontend");
app.MapControllers();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok", time = DateTime.UtcNow }));

app.Run();

public partial class Program { }
