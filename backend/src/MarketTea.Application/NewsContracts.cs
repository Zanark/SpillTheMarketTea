using MarketTea.Domain;

namespace MarketTea.Application;

public sealed record FeedReceipt(string Name, Uri Url, string Status, string? Error);

public sealed record NewsSnapshot(IReadOnlyList<SourceArticle> Articles, DateTimeOffset ReceivedAt, int Skipped)
{
    public string Source { get; init; } = "GDELT DOC 2.0";
    public Uri SourceUrl { get; init; } = new("https://www.gdeltproject.org/");
    public string DataStatus { get; init; } = "indexed-news-not-guaranteed-realtime";
    public IReadOnlyList<FeedReceipt> Feeds { get; init; } = [];
    public string Market { get; init; } = "IN";
    public int MarketExcluded { get; init; }
}

public sealed record ArchivedStory(SourceArticle Article, DateTimeOffset ReceivedAt, string Source,
    Uri SourceUrl, string DataStatus);

public interface IStoryArchive
{
    Task SaveAsync(NewsSnapshot snapshot, CancellationToken cancellationToken);
    Task<ArchivedStory?> FindAsync(string url, CancellationToken cancellationToken);
}

public interface INewsSource
{
    Task<NewsSnapshot> FetchAsync(CancellationToken cancellationToken);
}

public sealed class SourceUnavailableException(string reasonCode, string message, Exception? inner = null) : Exception(message, inner)
{
    public string ReasonCode { get; } = reasonCode;
}

public sealed class GetCurrentNews(INewsSource source, IStoryArchive archive)
{
    public async Task<NewsSnapshot> ExecuteAsync(CancellationToken cancellationToken)
    {
        var snapshot = await source.FetchAsync(cancellationToken);
        await archive.SaveAsync(snapshot, cancellationToken);
        return snapshot;
    }
}
