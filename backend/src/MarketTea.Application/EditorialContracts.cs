using System.Security.Cryptography;
using System.Text;
using System.Text.Json;
using MarketTea.Domain;

namespace MarketTea.Application;

public sealed record NarrativeBeat(string Text, string Basis, string[] EvidenceQuotes);
public sealed record TeaParagraph(string Text, string Basis, string[] EvidenceQuotes);
public sealed record Eli5Paragraph(string Text, string Basis, string[] EvidenceQuotes);
public sealed record StockImpact(string Symbol, string Direction, string Rationale, string Condition,
    string EvidenceQuote, string Horizon, string Confidence);
public sealed record NarrativeDraft(NarrativeBeat Happened, NarrativeBeat Why, NarrativeBeat Shareholder,
    NarrativeBeat WatchNext, StockImpact[] Impacts, TeaParagraph[]? Tea = null, Eli5Paragraph[]? Eli5 = null);
public sealed record EditorialEntry(string Key, string Model, string ModelRevision, string PromptVersion,
    DateTimeOffset GeneratedAt, NarrativeDraft Draft);
public sealed record EditorialState(string Status, bool Configured, IReadOnlyList<ListedStock> Stocks,
    EditorialEntry? Editorial);

public interface IEditorialWriter
{
    bool IsConfigured { get; }
    string Model { get; }
    string Revision { get; }
    string ProviderIdentity { get; }
    Task<NarrativeDraft> WriteAsync(SourceArticle article, IReadOnlyList<ListedStock> stocks, CancellationToken token);
}

public interface IEditorialCacheRevisions
{
    IReadOnlyList<string> CacheReadRevisions { get; }
}

public interface IEditorialCache
{
    Task<EditorialEntry?> FindAsync(string key, CancellationToken token);
    Task SaveAsync(EditorialEntry entry, CancellationToken token);
}

public sealed record EditorialBatchItem(string Id, SourceArticle Article, IReadOnlyList<ListedStock> Stocks);
public sealed record EditorialBatchResult(string Id, NarrativeDraft? Draft, EditorialException? Error);
public sealed record EditorialPreparationResult(SourceArticle Article, EditorialState? State, EditorialException? Error);

public interface IEditorialBatchWriter
{
    Task<IReadOnlyList<EditorialBatchResult>> WriteBatchAsync(IReadOnlyList<EditorialBatchItem> items, CancellationToken token);
}

public sealed class EditorialException(string code, string message, int statusCode = 503, Exception? inner = null)
    : Exception(message, inner)
{
    public string Code { get; } = code;
    public int StatusCode { get; } = statusCode;
}

public sealed class StoryEditorial(IStoryArchive archive, IEditorialWriter writer, IEditorialCache cache,
    TimeProvider clock) : IDisposable
{
    public const string PromptVersion = "grounded-tea-v10";
    private readonly SemaphoreSlim generation = new(1, 1);
    public bool IsConfigured => writer.IsConfigured;
    public string KeyFor(SourceArticle article) => Fingerprint(article, writer.ProviderIdentity, writer.Model, writer.Revision);
    public bool SupportsBatches => writer is IEditorialBatchWriter;
    private IEnumerable<string> ReadRevisions => new[] { writer.Revision }
        .Concat(writer is IEditorialCacheRevisions policy ? policy.CacheReadRevisions : []).Distinct(StringComparer.Ordinal);

    public bool Matches(SourceArticle article, EditorialEntry entry) =>
        entry.Model == writer.Model && entry.PromptVersion == PromptVersion
        && ReadRevisions.Contains(entry.ModelRevision, StringComparer.Ordinal)
        && entry.Key == Fingerprint(article, writer.ProviderIdentity, writer.Model, entry.ModelRevision);

    private async Task<EditorialEntry?> FindCachedAsync(SourceArticle article, IReadOnlyList<ListedStock> stocks, CancellationToken token)
    {
        foreach (var revision in ReadRevisions)
        {
            var entry = await cache.FindAsync(Fingerprint(article, writer.ProviderIdentity, writer.Model, revision), token);
            if (entry is null) continue;
            if (!Matches(article, entry))
                throw new EditorialException("EDITORIAL_INVALID_OUTPUT", "The cached narrative does not match its source/model/version identity.");
            EditorialValidation.Validate(entry.Draft, article, stocks);
            return entry;
        }
        return null;
    }

    public async Task<IReadOnlyList<EditorialPreparationResult>> PrepareBatchAsync(
        IReadOnlyList<SourceArticle> articles, CancellationToken token)
    {
        if (writer is not IEditorialBatchWriter batch) throw new InvalidOperationException("Writer does not support batches.");
        await generation.WaitAsync(token);
        try
        {
            var requests = new List<EditorialBatchItem>();
            var results = new List<EditorialPreparationResult>();
            foreach (var article in articles)
            {
                try
                {
                    var existing = await ReadAsync(article.Url.AbsoluteUri, false, token);
                    if (existing?.Editorial is { } cached && Matches(article, cached))
                        results.Add(new(article, existing, null));
                    else if (string.IsNullOrWhiteSpace(article.Excerpt) || article.Publisher is null || article.FeedUrl is null)
                        results.Add(new(article, null, new("EDITORIAL_INSUFFICIENT_SOURCE", "No usable publisher excerpt.")));
                    else requests.Add(new(KeyFor(article), article, ListedStocks.Match(article)));
                }
                catch (EditorialException error) { results.Add(new(article, null, error)); }
            }
            if (requests.Count == 0) return results;
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(token);
            deadline.CancelAfter(TimeSpan.FromSeconds(120));
            IReadOnlyList<EditorialBatchResult> written;
            try { written = await batch.WriteBatchAsync(requests, deadline.Token); }
            catch (OperationCanceledException error) when (!token.IsCancellationRequested)
            {
                throw new EditorialException("EDITORIAL_TIMEOUT", "The batch writer exceeded its time limit.", inner: error);
            }
            foreach (var result in written)
            {
                var request = requests.Single(item => item.Id == result.Id);
                try
                {
                    if (result.Error is not null) throw result.Error;
                    if (result.Draft is null) continue;
                    EditorialValidation.Validate(result.Draft, request.Article, request.Stocks);
                    var stored = await archive.FindAsync(request.Article.Url.AbsoluteUri, token);
                    if (stored is null || KeyFor(stored.Article) != request.Id)
                        throw new EditorialException("EDITORIAL_SOURCE_CHANGED", "Source changed before batch publication.");
                    var entry = new EditorialEntry(request.Id, writer.Model, writer.Revision, PromptVersion, clock.GetUtcNow(), result.Draft);
                    await cache.SaveAsync(entry, token);
                    results.Add(new(request.Article, new("ready", true, request.Stocks, entry), null));
                }
                catch (EditorialException error) { results.Add(new(request.Article, null, error)); }
            }
            return results;
        }
        finally { generation.Release(); }
    }

    public async Task<EditorialState?> ReadAsync(string url, bool generate, CancellationToken token)
    {
        var stored = await archive.FindAsync(url, token);
        if (stored is null) return null;
        var article = stored.Article;
        if (!IndianMarketScope.Matches(article.Title, article.Excerpt)) return null;
        var stocks = ListedStocks.Match(article);
        if (!writer.IsConfigured)
        {
            if (generate) throw new EditorialException("EDITORIAL_NOT_CONFIGURED",
                "The AI writer is not connected. No generated story or price prediction was substituted.");
            return new("not-configured", false, stocks, null);
        }
        var key = KeyFor(article);
        var cached = await FindCachedAsync(article, stocks, token);
        if (cached is not null)
        {
            return new("ready", true, stocks, cached);
        }
        if (!generate) return new("not-generated", true, stocks, null);
        if (string.IsNullOrWhiteSpace(article.Excerpt) || article.Publisher is null || article.FeedUrl is null)
            throw new EditorialException("EDITORIAL_INSUFFICIENT_SOURCE",
                "This story has no publisher excerpt suitable for the writer. Read the original report.");
        if (!await generation.WaitAsync(0, token))
            throw new EditorialException("EDITORIAL_BUSY", "The writer is working on another story. Try again shortly.", 429);
        try
        {
            // Recheck after acquiring the slot: overlapping requests must not pay twice.
            cached = await FindCachedAsync(article, stocks, token);
            if (cached is not null) return new("ready", true, stocks, cached);
            using var deadline = CancellationTokenSource.CreateLinkedTokenSource(token);
            deadline.CancelAfter(TimeSpan.FromSeconds(120));
            NarrativeDraft draft;
            try { draft = await writer.WriteAsync(article, stocks, deadline.Token); }
            catch (OperationCanceledException error) when (!token.IsCancellationRequested)
            {
                throw new EditorialException("EDITORIAL_TIMEOUT", "The writer exceeded its time limit. No partial story was published.", inner: error);
            }
            EditorialValidation.Validate(draft, article, stocks);
            var entry = new EditorialEntry(key, writer.Model, writer.Revision, PromptVersion, clock.GetUtcNow(), draft);
            await cache.SaveAsync(entry, token);
            return new("ready", true, stocks, entry);
        }
        finally { generation.Release(); }
    }

    public static string Fingerprint(SourceArticle article, string provider, string model, string revision) =>
        Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(JsonSerializer.Serialize(new
        {
            article.Title,
            article.Excerpt,
            article.Url,
            article.Publisher,
            article.PublishedAt,
            article.FeedUrl,
            provider,
            model,
            revision,
            PromptVersion,
            ListedStocks.Version
        }))));

    public void Dispose() => generation.Dispose();
}

public static class EditorialValidation
{
    public static void Validate(NarrativeDraft? draft, SourceArticle article, IReadOnlyList<ListedStock> stocks)
    {
        if (draft is null || draft.Impacts is null || draft.Impacts.Length != stocks.Count)
            throw Invalid();
        var source = article.Title + "\n" + article.Excerpt;
        if (draft.Tea is not { Length: >= 3 and <= 5 }
            || draft.Tea.Any(paragraph => paragraph is null || !Text(paragraph.Text, 1800)
                || paragraph.Text.Contains('\n') || paragraph.Text.Contains('\r')
                || paragraph.Basis is not ("reported" or "interpretation" or "explanation")
                || paragraph.EvidenceQuotes is not { Length: >= 1 and <= 3 }
                || paragraph.EvidenceQuotes.Any(quote => !Quote(quote, source)))
            || draft.Tea.Sum(paragraph => paragraph.Text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Length) > 350)
            throw Invalid();
        if (draft.Eli5 is not { Length: >= 2 and <= 3 }
            || draft.Eli5.Any(paragraph => paragraph is null || !Text(paragraph.Text, 1200)
                || paragraph.Text.Contains('\n') || paragraph.Text.Contains('\r')
                || paragraph.Basis is not ("reported" or "explanation")
                || paragraph.EvidenceQuotes is not { Length: >= 1 and <= 3 }
                || paragraph.EvidenceQuotes.Any(quote => !Quote(quote, source)))
            || draft.Eli5.Sum(paragraph => paragraph.Text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Length) > 180)
            throw Invalid();
        var beats = new[] { draft.Happened, draft.Why, draft.Shareholder, draft.WatchNext };
        foreach (var beat in beats)
        {
            if (beat is null || !Text(beat.Text, 900) || beat.Basis is not ("reported" or "inference" or "unknown")
                || beat.EvidenceQuotes is null || beat.EvidenceQuotes.Length > 3
                || (beat.Basis != "unknown" && beat.EvidenceQuotes.Length == 0)
                || (beat.Basis == "unknown" && beat.EvidenceQuotes.Length != 0)
                || beat.EvidenceQuotes.Any(quote => !Quote(quote, source)))
                throw Invalid();
        }
        if (draft.Happened.Basis != "reported" || draft.Why.Basis == "inference"
            || beats.Sum(beat => beat.Text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Length) > 280)
            throw Invalid();
        var symbols = new HashSet<string>(StringComparer.Ordinal);
        foreach (var impact in draft.Impacts)
        {
            if (impact is null || !stocks.Any(stock => stock.Symbol == impact.Symbol) || !symbols.Add(impact.Symbol)
                || impact.Direction is not ("potential-upside" or "potential-downside" or "unclear")
                || !Text(impact.Rationale, 600) || !Text(impact.Condition, 400)
                || !Quote(impact.EvidenceQuote, source)
                || impact.Horizon is not ("near-term" or "longer-term" or "unspecified")
                || impact.Confidence is not ("low" or "moderate"))
                throw Invalid();
        }
    }

    private static bool Text(string? text, int limit) => !string.IsNullOrWhiteSpace(text) && text.Length <= limit
        && !text.Contains("http", StringComparison.OrdinalIgnoreCase) && !text.Contains('<') && !text.Contains('>');
    private static bool Quote(string? quote, string source) => quote is { Length: >= 8 and <= 1200 }
        && source.Contains(quote, StringComparison.Ordinal);
    private static EditorialException Invalid() => new("EDITORIAL_INVALID_OUTPUT",
        "The writer returned an invalid evidence contract. No generated story or impact badges were published.");
}
