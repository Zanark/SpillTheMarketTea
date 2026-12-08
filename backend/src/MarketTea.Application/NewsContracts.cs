using MarketTea.Domain;

namespace MarketTea.Application;

public sealed record NewsSnapshot(IReadOnlyList<SourceArticle> Articles, DateTimeOffset ReceivedAt, int Skipped);

public interface INewsSource
{
    Task<NewsSnapshot> FetchAsync(CancellationToken cancellationToken);
}

public sealed class SourceUnavailableException(string reasonCode, string message) : Exception(message)
{
    public string ReasonCode { get; } = reasonCode;
}

public sealed class GetCurrentNews(INewsSource source)
{
    public Task<NewsSnapshot> ExecuteAsync(CancellationToken cancellationToken) =>
        source.FetchAsync(cancellationToken);
}
