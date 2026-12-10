using System.Diagnostics;
using System.Text.Json;
using MarketTea.Application;
using MarketTea.Domain;
using MarketTea.Infrastructure;

namespace MarketTea.Tests;

public sealed class MarketAnalysisTests
{
    private static readonly SourceArticle Article = new("Isolated aerospace facility proposal in India",
        new Uri("https://example.com/isolated-market-analysis"), DateTimeOffset.UtcNow)
    { Excerpt = "An isolated Indian aerospace group proposes a manufacturing facility." };
    private static readonly MarketCandidate Candidate = new("TESTSYSTEM", "Example Systems Limited", "indirect", "competition",
        "potential-downside", "Unverified AI background: a hypothetical manufacturing peer.",
        "A new plant could compete with this peer if its products overlap.", "The proposed plant must be built and win overlapping customers.",
        "Different products or a small project could make the effect negligible.", Article.Excerpt!, "longer-term", "low");
    private static MarketAnalysisDraft Draft(MarketCandidate? candidate = null) => new("Conditional peer competition, not a confirmed commercial link.", [candidate ?? Candidate]);

    [Fact]
    public async Task Historical_v2_receipt_is_not_relabelled_or_regenerated()
    {
        var analyzer = new Analyzer(Draft());
        var cache = new Cache();
        using var service = new MarketAnalysis(new Archive(), analyzer, new Directory(), cache, TimeProvider.System);
        var entry = (await service.ReadAsync(Article.Url.AbsoluteUri, true, default)).Analysis!;
        var article = Article;
        var historicalKey = Convert.ToHexStringLower(System.Security.Cryptography.SHA256.HashData(System.Text.Encoding.UTF8.GetBytes(
            JsonSerializer.Serialize(new
            {
                article.Title,
                article.Excerpt,
                article.Url,
                article.PublishedAt,
                article.Publisher,
                article.FeedUrl,
                analyzer.Model,
                Revision = analyzer.Revision,
                PromptVersion = "market-transmission-v2"
            }))));
        await cache.SaveAsync(entry with { Key = historicalKey, PromptVersion = "market-transmission-v2" }, default);
        var reopened = await service.ReadAsync(Article.Url.AbsoluteUri, false, default);
        Assert.Equal("ready", reopened.Status);
        Assert.Equal("market-transmission-v2", reopened.Analysis!.PromptVersion);
        Assert.Equal(1, analyzer.Calls);
    }

    [Fact]
    public async Task Ready_stories_get_independent_analysis_while_other_Tea_is_pending_and_invalid_siblings_are_withheld()
    {
        var second = Article with { Url = new("https://example.com/isolated-second") };
        var archive = new MultiArchive([Article, second]);
        var analyzer = new BatchAnalyzer(items => items.Select((item, index) => new MarketAnalysisResult(item.Id,
            index == 0 ? Draft() : Draft(Candidate with { Symbol = "NOTLISTED" }), null)).ToArray());
        var cache = new Cache();
        using var service = new MarketAnalysis(archive, analyzer, new Directory(), cache, TimeProvider.System);
        var snapshot = new PreparedSnapshot(new([Article, second], DateTimeOffset.UtcNow, 0),
            new Dictionary<string, EditorialState>(), new(74, 2, null));
        Assert.True(await service.PrepareNextAsync(snapshot, second.Url.AbsoluteUri, default));
        Assert.Equal(second.Url, analyzer.Sent![0].Article.Url);
        Assert.Equal("ready", (await service.ReadAsync(second.Url.AbsoluteUri, false, default)).Status);
        Assert.Equal("failed", (await service.ReadAsync(Article.Url.AbsoluteUri, false, default)).Status);
        Assert.False(await service.PrepareNextAsync(snapshot, null, default));
    }

    [Fact]
    public async Task Source_changed_during_analysis_cannot_receive_an_old_stock_hypothesis()
    {
        var archive = new MultiArchive([Article]);
        var analyzer = new BatchAnalyzer(items =>
        {
            archive.Articles[Article.Url.AbsoluteUri] = Article with { Excerpt = "Corrected source content in India." };
            return [new(items[0].Id, Draft(), null)];
        });
        var cache = new Cache();
        using var service = new MarketAnalysis(archive, analyzer, new Directory(), cache, TimeProvider.System);
        await service.PrepareNextAsync(new(new([Article], DateTimeOffset.UtcNow, 0),
            new Dictionary<string, EditorialState>(), new(1, 0, null)), null, default);
        Assert.Null(cache.Entry);
    }

    [Fact]
    public async Task Market_batch_files_replay_after_restart_without_another_call_or_reference_equal_arrays()
    {
        var home = Path.Combine(Path.GetTempPath(), $"market-batch-{Guid.NewGuid():N}");
        System.IO.Directory.CreateDirectory(home);
        var command = new MarketCommand();
        var options = new CopilotEditorialOptions(Environment.ProcessPath!, home, "isolated-revision", MaxCallsPerRun: 1);
        var item = new MarketAnalysisItem(new string('a', 64), Article with { FeedUrls = [new("https://example.com/isolated-feed")] });
        try
        {
            DateTimeOffset? generatedAt;
            using (var client = new CopilotJsonClient(options, command))
            {
                var result = Assert.Single(await new CopilotMarketAnalyzer(client, TimeProvider.System).AnalyzeBatchAsync([item], default));
                Assert.NotNull(result.Draft);
                generatedAt = result.GeneratedAt;
            }
            using (var client = new CopilotJsonClient(options, command))
            {
                var result = Assert.Single(await new CopilotMarketAnalyzer(client, TimeProvider.System).AnalyzeBatchAsync([item], default));
                Assert.NotNull(result.Draft);
                Assert.Equal(generatedAt, result.GeneratedAt);
            }
            Assert.Equal(1, command.Calls);
        }
        finally { System.IO.Directory.Delete(home, true); }
    }

    [Fact]
    public async Task Short_wire_labels_keep_full_fingerprints_and_subset_replay_bound_to_the_original_batch()
    {
        var home = Path.Combine(Path.GetTempPath(), $"market-labels-{Guid.NewGuid():N}");
        System.IO.Directory.CreateDirectory(home);
        var command = new MarketCommand();
        var options = new CopilotEditorialOptions(Environment.ProcessPath!, home, "isolated-revision", MaxCallsPerRun: 1);
        var items = new[] { new MarketAnalysisItem(new string('a', 64), Article),
            new MarketAnalysisItem(new string('b', 64), Article with { Url = new("https://example.com/second") }) };
        try
        {
            using var client = new CopilotJsonClient(options, command);
            var analyzer = new CopilotMarketAnalyzer(client, TimeProvider.System);
            var results = await analyzer.AnalyzeBatchAsync(items, default);
            Assert.Equal(items.Select(item => item.Id), results.Select(result => result.Id));
            Assert.All(results, result => Assert.NotNull(result.Draft));
            var batchHome = Assert.Single(System.IO.Directory.GetDirectories(Path.Combine(home, "market-analysis-batches", "batches")));
            Assert.True(File.Exists(Path.Combine(batchHome, "input.json")));
            Assert.True(File.Exists(Path.Combine(batchHome, "output.json")));
            File.Delete(Path.Combine(home, "market-analysis-batches", "history", items[1].Id + ".json"));
            var replay = Assert.Single(await analyzer.AnalyzeBatchAsync([items[1]], default));
            Assert.Equal(items[1].Id, replay.Id);
            Assert.NotNull(replay.Draft);
            Assert.Equal(1, command.Calls);
        }
        finally { if (System.IO.Directory.Exists(home)) System.IO.Directory.Delete(home, true); }
    }

    [Fact]
    public async Task Reviewed_analysis_revision_reads_preserve_original_identity_without_regeneration()
    {
        var analyzer = new Analyzer(Draft()) { Revision = "copilot-cli-1.0.123-auto-balance-v1" };
        var cache = new Cache();
        using var service = new MarketAnalysis(new Archive(), analyzer, new Directory(), cache, TimeProvider.System);
        var original = (await service.ReadAsync(Article.Url.AbsoluteUri, true, default)).Analysis;
        analyzer.Revision = "copilot-cli-1.0.124-auto-balance-v1";
        Assert.Equal("pending", (await service.ReadAsync(Article.Url.AbsoluteUri, false, default)).Status);
        analyzer.CacheReadRevisions = ["copilot-cli-1.0.123-auto-balance-v1"];
        var compatible = await service.ReadAsync(Article.Url.AbsoluteUri, false, default);
        Assert.Equal(original, compatible.Analysis);
        Assert.Equal("ready", compatible.Status);
        Assert.Equal(1, analyzer.Calls);
        Assert.Equal(original, cache.Entry);
    }

    [Fact]
    public async Task Unmentioned_equity_can_be_analysed_but_reading_never_generates()
    {
        var analyzer = new Analyzer(Draft());
        var cache = new Cache();
        using var service = new MarketAnalysis(new Archive(), analyzer, new Directory(), cache, TimeProvider.System);
        Assert.Empty(ListedStocks.Match(Article));
        Assert.Equal("pending", (await service.ReadAsync(Article.Url.AbsoluteUri, false, default)).Status);
        Assert.Equal(0, analyzer.Calls);
        var generated = await service.ReadAsync(Article.Url.AbsoluteUri, true, default);
        Assert.Equal("ready", generated.Status);
        Assert.Equal("TESTSYSTEM", Assert.Single(generated.Analysis!.Stocks).Stock.Symbol);
        _ = await service.ReadAsync(Article.Url.AbsoluteUri, false, default);
        Assert.Equal(1, analyzer.Calls);
    }

    [Theory]
    [InlineData("identity")]
    [InlineData("private-subject-ticker")]
    [InlineData("direct-without-report")]
    [InlineData("unsupported-anchor")]
    [InlineData("overconfident-indirect")]
    [InlineData("duplicate")]
    public async Task Invalid_hypotheses_are_explicit_failures_without_substitution(string mutation)
    {
        var candidate = mutation switch
        {
            "identity" => Candidate with { CompanyName = "Other Systems Limited" },
            "private-subject-ticker" => Candidate with { Symbol = "PRIVATECO" },
            "direct-without-report" => Candidate with { Relationship = "direct" },
            "unsupported-anchor" => Candidate with { EvidenceQuote = "The group awarded a supplier order." },
            "overconfident-indirect" => Candidate with { Confidence = "moderate" },
            _ => Candidate
        };
        var draft = Draft(candidate);
        if (mutation == "duplicate") draft = draft with { Candidates = [candidate, candidate] };
        var cache = new Cache();
        using var service = new MarketAnalysis(new Archive(), new Analyzer(draft), new Directory(), cache, TimeProvider.System);
        await Assert.ThrowsAsync<EditorialException>(() => service.ReadAsync(Article.Url.AbsoluteUri, true, default));
        var state = await service.ReadAsync(Article.Url.AbsoluteUri, false, default);
        Assert.Equal("failed", state.Status);
        Assert.NotNull(state.Error);
        Assert.Null(state.Analysis);
        Assert.Null(cache.Entry);
    }

    [Fact]
    public async Task Legal_name_conjunctions_are_equivalent_without_accepting_a_missing_word_or_another_symbol()
    {
        var candidate = Candidate with { CompanyName = "Example and Systems Limited" };
        using var service = new MarketAnalysis(new Archive(), new Analyzer(Draft(candidate)),
            new Directory(name: "Example & Systems Limited"), new Cache(), TimeProvider.System);
        Assert.Equal("ready", (await service.ReadAsync(Article.Url.AbsoluteUri, true, default)).Status);
        using var missing = new MarketAnalysis(new Archive(), new Analyzer(Draft(Candidate)),
            new Directory(name: "Example & Systems Limited"), new Cache(), TimeProvider.System);
        Assert.Equal("MARKET_IDENTITY_UNVERIFIED",
            (await Assert.ThrowsAsync<EditorialException>(() => missing.ReadAsync(Article.Url.AbsoluteUri, true, default))).Code);
    }

    [Fact]
    public async Task Directory_failure_and_completed_empty_analysis_are_distinct()
    {
        using var failed = new MarketAnalysis(new Archive(), new Analyzer(Draft()), new Directory(true), new Cache(), TimeProvider.System);
        var error = await Assert.ThrowsAsync<EditorialException>(() => failed.ReadAsync(Article.Url.AbsoluteUri, true, default));
        Assert.Equal("MARKET_DIRECTORY_UNAVAILABLE", error.Code);
        using var empty = new MarketAnalysis(new Archive(), new Analyzer(new("No defensible candidate identified from limited inputs.", [])),
            new Directory(), new Cache(), TimeProvider.System);
        var result = await empty.ReadAsync(Article.Url.AbsoluteUri, true, default);
        Assert.Equal("ready", result.Status);
        Assert.Empty(result.Analysis!.Stocks);
    }

    [Fact]
    public async Task Analysis_cache_reopens_exclusively_and_rejects_corruption()
    {
        var path = Path.Combine(Path.GetTempPath(), $"market-analysis-{Guid.NewGuid():N}.json");
        try
        {
            using (var cache = new JsonMarketAnalysisCache(path))
            {
                using var service = new MarketAnalysis(new Archive(), new Analyzer(Draft()), new Directory(), cache, TimeProvider.System);
                var result = await service.ReadAsync(Article.Url.AbsoluteUri, true, default);
                using var contender = new JsonMarketAnalysisCache(path);
                Assert.Equal("MARKET_STORAGE_ERROR", (await Assert.ThrowsAsync<EditorialException>(
                    () => contender.FindAsync(result.Analysis!.Key, default))).Code);
            }
            using (var cache = new JsonMarketAnalysisCache(path))
            using (var service = new MarketAnalysis(new Archive(), new Analyzer(Draft()), new Directory(), cache, TimeProvider.System))
                Assert.Equal("ready", (await service.ReadAsync(Article.Url.AbsoluteUri, false, default)).Status);
            await File.WriteAllTextAsync(path, "{broken");
            using var broken = new JsonMarketAnalysisCache(path);
            Assert.Equal("MARKET_STORAGE_ERROR", (await Assert.ThrowsAsync<EditorialException>(() => broken.FindAsync("test", default))).Code);
        }
        finally { File.Delete(path); File.Delete(path + ".lock"); }
    }

    [Fact]
    public void Directory_parses_quoted_names_and_rejects_duplicate_symbols()
    {
        const string header = "SYMBOL,NAME OF COMPANY,SERIES,DATE OF LISTING,PAID UP VALUE,MARKET LOT,ISIN NUMBER,FACE VALUE\n";
        const string row = "TESTSYSTEM,\"Example Systems, Limited\",EQ,01-JAN-2020,10,1,ISOLATED,10\n";
        var snapshot = NseInstrumentDirectory.Parse(header + row, DateTimeOffset.UtcNow);
        Assert.Equal("Example Systems, Limited", snapshot.Stocks["TESTSYSTEM"].Name);
        Assert.Throws<ArgumentException>(() => NseInstrumentDirectory.Parse(header + row + row, DateTimeOffset.UtcNow));
    }

    private sealed class Analyzer(MarketAnalysisDraft draft) : IMarketAnalyzer, IEditorialCacheRevisions
    {
        public bool IsConfigured => true;
        public string Model => "isolated-test";
        public string Revision { get; set; } = "isolated-revision";
        public IReadOnlyList<string> CacheReadRevisions { get; set; } = [];
        public int Calls { get; private set; }
        public Task<MarketAnalysisDraft> AnalyzeAsync(SourceArticle article, CancellationToken token)
        { Calls++; return Task.FromResult(draft); }
    }
    private sealed class MultiArchive(SourceArticle[] articles) : IStoryArchive
    {
        public Dictionary<string, SourceArticle> Articles { get; } = articles.ToDictionary(item => item.Url.AbsoluteUri);
        public Task SaveAsync(NewsSnapshot snapshot, CancellationToken token) => Task.CompletedTask;
        public Task<ArchivedStory?> FindAsync(string url, CancellationToken token) => Task.FromResult<ArchivedStory?>(
            Articles.TryGetValue(url, out var item) ? new(item, DateTimeOffset.UtcNow, "Isolated", item.Url, "isolated-test") : null);
    }
    private sealed class BatchAnalyzer(Func<IReadOnlyList<MarketAnalysisItem>, IReadOnlyList<MarketAnalysisResult>> run)
        : IMarketAnalyzer, IMarketBatchAnalyzer
    {
        public bool IsConfigured => true;
        public string Model => "isolated-test";
        public string Revision => "isolated-revision";
        public IReadOnlyList<MarketAnalysisItem>? Sent { get; private set; }
        public Task<MarketAnalysisDraft> AnalyzeAsync(SourceArticle article, CancellationToken token) => throw new NotSupportedException();
        public Task<IReadOnlyList<MarketAnalysisResult>> AnalyzeBatchAsync(IReadOnlyList<MarketAnalysisItem> items, CancellationToken token)
        { Sent = items; return Task.FromResult(run(items)); }
    }
    private sealed class MarketCommand : ICopilotCommand
    {
        public int Calls { get; private set; }
        public Task<CopilotCommandResult> RunAsync(ProcessStartInfo start, CancellationToken token)
        {
            Calls++;
            var prompt = start.ArgumentList[^1];
            const string marker = "\nCONTEXT_JSON:\n";
            using var context = JsonDocument.Parse(prompt[(prompt.IndexOf(marker, StringComparison.Ordinal) + marker.Length)..]);
            Assert.Equal("story-1", context.RootElement.GetProperty("stories")[0].GetProperty("id").GetString());
            var content = JsonSerializer.Serialize(new
            {
                results = context.RootElement.GetProperty("stories").EnumerateArray()
                .Select(story => new
                {
                    id = story.GetProperty("id").GetString(),
                    draft = new { summary = "No defensible candidate identified from this isolated test input.", candidates = Array.Empty<object>() }
                }).Reverse().ToArray()
            });
            return Task.FromResult(new CopilotCommandResult(0,
                JsonSerializer.Serialize(new { type = "assistant.message", data = new { content, toolRequests = Array.Empty<object>(), phase = "final_answer" } })
                + "\n" + """{"type":"assistant.turn_end","data":{"turnId":"0"}}"""
                + "\n" + """{"type":"result","exitCode":0}""", ""));
        }
    }
    private sealed class Archive : IStoryArchive
    {
        public Task SaveAsync(NewsSnapshot snapshot, CancellationToken cancellationToken) => Task.CompletedTask;
        public Task<ArchivedStory?> FindAsync(string url, CancellationToken cancellationToken) =>
            Task.FromResult<ArchivedStory?>(new(Article, DateTimeOffset.UtcNow, "Isolated", Article.Url, "isolated-test"));
    }
    private sealed class Directory(bool fail = false, string name = "Example Systems Limited") : IInstrumentDirectory
    {
        public Task<InstrumentSnapshot> ReadAsync(CancellationToken token) => fail
            ? throw new EditorialException("MARKET_DIRECTORY_UNAVAILABLE", "Isolated directory failure.")
            : Task.FromResult(new InstrumentSnapshot(new Dictionary<string, ListedStock>
            { ["TESTSYSTEM"] = new("TESTSYSTEM", name, ["TESTSYSTEM", "Example Systems"]) },
                new(ListedStocks.ReferenceUrl, DateTimeOffset.UtcNow, new string('a', 64))));
    }
    private sealed class Cache : IMarketAnalysisCache
    {
        public MarketAnalysisEntry? Entry { get; private set; }
        public Task<MarketAnalysisEntry?> FindAsync(string key, CancellationToken token) => Task.FromResult(Entry?.Key == key ? Entry : null);
        public Task SaveAsync(MarketAnalysisEntry entry, CancellationToken token) { Entry = entry; return Task.CompletedTask; }
    }
}
