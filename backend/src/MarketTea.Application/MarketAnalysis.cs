using System.Collections.Concurrent;
using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using MarketTea.Domain;

namespace MarketTea.Application;

public sealed record MarketCandidate(string Symbol, string CompanyName, string Relationship, string Channel,
    string Direction, string BusinessContext, string Rationale, string Condition, string CounterCase,
    string EvidenceQuote, string Horizon, string Confidence);
public sealed record MarketAnalysisDraft(string Summary, MarketCandidate[] Candidates);
public sealed record ListingReceipt(string SourceUrl, DateTimeOffset ObservedAt, string Fingerprint);
public sealed record InstrumentSnapshot(IReadOnlyDictionary<string, ListedStock> Stocks, ListingReceipt Receipt);
public sealed record AnalysedStock(ListedStock Stock, MarketCandidate Analysis);
public sealed record MarketAnalysisEntry(string Key, string Model, string ModelRevision, string PromptVersion,
    DateTimeOffset GeneratedAt, ListingReceipt Listing, string Summary, AnalysedStock[] Stocks);
public sealed record MarketAnalysisState(string Status, MarketAnalysisEntry? Analysis, PreparationIssue? Error);

public interface IMarketAnalyzer
{
    bool IsConfigured { get; }
    string Model { get; }
    string Revision { get; }
    Task<MarketAnalysisDraft> AnalyzeAsync(SourceArticle article, CancellationToken token);
}

public interface IInstrumentDirectory
{
    Task<InstrumentSnapshot> ReadAsync(CancellationToken token);
}

public interface IMarketAnalysisCache
{
    Task<MarketAnalysisEntry?> FindAsync(string key, CancellationToken token);
    Task SaveAsync(MarketAnalysisEntry entry, CancellationToken token);
}

public sealed class MarketAnalysis(IStoryArchive archive, IMarketAnalyzer analyzer, IInstrumentDirectory directory,
    IMarketAnalysisCache cache, TimeProvider clock) : IDisposable
{
    public const string PromptVersion = "market-transmission-v2";
    private readonly ConcurrentDictionary<string, PreparationIssue> failures = new(StringComparer.Ordinal);
    private readonly SemaphoreSlim generation = new(1, 1);
    private PreparationIssue? paused;
    public void Pause(PreparationIssue? reason = null) => paused = reason ?? new("MARKET_ANALYSIS_RUN_LIMIT",
        "Backend market analysis is paused at this run's call limit. Completed Tea and cached analyses remain readable.");
    public string KeyFor(SourceArticle article) => KeyFor(article, analyzer.Revision);
    private string KeyFor(SourceArticle article, string revision) => Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(
        JsonSerializer.Serialize(new
        {
            article.Title,
            article.Excerpt,
            article.Url,
            article.PublishedAt,
            article.Publisher,
            article.FeedUrl,
            analyzer.Model,
            Revision = revision,
            PromptVersion
        }))));

    private async Task<MarketAnalysisEntry?> FindCachedAsync(SourceArticle article, CancellationToken token)
    {
        var revisions = new[] { analyzer.Revision }
            .Concat(analyzer is IEditorialCacheRevisions policy ? policy.CacheReadRevisions : []).Distinct(StringComparer.Ordinal);
        foreach (var revision in revisions)
        {
            var key = KeyFor(article, revision);
            var entry = await cache.FindAsync(key, token);
            if (entry is null) continue;
            if (entry.Key != key || entry.Model != analyzer.Model || entry.ModelRevision != revision) throw Invalid();
            return entry;
        }
        return null;
    }

    public async Task<MarketAnalysisState> ReadAsync(string url, bool generate, CancellationToken token)
    {
        if (!analyzer.IsConfigured)
            return new("unavailable", null, new("MARKET_ANALYZER_NOT_CONFIGURED", "Backend market analysis is not configured. No claim of no exposure is being made."));
        var stored = await archive.FindAsync(url, token);
        if (stored is null) return new("unavailable", null, new("MARKET_SOURCE_MISSING", "The source is not in the local archive."));
        var article = stored.Article;
        var key = KeyFor(article);
        try
        {
            var cached = await FindCachedAsync(article, token);
            if (cached is not null)
            {
                ValidateEntry(cached, article);
                return new("ready", cached, null);
            }
            if (!generate) return failures.TryGetValue(key, out var failure)
                ? new("failed", null, failure) : paused is not null ? new("unavailable", null, paused) : new("pending", null, null);
            if (!IndianMarketScope.Matches(article.Title, article.Excerpt))
                throw new EditorialException("MARKET_SCOPE_INVALID", "This source is outside the configured Indian-market scope.");
            await generation.WaitAsync(token);
            try
            {
                cached = await FindCachedAsync(article, token);
                if (cached is not null)
                {
                    ValidateEntry(cached, article);
                    return new("ready", cached, null);
                }
                using var deadline = CancellationTokenSource.CreateLinkedTokenSource(token);
                deadline.CancelAfter(TimeSpan.FromSeconds(120));
                var listing = await directory.ReadAsync(deadline.Token);
                var draft = await analyzer.AnalyzeAsync(article, deadline.Token);
                ValidateDraft(draft, article);
                var stocks = draft.Candidates.Select(candidate =>
                {
                    if (!listing.Stocks.TryGetValue(candidate.Symbol, out var stock)
                        || Identity(stock.Name) != Identity(candidate.CompanyName))
                        throw new EditorialException("MARKET_IDENTITY_UNVERIFIED",
                            "An AI-proposed symbol/company pair could not be verified against the NSE listing directory. No candidate was substituted.");
                    if (candidate.Relationship == "direct" && !ListedStocks.Mentions(article, stock)) throw Invalid();
                    return new AnalysedStock(stock, candidate);
                }).ToArray();
                var entry = new MarketAnalysisEntry(key, analyzer.Model, analyzer.Revision, PromptVersion,
                    clock.GetUtcNow(), listing.Receipt, draft.Summary, stocks);
                ValidateEntry(entry, article);
                await cache.SaveAsync(entry, token);
                failures.TryRemove(key, out _);
                return new("ready", entry, null);
            }
            finally { generation.Release(); }
        }
        catch (OperationCanceledException error) when (!token.IsCancellationRequested)
        {
            var failure = new PreparationIssue("MARKET_ANALYSIS_TIMEOUT", "Market analysis exceeded its deadline. Tea remains readable; no stock hypothesis was substituted.");
            failures[key] = failure;
            throw new EditorialException(failure.Code, failure.Message, inner: error);
        }
        catch (EditorialException error)
        {
            var failure = new PreparationIssue(error.Code, error.Message);
            failures[key] = failure;
            if (error.Code == "EDITORIAL_RUN_LIMIT") Pause();
            if (generate) throw;
            return new("failed", null, failure);
        }
    }

    public static void ValidateDraft(MarketAnalysisDraft? draft, SourceArticle article)
    {
        var source = article.Title + "\n" + article.Excerpt;
        if (draft is null || !Text(draft.Summary, 1000) || draft.Candidates is not { Length: <= 8 })
            throw Invalid();
        var seen = new HashSet<string>(StringComparer.Ordinal);
        foreach (var item in draft.Candidates)
            if (item is null || !Text(item.Symbol, 30) || !seen.Add(item.Symbol) || !Text(item.CompanyName, 200)
                || item.Relationship is not ("direct" or "indirect")
                || item.Channel is not ("operations" or "supply-chain" or "competition" or "demand" or "costs" or "regulation" or "financing" or "sector-sentiment")
                || item.Direction is not ("potential-upside" or "potential-downside" or "unclear")
                || !Text(item.BusinessContext, 500) || !Text(item.Rationale, 600) || !Text(item.Condition, 500)
                || !Text(item.CounterCase, 500) || item.EvidenceQuote is not { Length: >= 8 and <= 1200 }
                || !source.Contains(item.EvidenceQuote, StringComparison.Ordinal)
                || item.Horizon is not ("near-term" or "longer-term" or "unspecified")
                || item.Confidence is not ("low" or "moderate")
                || (item.Relationship == "indirect" && item.Confidence != "low"))
                throw Invalid();
    }

    public static void ValidateEntry(MarketAnalysisEntry entry, SourceArticle article)
    {
        if (entry.Key is not { Length: 64 } || entry.Key.Any(c => !char.IsAsciiHexDigit(c))
            || !Text(entry.Model, 200) || !Text(entry.ModelRevision, 200) || entry.PromptVersion != PromptVersion
            || entry.GeneratedAt == default || entry.Stocks is null || entry.Listing is null
            || entry.Listing.SourceUrl != ListedStocks.ReferenceUrl
            || entry.Listing.Fingerprint is not { Length: 64 }
            || entry.Listing.Fingerprint.Any(c => !char.IsAsciiHexDigit(c))
            || entry.Listing.ObservedAt == default || entry.Listing.ObservedAt > entry.GeneratedAt.AddMinutes(1)
            || entry.Stocks.Any(item => item is null || item.Stock is null || item.Analysis is null
                || !Text(item.Stock.Name, 200) || !Text(item.Analysis.CompanyName, 200) || !Text(item.Stock.Symbol, 30)
                || item.Stock.Symbol != item.Analysis.Symbol || item.Stock.Kind != "equity" || item.Stock.Exchange != "NSE"
                || Identity(item.Stock.Name) != Identity(item.Analysis.CompanyName)))
            throw Invalid();
        ValidateDraft(new(entry.Summary, entry.Stocks.Select(item => item.Analysis).ToArray()), article);
    }

    private static string Identity(string name) => string.Concat(name.ToUpperInvariant().Split(
        [' ', '.', ',', '-', '(', ')', '&'], StringSplitOptions.RemoveEmptyEntries)
        .Where(word => word is not ("LIMITED" or "LTD")));
    private static bool Text(string? text, int limit) => !string.IsNullOrWhiteSpace(text) && text.Length <= limit
        && !text.Contains('<') && !text.Contains('>') && !text.Contains("http", StringComparison.OrdinalIgnoreCase);
    private static EditorialException Invalid() => new("MARKET_INVALID_ANALYSIS",
        "The AI returned an invalid market-analysis contract. No stock hypothesis was published.");
    public void Dispose() => generation.Dispose();
}
