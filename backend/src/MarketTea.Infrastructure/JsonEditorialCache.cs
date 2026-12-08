using System.Text.Json;
using MarketTea.Application;

namespace MarketTea.Infrastructure;

public sealed class JsonEditorialCache(string path) : IEditorialCache, IDisposable
{
    private readonly SemaphoreSlim gate = new(1, 1);
    private Dictionary<string, EditorialEntry>? entries;
    private FileStream? ownership;

    public async Task<EditorialEntry?> FindAsync(string key, CancellationToken token) =>
        await LockedAsync(() => Task.FromResult(entries!.GetValueOrDefault(key)), token);

    public async Task SaveAsync(EditorialEntry entry, CancellationToken token)
    {
        await LockedAsync(async () =>
        {
            var next = new Dictionary<string, EditorialEntry>(entries!, StringComparer.Ordinal) { [entry.Key] = entry };
            next = next.OrderByDescending(pair => pair.Value.GeneratedAt).Take(256)
                .ToDictionary(pair => pair.Key, pair => pair.Value, StringComparer.Ordinal);
            var bytes = JsonSerializer.SerializeToUtf8Bytes(next);
            while (bytes.Length > 4_000_000 && next.Count > 1)
            {
                next.Remove(next.MinBy(pair => pair.Value.GeneratedAt).Key);
                bytes = JsonSerializer.SerializeToUtf8Bytes(next);
            }
            if (bytes.Length > 4_000_000) throw new IOException("Editorial cache exceeds its storage bound.");
            var temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
            try
            {
                await File.WriteAllBytesAsync(temporary, bytes, token);
                File.Move(temporary, path, true);
                entries = next;
            }
            finally { if (File.Exists(temporary)) File.Delete(temporary); }
            return true;
        }, token);
    }

    private async Task<T> LockedAsync<T>(Func<Task<T>> action, CancellationToken token)
    {
        await gate.WaitAsync(token);
        try
        {
            if (entries is null)
            {
                Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path))!);
                ownership ??= new FileStream(path + ".lock", FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);
                if (File.Exists(path))
                {
                    if (new FileInfo(path).Length > 4_000_000) throw new IOException("Editorial cache exceeds its storage bound.");
                    await using var stream = File.OpenRead(path);
                    var loaded = await JsonSerializer.DeserializeAsync<Dictionary<string, EditorialEntry>>(stream, cancellationToken: token);
                    if (loaded is null || loaded.Count > 256 || loaded.Any(pair => pair.Value is null
                        || pair.Key.Length != 64 || pair.Key.Any(c => !char.IsAsciiHexDigit(c))
                        || pair.Key != pair.Value.Key || pair.Value.Draft is null
                        || string.IsNullOrWhiteSpace(pair.Value.Model) || string.IsNullOrWhiteSpace(pair.Value.ModelRevision)
                        || string.IsNullOrWhiteSpace(pair.Value.PromptVersion)))
                        throw new JsonException("Invalid editorial cache.");
                    entries = loaded;
                }
                else entries = new(StringComparer.Ordinal);
            }
            return await action();
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException or JsonException)
        {
            entries = null;
            throw new EditorialException("EDITORIAL_STORAGE_ERROR",
                "The local editorial cache could not be read or written. Check integrity, permissions and single-process ownership.", inner: error);
        }
        finally { gate.Release(); }
    }

    public void Dispose()
    {
        ownership?.Dispose();
        gate.Dispose();
    }
}
