using System.Text.Json;
using MarketTea.Application;

namespace MarketTea.Infrastructure;

public sealed class JsonStoryArchive(string path, TimeProvider? clock = null) : IStoryArchive, IDisposable
{
    private readonly TimeProvider time = clock ?? TimeProvider.System;
    private readonly SemaphoreSlim gate = new(1, 1);
    private Dictionary<string, ArchivedStory>? entries;
    private DateTimeOffset? lastSnapshot;
    private FileStream? ownership;

    public async Task SaveAsync(NewsSnapshot snapshot, CancellationToken cancellationToken)
    {
        await LockedAsync(async () =>
        {
            if (lastSnapshot == snapshot.ReceivedAt) return;
            var cutoff = time.GetUtcNow().AddDays(-14);
            var next = new Dictionary<string, ArchivedStory>(entries!, StringComparer.Ordinal);
            foreach (var article in snapshot.Articles.Where(article => (article.PublishedAt ?? article.FirstSeenAt) >= cutoff))
                next[article.Url.AbsoluteUri] = new ArchivedStory(article, snapshot.ReceivedAt,
                    snapshot.Source, snapshot.SourceUrl, snapshot.DataStatus);
            next = next.OrderByDescending(pair => pair.Value.ReceivedAt).Take(1000)
                .ToDictionary(pair => pair.Key, pair => pair.Value, StringComparer.Ordinal);
            await PersistAsync(next, cancellationToken);
            lastSnapshot = snapshot.ReceivedAt;
        }, cancellationToken);
    }

    private async Task PersistAsync(Dictionary<string, ArchivedStory> next, CancellationToken cancellationToken)
    {
        var content = JsonSerializer.SerializeToUtf8Bytes(next);
        if (content.Length > 5_000_000) throw new IOException("Archive exceeds the local storage bound.");
        var temporary = path + "." + Guid.NewGuid().ToString("N") + ".tmp";
        try
        {
            await File.WriteAllBytesAsync(temporary, content, cancellationToken);
            File.Move(temporary, path, true);
            entries = next;
        }
        finally
        {
            if (File.Exists(temporary)) File.Delete(temporary);
        }
    }

    public async Task<ArchivedStory?> FindAsync(string url, CancellationToken cancellationToken)
    {
        ArchivedStory? found = null;
        await LockedAsync(() =>
        {
            entries!.TryGetValue(url, out found);
            return Task.CompletedTask;
        }, cancellationToken);
        return found;
    }

    private async Task LockedAsync(Func<Task> action, CancellationToken cancellationToken)
    {
        await gate.WaitAsync(cancellationToken);
        try
        {
            if (entries is null)
            {
                Directory.CreateDirectory(Path.GetDirectoryName(Path.GetFullPath(path))!);
                ownership ??= new FileStream(path + ".lock", FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);
                entries = new Dictionary<string, ArchivedStory>(StringComparer.Ordinal);
                if (File.Exists(path))
                {
                    if (new FileInfo(path).Length > 5_000_000) throw new IOException("Archive exceeds the local storage bound.");
                    await using var stream = File.OpenRead(path);
                    var loaded = await JsonSerializer.DeserializeAsync<Dictionary<string, ArchivedStory>>(stream,
                        cancellationToken: cancellationToken);
                    if (loaded is null || loaded.Count > 1000
                        || loaded.Any(pair => pair.Value?.Article?.Url is not { IsAbsoluteUri: true } url
                            || pair.Key != url.AbsoluteUri || url.Scheme != Uri.UriSchemeHttps
                            || string.IsNullOrWhiteSpace(pair.Value.Article.Title)
                            || pair.Value.Article.FeedUrls is null
                            || pair.Value.Article.FeedUrls.Any(feed => feed is not { IsAbsoluteUri: true } || feed.Scheme != Uri.UriSchemeHttps)
                            || pair.Value.SourceUrl is not { IsAbsoluteUri: true }
                            || string.IsNullOrWhiteSpace(pair.Value.Source)
                            || string.IsNullOrWhiteSpace(pair.Value.DataStatus)))
                        throw new JsonException("Invalid local archive records.");
                    entries = loaded;
                }
            }
            var cutoff = time.GetUtcNow().AddDays(-14);
            var expired = entries.Where(pair => (pair.Value.Article.PublishedAt ?? pair.Value.Article.FirstSeenAt) < cutoff)
                .Select(pair => pair.Key).ToArray();
            if (expired.Length > 0)
            {
                var next = new Dictionary<string, ArchivedStory>(entries, StringComparer.Ordinal);
                foreach (var url in expired) next.Remove(url);
                await PersistAsync(next, cancellationToken);
            }
            await action();
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException or JsonException)
        {
            entries = null;
            throw new SourceUnavailableException("ARCHIVE_STORAGE_ERROR",
                "The local news archive could not be read or written. Check its permissions, integrity and single-process ownership.", error);
        }
        finally { gate.Release(); }
    }

    public void Dispose()
    {
        ownership?.Dispose();
        gate.Dispose();
    }
}
