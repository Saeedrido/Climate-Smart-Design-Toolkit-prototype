namespace ClimateSmart.Api.Storage;

public interface IFileStorage
{
    Task<string> SaveAsync(Stream content, string storageKey, string contentType, CancellationToken ct = default);
    Task<Stream> OpenReadAsync(string storageKey, CancellationToken ct = default);
    Task DeleteAsync(string storageKey, CancellationToken ct = default);
    Task<bool> ExistsAsync(string storageKey, CancellationToken ct = default);
    string GetPhysicalPath(string storageKey);
}

public class LocalFileStorage : IFileStorage
{
    private readonly string _root;
    public LocalFileStorage(IConfiguration config)
    {
        _root = config["Storage:LocalRoot"] ?? Path.Combine(AppContext.BaseDirectory, "App_Data", "storage");
        Directory.CreateDirectory(_root);
    }

    public Task<string> SaveAsync(Stream content, string storageKey, string contentType, CancellationToken ct = default)
    {
        var full = GetPhysicalPath(storageKey);
        Directory.CreateDirectory(Path.GetDirectoryName(full)!);
        using var fs = new FileStream(full, FileMode.Create, FileAccess.Write, FileShare.None);
        content.CopyTo(fs);
        return Task.FromResult(storageKey);
    }

    public Task<Stream> OpenReadAsync(string storageKey, CancellationToken ct = default)
    {
        var full = GetPhysicalPath(storageKey);
        Stream s = new FileStream(full, FileMode.Open, FileAccess.Read, FileShare.Read);
        return Task.FromResult(s);
    }

    public Task DeleteAsync(string storageKey, CancellationToken ct = default)
    {
        var full = GetPhysicalPath(storageKey);
        if (File.Exists(full)) File.Delete(full);
        return Task.CompletedTask;
    }

    public Task<bool> ExistsAsync(string storageKey, CancellationToken ct = default)
        => Task.FromResult(File.Exists(GetPhysicalPath(storageKey)));

    public string GetPhysicalPath(string storageKey)
    {
        var safe = storageKey.Replace('\\', '/').TrimStart('/');
        if (safe.Contains("..", StringComparison.Ordinal)) throw new InvalidOperationException("Invalid storage key.");
        return Path.Combine(_root, safe.Replace('/', Path.DirectorySeparatorChar));
    }
}

// S3-compatible placeholder (config-driven). For real deployment, wire AWS SDK / MinIO SDK.
// This keeps the abstraction explicit without pretending S3 is active in dev.
public class S3CompatibleFileStorage : IFileStorage
{
    private readonly LocalFileStorage _fallback;
    private readonly ILogger<S3CompatibleFileStorage> _logger;
    public S3CompatibleFileStorage(LocalFileStorage fallback, ILogger<S3CompatibleFileStorage> logger)
    {
        _fallback = fallback;
        _logger = logger;
    }

    public Task<string> SaveAsync(Stream content, string storageKey, string contentType, CancellationToken ct = default)
    {
        _logger.LogWarning("S3CompatibleFileStorage not configured with a real provider; falling back to local storage for key {Key}", storageKey);
        return _fallback.SaveAsync(content, storageKey, contentType, ct);
    }
    public Task<Stream> OpenReadAsync(string storageKey, CancellationToken ct = default) => _fallback.OpenReadAsync(storageKey, ct);
    public Task DeleteAsync(string storageKey, CancellationToken ct = default) => _fallback.DeleteAsync(storageKey, ct);
    public Task<bool> ExistsAsync(string storageKey, CancellationToken ct = default) => _fallback.ExistsAsync(storageKey, ct);
    public string GetPhysicalPath(string storageKey) => _fallback.GetPhysicalPath(storageKey);
}
