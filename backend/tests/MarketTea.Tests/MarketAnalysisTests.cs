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
    private sealed class Archive : IStoryArchive
    {
        public Task SaveAsync(NewsSnapshot snapshot, CancellationToken cancellationToken) => Task.CompletedTask;
        public Task<ArchivedStory?> FindAsync(string url, CancellationToken cancellationToken) =>
            Task.FromResult<ArchivedStory?>(new(Article, DateTimeOffset.UtcNow, "Isolated", Article.Url, "isolated-test"));
    }
    private sealed class Directory(bool fail = false) : IInstrumentDirectory
    {
        public Task<InstrumentSnapshot> ReadAsync(CancellationToken token) => fail
            ? throw new EditorialException("MARKET_DIRECTORY_UNAVAILABLE", "Isolated directory failure.")
            : Task.FromResult(new InstrumentSnapshot(new Dictionary<string, ListedStock>
            { ["TESTSYSTEM"] = new("TESTSYSTEM", "Example Systems Limited", ["TESTSYSTEM", "Example Systems"]) },
                new(ListedStocks.ReferenceUrl, DateTimeOffset.UtcNow, new string('a', 64))));
    }
    private sealed class Cache : IMarketAnalysisCache
    {
        public MarketAnalysisEntry? Entry { get; private set; }
        public Task<MarketAnalysisEntry?> FindAsync(string key, CancellationToken token) => Task.FromResult(Entry?.Key == key ? Entry : null);
        public Task SaveAsync(MarketAnalysisEntry entry, CancellationToken token) { Entry = entry; return Task.CompletedTask; }
    }
}
