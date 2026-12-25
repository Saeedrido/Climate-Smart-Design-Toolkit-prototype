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
        .WithOrigins(
            "http://localhost:5173", "http://127.0.0.1:5173",
            "http://localhost:4173", "http://127.0.0.1:4173"
        )
        .AllowAnyHeader()
        .AllowAnyMethod()
        .WithExposedHeaders("Content-Disposition"));
});

var app = builder.Build();

using (var scope = app.Services.CreateScope())
{
    var db = scope.ServiceProvider.GetRequiredService<AppDbContext>();
    db.Database.Migrate();
}

if (app.Environment.IsDevelopment())
{
    app.UseSwagger();
    app.UseSwaggerUI();
}

app.UseCors("frontend");
app.MapControllers();

app.MapGet("/api/health", () => Results.Ok(new { status = "ok", time = DateTime.UtcNow }));

app.Run();

public partial class Program { }
