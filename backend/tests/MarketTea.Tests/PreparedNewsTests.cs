using System.Collections.Concurrent;
using MarketTea.Application;
using MarketTea.Domain;

namespace MarketTea.Tests;

public sealed class PreparedNewsTests
{
    // Invented reports and generated text stay inside this isolated test suite.
    private static readonly SourceArticle Article = new("Isolated Indian company results",
        new Uri("https://www.livemint.com/test-only-prepared"), DateTimeOffset.UtcNow)
    {
        Publisher = "Mint",
        FeedUrl = new("https://www.livemint.com/rss/companies"),
        Excerpt = "The isolated Indian company reported growth."
    };

    [Fact]
    public async Task Batch_publishes_valid_siblings_independently_and_reuses_the_normal_cache()
    {
        var second = Article with { Url = new("https://www.livemint.com/test-only-batch-second") };
        using var fixture = new Fixture(Article, second);
        fixture.Writer.Run = (article, _) => Task.FromResult(article.Url == Article.Url
            ? Draft(article) with { Eli5 = null } : Draft(article));
        await fixture.Prepared.RefreshAsync(fixture.Snapshot(), default);
        Assert.True(await fixture.Prepared.PrepareBatchAsync(default));
        var snapshot = await fixture.Prepared.ReadAsync(default);
        Assert.Equal(second.Url, Assert.Single(snapshot.Source.Articles).Url);
        Assert.Equal(1, snapshot.Preparation.Failed);
        Assert.Equal("EDITORIAL_INVALID_OUTPUT", snapshot.Preparation.LastError!.Code);
        var cached = await fixture.Editorial.ReadAsync(second.Url.AbsoluteUri, false, default);
        Assert.NotNull(cached!.Editorial);
        Assert.Equal(1, fixture.Writer.BatchCalls);
        var restarted = new PreparedNews(fixture.Editorial, fixture.Clock);
        await restarted.RefreshAsync(fixture.Snapshot(), default);
        Assert.Equal(second.Url, Assert.Single((await restarted.ReadAsync(default)).Source.Articles).Url);
    }

    [Fact]
    public async Task Source_changed_during_batch_is_not_cached_or_published_but_its_sibling_is()
    {
        var second = Article with { Url = new("https://www.livemint.com/test-only-batch-second") };
        using var fixture = new Fixture(Article, second);
        fixture.Writer.Run = async (article, _) =>
        {
            if (article.Url == Article.Url)
                await fixture.Archive.SaveAsync(fixture.Snapshot() with
                {
                    Articles = [Article with { Excerpt = "The isolated Indian company corrected this report." }, second]
                }, default);
            return Draft(article);
        };
        await fixture.Prepared.RefreshAsync(fixture.Snapshot(), default);
        await fixture.Prepared.PrepareBatchAsync(default);
        var snapshot = await fixture.Prepared.ReadAsync(default);
        Assert.Equal(second.Url, Assert.Single(snapshot.Source.Articles).Url);
        Assert.Equal("EDITORIAL_SOURCE_CHANGED", snapshot.Preparation.LastError!.Code);
        Assert.Null((await fixture.Editorial.ReadAsync(Article.Url.AbsoluteUri, false, default))!.Editorial);
    }

    [Fact]
    public async Task Reads_never_generate_and_only_completed_validated_stories_are_published()
    {
        using var fixture = new Fixture(Article);
        await fixture.Prepared.RefreshAsync(fixture.Snapshot(), default);
        var empty = await fixture.Prepared.ReadAsync(default);
        Assert.Empty(empty.Source.Articles);
        Assert.Equal(1, empty.Preparation.Pending);
        Assert.Equal(0, fixture.Writer.Calls);
        Assert.True(await fixture.Prepared.PrepareNextAsync(default));
        var ready = await fixture.Prepared.ReadAsync(default);
        Assert.Single(ready.Source.Articles);
        Assert.NotNull(ready.Editorials[Article.Url.AbsoluteUri].Editorial);
        Assert.False(await fixture.Prepared.PrepareNextAsync(default));
        var restarted = new PreparedNews(fixture.Editorial, fixture.Clock);
        await restarted.RefreshAsync(fixture.Snapshot(), default);
        Assert.Single((await restarted.ReadAsync(default)).Source.Articles);
        Assert.Equal(1, fixture.Writer.Calls);
    }

    [Fact]
    public async Task Invalid_output_is_withheld_without_blocking_the_next_article_or_repeating_bad_work()
    {
        var second = Article with { Url = new("https://www.livemint.com/test-only-second") };
        using var fixture = new Fixture(Article, second);
        fixture.Writer.Run = (article, _) => Task.FromResult(article.Url == Article.Url
            ? Draft(article) with { Happened = new("Unsupported test prose.", "reported", ["A quote absent from the source."]) }
            : Draft(article));
        await fixture.Prepared.RefreshAsync(fixture.Snapshot(), default);
        await Assert.ThrowsAsync<EditorialException>(() => fixture.Prepared.PrepareNextAsync(default));
        Assert.True(await fixture.Prepared.PrepareNextAsync(default));
        var result = await fixture.Prepared.ReadAsync(default);
        Assert.Equal(second.Url, Assert.Single(result.Source.Articles).Url);
        Assert.Equal(1, result.Preparation.Failed);
        Assert.Equal("EDITORIAL_INVALID_OUTPUT", result.Preparation.LastError!.Code);
        fixture.Clock.Now += TimeSpan.FromMinutes(3);
        await fixture.Prepared.RefreshAsync(fixture.Snapshot(), default);
        Assert.False(await fixture.Prepared.PrepareNextAsync(default));
        Assert.Equal(2, fixture.Writer.Calls);
    }

    [Fact]
    public async Task Transient_failures_back_off_without_permanently_disabling_unchanged_input()
    {
        using var fixture = new Fixture(Article);
        fixture.Writer.Run = (_, _) => throw new EditorialException("EDITORIAL_PROVIDER_UNAVAILABLE", "Isolated outage.");
        await fixture.Prepared.RefreshAsync(fixture.Snapshot(), default);
        for (var attempt = 1; attempt <= 3; attempt++)
        {
            await Assert.ThrowsAsync<EditorialException>(() => fixture.Prepared.PrepareNextAsync(default));
            Assert.False(await fixture.Prepared.PrepareNextAsync(default));
            fixture.Clock.Now += TimeSpan.FromMinutes(attempt * 2);
            await fixture.Prepared.RefreshAsync(fixture.Snapshot(), default);
        }
        await Assert.ThrowsAsync<EditorialException>(() => fixture.Prepared.PrepareNextAsync(default));
        Assert.False(await fixture.Prepared.PrepareNextAsync(default));
        Assert.Equal(4, fixture.Writer.Calls);
        Assert.Empty((await fixture.Prepared.ReadAsync(default)).Source.Articles);
    }

    [Fact]
    public async Task Changed_source_during_inference_cannot_receive_an_old_narrative()
    {
        using var fixture = new Fixture(Article);
        var started = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var release = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        fixture.Writer.Run = async (article, token) =>
        {
            started.TrySetResult();
            await release.Task.WaitAsync(token);
            return Draft(article);
        };
        await fixture.Prepared.RefreshAsync(fixture.Snapshot(), default);
        var generation = fixture.Prepared.PrepareNextAsync(default);
        await started.Task;
        var updated = Article with { Excerpt = "The isolated Indian company corrected its earlier report." };
        var next = fixture.Snapshot() with { Articles = [updated] };
        await fixture.Archive.SaveAsync(next, default);
        await fixture.Prepared.RefreshAsync(next, default);
        release.SetResult();
        await generation;
        Assert.Empty((await fixture.Prepared.ReadAsync(default)).Source.Articles);
        Assert.True(await fixture.Prepared.PrepareNextAsync(default));
        Assert.Equal(updated.Excerpt, (await fixture.Prepared.ReadAsync(default))
            .Editorials[Article.Url.AbsoluteUri].Editorial!.Draft.Happened.Text);
    }

    [Fact]
    public async Task Cancellation_leaves_work_unpublished_and_source_outages_never_relabel_an_old_edition()
    {
        using var fixture = new Fixture(Article);
        var started = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        fixture.Writer.Run = async (_, token) =>
        {
            started.SetResult();
            await Task.Delay(Timeout.InfiniteTimeSpan, token);
            throw new InvalidOperationException("Cancellation should end the isolated writer.");
        };
        await fixture.Prepared.RefreshAsync(fixture.Snapshot(), default);
        using var stop = new CancellationTokenSource();
        var generation = fixture.Prepared.PrepareNextAsync(stop.Token);
        await started.Task;
        stop.Cancel();
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => generation);
        Assert.Empty((await fixture.Prepared.ReadAsync(default)).Source.Articles);
        fixture.Writer.Run = (article, _) => Task.FromResult(Draft(article));
        await fixture.Prepared.PrepareNextAsync(default);
        fixture.Prepared.SourceFailed(new("ISOLATED_SOURCE_OUTAGE", "Isolated source failure."));
        Assert.Equal("ISOLATED_SOURCE_OUTAGE",
            (await Assert.ThrowsAsync<SourceUnavailableException>(() => fixture.Prepared.ReadAsync(default))).ReasonCode);
        await fixture.Prepared.RefreshAsync(fixture.Snapshot(), default);
        fixture.Clock.Now += TimeSpan.FromMinutes(6);
        Assert.Equal("PREPARED_NEWS_STALE",
            (await Assert.ThrowsAsync<SourceUnavailableException>(() => fixture.Prepared.ReadAsync(default))).ReasonCode);
    }

    private static NarrativeDraft Draft(SourceArticle article) => new(
        new(article.Excerpt!, "reported", [article.Excerpt!]),
        new("The cause is not established by this isolated report.", "unknown", []),
        new("A shareholder effect is not established.", "unknown", []),
        new("Further evidence is not supplied.", "unknown", []), [],
        [new("The isolated test update has arrived.", "reported", [article.Excerpt!]),
            new("This is an isolated example, not application news.", "explanation", [article.Excerpt!]),
            new("The test-only takeaway is the reported growth.", "reported", [article.Excerpt!])],
        [new("The isolated company reported growth.", "reported", [article.Excerpt!]),
            new("Think of a shop showing its results. This imaginary comparison explains the isolated example.", "explanation", [article.Excerpt!])]);

    private sealed class Fixture : IDisposable
    {
        public Clock Clock { get; } = new();
        public Writer Writer { get; } = new();
        public Archive Archive { get; } = new();
        public StoryEditorial Editorial { get; }
        public PreparedNews Prepared { get; }
        private readonly SourceArticle[] articles;
        public Fixture(params SourceArticle[] articles)
        {
            this.articles = articles;
            Archive.SaveAsync(Snapshot(), default).GetAwaiter().GetResult();
            Editorial = new(Archive, Writer, new Cache(), Clock);
            Prepared = new(Editorial, Clock);
        }
        public NewsSnapshot Snapshot() => new(articles, Clock.Now, 0);
        public void Dispose() => Editorial.Dispose();
    }

    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UtcNow;
        public override DateTimeOffset GetUtcNow() => Now;
    }
    private sealed class Writer : IEditorialWriter, IEditorialBatchWriter
    {
        public bool IsConfigured => true;
        public string Model => "isolated-model";
        public string Revision => "isolated-revision";
        public string ProviderIdentity => "isolated-provider";
        public int Calls { get; private set; }
        public int BatchCalls { get; private set; }
        public async Task<IReadOnlyList<EditorialBatchResult>> WriteBatchAsync(IReadOnlyList<EditorialBatchItem> items, CancellationToken token)
        {
            BatchCalls++;
            var results = new List<EditorialBatchResult>();
            foreach (var item in items) results.Add(new(item.Id, await Run(item.Article, token), null));
            return results;
        }
        public Func<SourceArticle, CancellationToken, Task<NarrativeDraft>> Run { get; set; } =
            (article, _) => Task.FromResult(Draft(article));
        public Task<NarrativeDraft> WriteAsync(SourceArticle article, IReadOnlyList<ListedStock> stocks, CancellationToken token)
        {
            Calls++;
            return Run(article, token);
        }
    }
    private sealed class Archive : IStoryArchive
    {
        private readonly ConcurrentDictionary<string, ArchivedStory> entries = new();
        public Task SaveAsync(NewsSnapshot snapshot, CancellationToken cancellationToken)
        {
            foreach (var article in snapshot.Articles)
                entries[article.Url.AbsoluteUri] = new(article, snapshot.ReceivedAt, snapshot.Source, snapshot.SourceUrl, snapshot.DataStatus);
            return Task.CompletedTask;
        }
        public Task<ArchivedStory?> FindAsync(string url, CancellationToken cancellationToken) =>
            Task.FromResult(entries.GetValueOrDefault(url));
    }
    private sealed class Cache : IEditorialCache
    {
        private readonly ConcurrentDictionary<string, EditorialEntry> entries = new();
        public Task<EditorialEntry?> FindAsync(string key, CancellationToken token) => Task.FromResult(entries.GetValueOrDefault(key));
        public Task SaveAsync(EditorialEntry entry, CancellationToken token) { entries[entry.Key] = entry; return Task.CompletedTask; }
    }
}
