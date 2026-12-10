using MarketTea.Domain;

namespace MarketTea.Application;

public sealed record PreparationIssue(string Code, string Message);
public sealed record NewsPreparation(int Pending, int Failed, PreparationIssue? LastError);
public sealed record PreparedSnapshot(NewsSnapshot Source, IReadOnlyDictionary<string, EditorialState> Editorials,
    NewsPreparation Preparation);

public sealed class PreparedNews(StoryEditorial editorial, TimeProvider clock)
{
    public bool SupportsBatches => editorial.SupportsBatches;

    public async Task<bool> PrepareBatchAsync(CancellationToken token)
    {
        SourceArticle[] articles;
        lock (gate)
        {
            if (sourceFailure is not null || storageFailure is not null || !editorial.IsConfigured) return false;
            articles = current?.Articles.Where(item => !completed.ContainsKey(item.Url.AbsoluteUri)
                && (!attempts.TryGetValue(item.Url.AbsoluteUri, out var attempt)
                    || ((attempt.Count < 3 || Transient(attempt.Error))
                        && clock.GetUtcNow() >= attempt.TriedAt.AddMinutes(Math.Min(30, 2 * attempt.Count))))).ToArray() ?? [];
        }
        if (articles.Length == 0) return false;
        var results = await editorial.PrepareBatchAsync(articles, token);
        lock (gate)
        {
            foreach (var result in results)
            {
                var url = result.Article.Url.AbsoluteUri;
                var key = editorial.KeyFor(result.Article);
                if (current?.Articles.Any(item => item.Url == result.Article.Url && editorial.KeyFor(item) == key) != true) continue;
                if (result.State?.Editorial is { } entry && editorial.Matches(result.Article, entry))
                {
                    completed[url] = result.State;
                    attempts.Remove(url);
                }
                else if (result.Error is not null)
                {
                    var count = attempts.TryGetValue(url, out var previous) ? previous.Count + 1 : 1;
                    attempts[url] = new(key, count, clock.GetUtcNow(), result.Error);
                }
            }
        }
        return results.Count != 0;
    }
    private sealed record Attempt(string Key, int Count, DateTimeOffset TriedAt, EditorialException Error);
    private readonly object gate = new();
    private readonly TaskCompletionSource initialized = new(TaskCreationOptions.RunContinuationsAsynchronously);
    private NewsSnapshot? current;
    private Dictionary<string, EditorialState> completed = new(StringComparer.Ordinal);
    private Dictionary<string, Attempt> attempts = new(StringComparer.Ordinal);
    private SourceUnavailableException? sourceFailure;
    private EditorialException? storageFailure;
    private PreparationIssue? pause;

    public async Task RefreshAsync(NewsSnapshot snapshot, CancellationToken token)
    {
        var ready = new Dictionary<string, EditorialState>(StringComparer.Ordinal);
        try
        {
            foreach (var article in snapshot.Articles)
            {
                var state = await editorial.ReadAsync(article.Url.AbsoluteUri, false, token);
                if (state?.Editorial is { } entry && editorial.Matches(article, entry)) ready.Add(article.Url.AbsoluteUri, state);
            }
        }
        catch (EditorialException error)
        {
            lock (gate) storageFailure = error;
            initialized.TrySetResult();
            throw;
        }
        lock (gate)
        {
            current = snapshot;
            completed = ready;
            attempts = snapshot.Articles.Where(article => attempts.TryGetValue(article.Url.AbsoluteUri, out var attempt)
                    && attempt.Key == editorial.KeyFor(article) && !ready.ContainsKey(article.Url.AbsoluteUri))
                .ToDictionary(article => article.Url.AbsoluteUri, article => attempts[article.Url.AbsoluteUri], StringComparer.Ordinal);
            sourceFailure = null;
            storageFailure = null;
        }
        initialized.TrySetResult();
    }

    public void SourceFailed(SourceUnavailableException error)
    {
        lock (gate) sourceFailure = error;
        initialized.TrySetResult();
    }

    public void Pause(PreparationIssue reason)
    {
        lock (gate) pause = reason;
    }

    public async Task<PreparedSnapshot> ReadAsync(CancellationToken token)
    {
        await initialized.Task.WaitAsync(token);
        lock (gate)
        {
            if (sourceFailure is not null) throw sourceFailure;
            if (storageFailure is not null) throw storageFailure;
            if (current is null || clock.GetUtcNow() - current.ReceivedAt > TimeSpan.FromMinutes(5))
                throw new SourceUnavailableException("PREPARED_NEWS_STALE",
                    "The preparation service has no recent publisher response. No old edition was relabelled current.");
            if (!editorial.IsConfigured)
                throw new EditorialException("EDITORIAL_NOT_CONFIGURED",
                    "The reader requires a configured story writer. No unfinished stories were published.");
            var articles = current.Articles.Where(article => completed.ContainsKey(article.Url.AbsoluteUri)).ToArray();
            var latest = attempts.Values.MaxBy(attempt => attempt.TriedAt);
            var issue = latest is null ? null : new PreparationIssue(latest.Error.Code, latest.Error.Message);
            if (pause is not null)
                issue = pause with { Message = pause.Message + (issue is null ? "" : $" Latest failure: {issue.Code}: {issue.Message}") };
            return new(current with { Articles = articles }, new Dictionary<string, EditorialState>(completed),
                new(current.Articles.Count - articles.Length - attempts.Count, attempts.Count,
                    issue));
        }
    }

    public async Task<bool> PrepareNextAsync(CancellationToken token)
    {
        SourceArticle? article;
        lock (gate)
        {
            if (sourceFailure is not null || storageFailure is not null || !editorial.IsConfigured) return false;
            article = current?.Articles.FirstOrDefault(item => !completed.ContainsKey(item.Url.AbsoluteUri)
                && (!attempts.TryGetValue(item.Url.AbsoluteUri, out var attempt)
                    || (Transient(attempt.Error)
                        && clock.GetUtcNow() >= attempt.TriedAt.AddMinutes(Math.Min(30, 2 * attempt.Count)))));
        }
        if (article is null) return false;
        var key = editorial.KeyFor(article);
        try
        {
            var state = await editorial.ReadAsync(article.Url.AbsoluteUri, true, token);
            if (state?.Editorial is not { } entry || !editorial.Matches(article, entry))
                throw new EditorialException("EDITORIAL_SOURCE_CHANGED",
                    "The source changed before its Tea was completed. No mismatched story was published.");
            lock (gate)
            {
                if (current!.Articles.Any(item => item.Url == article.Url && editorial.KeyFor(item) == key))
                {
                    completed[article.Url.AbsoluteUri] = state;
                    attempts.Remove(article.Url.AbsoluteUri);
                }
            }
            return true;
        }
        catch (EditorialException error)
        {
            lock (gate)
            {
                if (current!.Articles.Any(item => item.Url == article.Url && editorial.KeyFor(item) == key))
                {
                    var count = attempts.TryGetValue(article.Url.AbsoluteUri, out var previous) ? previous.Count + 1 : 1;
                    attempts[article.Url.AbsoluteUri] = new(key, count, clock.GetUtcNow(), error);
                }
            }
            throw;
        }
    }

    private static bool Transient(EditorialException error) =>
        error.Code is "EDITORIAL_PROVIDER_UNAVAILABLE" or "EDITORIAL_TIMEOUT" or "EDITORIAL_BUSY"
            or "EDITORIAL_RATE_LIMITED" or "EDITORIAL_AUTH_REQUIRED" or "EDITORIAL_COPILOT_FAILED";
}
