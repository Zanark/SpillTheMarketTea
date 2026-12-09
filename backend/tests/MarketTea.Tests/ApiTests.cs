using System.Net;
using System.Collections.Concurrent;
using System.Text.Json;
using MarketTea.Application;
using MarketTea.Domain;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace MarketTea.Tests;

public sealed class ApiTests
{
    [Fact]
    public async Task Returns_actual_contract_without_claiming_realtime()
    {
        await using var app = CreateApp(false);
        using var client = app.CreateClient();
        using var response = await client.GetAsync("/api/v1/stories");
        response.EnsureSuccessStatusCode();
        var payload = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal("indexed-news-not-guaranteed-realtime", payload.GetProperty("dataStatus").GetString());
        Assert.Equal("20261208T070000Z", payload.GetProperty("articles")[0].GetProperty("seendate").GetString());
        Assert.Equal("ready", payload.GetProperty("articles")[0].GetProperty("editorial").GetProperty("status").GetString());
        Assert.True(response.Headers.CacheControl!.NoStore);
    }

    [Fact]
    public async Task Failed_market_analysis_does_not_hide_completed_Tea_and_Eli5()
    {
        await using var app = CreateApp(false).WithWebHostBuilder(builder => builder.ConfigureServices(services =>
        {
            services.RemoveAll<IMarketAnalyzer>();
            services.AddSingleton<IMarketAnalyzer, StubMarketAnalyzer>();
            services.RemoveAll<IMarketAnalysisCache>();
            services.AddSingleton<IMarketAnalysisCache, BrokenMarketCache>();
        }));
        using var client = app.CreateClient();
        using var response = await client.GetAsync("/api/v1/stories");
        response.EnsureSuccessStatusCode();
        var article = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement.GetProperty("articles")[0];
        Assert.Equal("ready", article.GetProperty("editorial").GetProperty("status").GetString());
        Assert.Equal(2, article.GetProperty("editorial").GetProperty("editorial").GetProperty("draft").GetProperty("eli5").GetArrayLength());
        Assert.Equal("failed", article.GetProperty("marketAnalysis").GetProperty("status").GetString());
        Assert.Equal("MARKET_STORAGE_ERROR", article.GetProperty("marketAnalysis").GetProperty("error").GetProperty("code").GetString());
    }

    [Fact]
    public async Task Source_outage_is_a_503_problem_not_seeded_news()
    {
        await using var app = CreateApp(true);
        using var client = app.CreateClient();
        using var response = await client.GetAsync("/api/v1/stories");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        var payload = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal("SOURCE_RATE_LIMITED", payload.GetProperty("reasonCode").GetString());
        Assert.False(payload.TryGetProperty("articles", out _));
    }

    [Fact]
    public async Task Prices_remain_unavailable_without_entitlement()
    {
        await using var app = CreateApp(false);
        using var client = app.CreateClient();
        using var response = await client.GetAsync("/api/v1/markets/quotes");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Contains("MARKET_ENTITLEMENT_REQUIRED", await response.Content.ReadAsStringAsync());
    }

    [Theory]
    [InlineData("http://127.0.0.1:3100")]
    [InlineData("http://localhost:3100")]
    [InlineData("http://127.0.0.1:3101")]
    [InlineData("http://localhost:3101")]
    [InlineData("http://127.0.0.1:5100")]
    [InlineData("http://localhost:5100")]
    public async Task Documented_local_readers_can_access_the_api(string origin)
    {
        await using var app = CreateApp(false);
        using var client = app.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/v1/categories");
        request.Headers.Add("Origin", origin);
        using var response = await client.SendAsync(request);
        response.EnsureSuccessStatusCode();
        Assert.Equal(origin, Assert.Single(response.Headers.GetValues("Access-Control-Allow-Origin")));
    }

    [Theory]
    [InlineData("http://localhost:3102")]
    [InlineData("https://example.com")]
    public async Task Other_origins_do_not_receive_browser_access(string origin)
    {
        await using var app = CreateApp(false);
        using var client = app.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Get, "/api/v1/categories");
        request.Headers.Add("Origin", origin);
        using var response = await client.SendAsync(request);
        Assert.False(response.Headers.Contains("Access-Control-Allow-Origin"));
    }

    [Fact]
    public async Task Editorial_generation_rejects_simple_and_foreign_origin_requests()
    {
        await using var app = CreateApp(false);
        using var client = app.CreateClient();
        using var simple = await client.PostAsync("/api/v1/editorial?url=https%3A%2F%2Fexample.com%2Fa", null);
        Assert.Equal(HttpStatusCode.Forbidden, simple.StatusCode);
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/editorial?url=https%3A%2F%2Fexample.com%2Fa");
        request.Headers.Add("Origin", "https://example.org");
        request.Headers.Add("X-Market-Tea-Editorial", "1");
        using var foreign = await client.SendAsync(request);
        Assert.Equal(HttpStatusCode.Forbidden, foreign.StatusCode);
    }

    [Fact]
    public async Task Editorial_lookup_never_fetches_an_unknown_source()
    {
        await using var app = CreateApp(false);
        using var client = app.CreateClient();
        using var response = await client.GetAsync("/api/v1/editorial?url=https%3A%2F%2Fexample.com%2Funknown");
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
    }

    [Theory]
    [InlineData("http://127.0.0.1:5100")]
    [InlineData("http://localhost:5100")]
    public async Task Packaged_reader_passes_the_generation_origin_gate(string origin)
    {
        await using var app = CreateApp(false);
        using var client = app.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/editorial?url=https%3A%2F%2Fexample.com%2Funknown");
        request.Headers.Add("Origin", origin);
        request.Headers.Add("X-Market-Tea-Editorial", "1");
        using var response = await client.SendAsync(request);
        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Contains("Story not in the Indian-market archive", await response.Content.ReadAsStringAsync());
    }

    [Fact]
    public async Task Host_prepares_news_without_a_reader_request()
    {
        await using var app = CreateApp(false, seeded: false);
        _ = app.Server;
        var prepared = app.Services.GetRequiredService<PreparedNews>();
        using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        while ((await prepared.ReadAsync(deadline.Token)).Source.Articles.Count == 0)
            await Task.Delay(10, deadline.Token);
        Assert.Equal(1, ((StubWriter)app.Services.GetRequiredService<IEditorialWriter>()).Calls);
    }

    [Fact]
    public async Task Preparation_limit_stops_new_calls_but_preserves_completed_news()
    {
        await using var app = CreateApp(false, seeded: false, articleCount: 2, limit: 1);
        _ = app.Server;
        var prepared = app.Services.GetRequiredService<PreparedNews>();
        using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        while ((await prepared.ReadAsync(deadline.Token)).Source.Articles.Count == 0)
            await Task.Delay(10, deadline.Token);
        await Task.Delay(1200, deadline.Token);
        var snapshot = await prepared.ReadAsync(deadline.Token);
        Assert.Single(snapshot.Source.Articles);
        Assert.Equal(1, snapshot.Preparation.Pending);
        Assert.Equal("EDITORIAL_RUN_LIMIT", snapshot.Preparation.LastError!.Code);
        Assert.Equal(1, ((StubWriter)app.Services.GetRequiredService<IEditorialWriter>()).Calls);
    }

    [Theory]
    [InlineData(true)]
    [InlineData(false)]
    public async Task Host_uses_batches_and_preserves_analysis_by_default_unless_explicitly_disabled(bool enableAnalysis)
    {
        var writer = new StubBatchWriter();
        await using var app = CreateApp(false, seeded: false, articleCount: 2, limit: 1).WithWebHostBuilder(builder =>
        {
            if (!enableAnalysis) builder.UseSetting("Editorial:EnableMarketAnalysis", "false");
            builder.UseSetting("Editorial:Provider", "copilot-cli")
                .UseSetting("Editorial:BudgetPath", Path.Combine(Directory.GetCurrentDirectory(), ".local", "unused-stub-budget.json"))
                .ConfigureServices(services =>
                {
                    services.RemoveAll<IEditorialWriter>();
                    services.AddSingleton<IEditorialWriter>(writer);
                });
        });
        _ = app.Server;
        var prepared = app.Services.GetRequiredService<PreparedNews>();
        using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        while ((await prepared.ReadAsync(deadline.Token)).Source.Articles.Count < 2)
            await Task.Delay(10, deadline.Token);
        Assert.Equal(1, writer.BatchCalls);
        Assert.Equal(enableAnalysis, app.Services.GetServices<Microsoft.Extensions.Hosting.IHostedService>()
            .Any(service => service is MarketAnalysisWorker));
    }

    [Fact]
    public async Task Exhausted_batch_worker_pauses_without_repeated_jobs_or_per_story_failures()
    {
        var writer = new StubBatchWriter { Exhausted = true };
        await using var app = CreateApp(false, seeded: false, articleCount: 2).WithWebHostBuilder(builder =>
            builder.UseSetting("Editorial:Provider", "copilot-cli")
                .UseSetting("Editorial:EnableMarketAnalysis", "false")
                .UseSetting("Editorial:BudgetPath", Path.Combine(Directory.GetCurrentDirectory(), ".local", "unused-stub-budget.json"))
                .ConfigureServices(services =>
                {
                    services.RemoveAll<IEditorialWriter>();
                    services.AddSingleton<IEditorialWriter>(writer);
                    services.RemoveAll<TimeProvider>();
                    services.AddSingleton<TimeProvider, FastClock>();
                }));
        _ = app.Server;
        using var deadline = new CancellationTokenSource(TimeSpan.FromSeconds(5));
        while (writer.BatchCalls == 0) await Task.Delay(10, deadline.Token);
        await Task.Delay(150, deadline.Token);
        Assert.Equal(1, writer.BatchCalls);
        var snapshot = await app.Services.GetRequiredService<PreparedNews>().ReadAsync(deadline.Token);
        Assert.Equal(2, snapshot.Preparation.Pending);
        Assert.Equal(0, snapshot.Preparation.Failed);
        Assert.Equal("EDITORIAL_RUN_LIMIT", snapshot.Preparation.LastError!.Code);
    }

    [Fact]
    public async Task Direct_generation_cannot_bypass_the_Copilot_preparation_limit()
    {
        await using var app = CreateApp(false).WithWebHostBuilder(builder =>
            builder.UseSetting("Editorial:Provider", "copilot-cli")
                .UseSetting("Editorial:BudgetPath", Path.Combine(Directory.GetCurrentDirectory(), ".local", "unused-stub-budget.json")));
        using var client = app.CreateClient();
        using var request = new HttpRequestMessage(HttpMethod.Post, "/api/v1/editorial?url=https%3A%2F%2Fexample.com%2Fa");
        request.Headers.Add("Origin", "http://127.0.0.1:3101");
        request.Headers.Add("X-Market-Tea-Editorial", "1");
        using var response = await client.SendAsync(request);
        Assert.Equal(HttpStatusCode.MethodNotAllowed, response.StatusCode);
        Assert.Equal(0, ((StubWriter)app.Services.GetRequiredService<IEditorialWriter>()).Calls);
    }

    private static WebApplicationFactory<Program> CreateApp(bool fail, bool seeded = true, int articleCount = 1, int limit = 12) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(builder => builder.ConfigureServices(services =>
        {
            services.RemoveAll<INewsSource>();
            services.AddSingleton<INewsSource>(new StubSource(fail, articleCount));
            services.RemoveAll<IStoryArchive>();
            services.AddSingleton<IStoryArchive, MemoryArchive>();
            services.RemoveAll<TimeProvider>();
            services.AddSingleton<TimeProvider>(new FixedClock());
            services.RemoveAll<IEditorialWriter>();
            services.AddSingleton<IEditorialWriter, StubWriter>();
            services.RemoveAll<IMarketAnalyzer>();
            services.AddSingleton<IMarketAnalyzer, MarketTea.Infrastructure.UnconfiguredMarketAnalyzer>();
            services.RemoveAll<IEditorialCache>();
            services.AddSingleton<IEditorialCache>(new MemoryEditorialCache(seeded));
            services.RemoveAll<NewsPreparationOptions>();
            services.AddSingleton(new NewsPreparationOptions(limit));
        }));

    [Fact]
    public async Task Archived_lookup_preserves_receipt_and_does_not_fetch_unknown_links()
    {
        await using var app = CreateApp(false);
        using var client = app.CreateClient();
        using var current = await client.GetAsync("/api/v1/stories");
        current.EnsureSuccessStatusCode();
        using var response = await client.GetAsync("/api/v1/stories/lookup?url=https%3A%2F%2Fexample.com%2Fa");
        response.EnsureSuccessStatusCode();
        var payload = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        Assert.True(payload.GetProperty("archived").GetBoolean());
        Assert.Equal("2026-12-08T08:00:00+00:00", payload.GetProperty("receivedAt").GetString());
        using var missing = await client.GetAsync("/api/v1/stories/lookup?url=https%3A%2F%2Fexample.com%2Fmissing");
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
    }

    private sealed class MemoryArchive : IStoryArchive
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

    private sealed class StubSource(bool fail, int count) : INewsSource
    {
        public static readonly SourceArticle Article = new("Isolated Indian company earnings headline",
            new Uri("https://example.com/a"), new DateTimeOffset(2026, 12, 8, 7, 0, 0, TimeSpan.Zero))
        {
            Publisher = "Mint",
            FeedUrl = new("https://www.livemint.com/rss/companies"),
            Excerpt = "The isolated Indian company reported its quarterly result."
        };
        public Task<NewsSnapshot> FetchAsync(CancellationToken cancellationToken)
        {
            if (fail) throw new SourceUnavailableException("SOURCE_RATE_LIMITED", "Isolated test rate limit");
            return Task.FromResult(new NewsSnapshot(
                Enumerable.Range(0, count).Select(index => Article with
                {
                    Url = index == 0 ? Article.Url : new Uri($"https://example.com/isolated-{index}")
                }).ToArray(),
                new DateTimeOffset(2026, 12, 8, 8, 0, 0, TimeSpan.Zero), 0));
        }
    }

    private sealed class FixedClock : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => new(2026, 12, 8, 8, 0, 0, TimeSpan.Zero);
    }
    private sealed class FastClock : TimeProvider
    {
        public override DateTimeOffset GetUtcNow() => new FixedClock().GetUtcNow();
        public override ITimer CreateTimer(TimerCallback callback, object? state, TimeSpan dueTime, TimeSpan period) =>
            TimeProvider.System.CreateTimer(callback, state, TimeSpan.FromMilliseconds(10),
                period == Timeout.InfiniteTimeSpan ? period : TimeSpan.FromMilliseconds(10));
    }
    private sealed class StubMarketAnalyzer : IMarketAnalyzer
    {
        public bool IsConfigured => true;
        public string Model => "isolated-analysis";
        public string Revision => "isolated-revision";
        public Task<MarketAnalysisDraft> AnalyzeAsync(SourceArticle article, CancellationToken token) => throw new InvalidOperationException("No generation expected.");
    }
    private sealed class BrokenMarketCache : IMarketAnalysisCache
    {
        public Task<MarketAnalysisEntry?> FindAsync(string key, CancellationToken token) =>
            throw new EditorialException("MARKET_STORAGE_ERROR", "Isolated cache failure.");
        public Task SaveAsync(MarketAnalysisEntry entry, CancellationToken token) => throw new NotSupportedException();
    }
    private sealed class StubWriter : IEditorialWriter
    {
        public bool IsConfigured => true;
        public string Model => "isolated-api-model";
        public string Revision => "isolated-api-revision";
        public string ProviderIdentity => "isolated-api-provider";
        public int Calls { get; private set; }
        public static NarrativeDraft Draft() => new(
            new(StubSource.Article.Excerpt!, "reported", [StubSource.Article.Excerpt!]),
            new("A cause is not supplied.", "unknown", []),
            new("Holder relevance is not supplied.", "unknown", []),
            new("Further details are not supplied.", "unknown", []), [],
            [new("An isolated test update has entered the chat.", "interpretation", [StubSource.Article.Excerpt!]),
                new("This test-only example is not application news.", "explanation", [StubSource.Article.Excerpt!]),
                new("The isolated test takeaway is the reported event.", "reported", [StubSource.Article.Excerpt!])],
            [new("An isolated company shared its results.", "reported", [StubSource.Article.Excerpt!]),
                new("Think of a shop showing how it did. This is only an isolated test example.", "explanation", [StubSource.Article.Excerpt!])]);
        public Task<NarrativeDraft> WriteAsync(SourceArticle article, IReadOnlyList<ListedStock> stocks, CancellationToken token)
        {
            Calls++;
            return Task.FromResult(Draft());
        }
    }
    private sealed class StubBatchWriter : IEditorialWriter, IEditorialBatchWriter
    {
        public bool IsConfigured => true;
        public string Model => "isolated-api-model";
        public string Revision => "isolated-api-revision";
        public string ProviderIdentity => "isolated-api-provider";
        public int BatchCalls { get; private set; }
        public bool Exhausted { get; init; }
        public Task<NarrativeDraft> WriteAsync(SourceArticle article, IReadOnlyList<ListedStock> stocks, CancellationToken token) =>
            throw new InvalidOperationException("The batch worker must not use the single-story path.");
        public Task<IReadOnlyList<EditorialBatchResult>> WriteBatchAsync(IReadOnlyList<EditorialBatchItem> items, CancellationToken token)
        {
            BatchCalls++;
            if (Exhausted) throw new EditorialException("EDITORIAL_RUN_LIMIT", "Isolated exhausted budget.");
            return Task.FromResult<IReadOnlyList<EditorialBatchResult>>(items.Select(item =>
                new EditorialBatchResult(item.Id, StubWriter.Draft(), null)).ToArray());
        }
    }
    private sealed class MemoryEditorialCache : IEditorialCache
    {
        private readonly ConcurrentDictionary<string, EditorialEntry> entries = new();
        public MemoryEditorialCache(bool seeded)
        {
            if (!seeded) return;
            var key = StoryEditorial.Fingerprint(StubSource.Article, "isolated-api-provider", "isolated-api-model", "isolated-api-revision");
            entries[key] = new(key, "isolated-api-model", "isolated-api-revision", StoryEditorial.PromptVersion,
                new FixedClock().GetUtcNow(), StubWriter.Draft());
        }
        public Task<EditorialEntry?> FindAsync(string key, CancellationToken token) => Task.FromResult(entries.GetValueOrDefault(key));
        public Task SaveAsync(EditorialEntry entry, CancellationToken token) { entries[entry.Key] = entry; return Task.CompletedTask; }
    }
}
