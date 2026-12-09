using System.Net;
using System.Text;
using System.Text.Json;
using MarketTea.Application;
using MarketTea.Domain;
using MarketTea.Infrastructure;

namespace MarketTea.Tests;

public sealed class EditorialTests
{
    // Invented reporting belongs only in isolated tests, never the reader archive.
    private static readonly SourceArticle Article = new("TCS quarterly results in India",
        new Uri("https://www.livemint.com/test-only-results"), DateTimeOffset.UtcNow)
    {
        Publisher = "Mint",
        FeedUrl = new("https://www.livemint.com/rss/companies"),
        Excerpt = "TCS reported quarterly revenue growth. The report did not explain the underlying cause."
    };
    private static NarrativeDraft Draft() => new(
        new("TCS has reported quarterly revenue growth.", "reported", ["TCS reported quarterly revenue growth."]),
        new("The missing bit? This report does not explain what drove it.", "unknown", []),
        new("For shareholders, growth alone does not establish a price direction.", "inference", ["TCS reported quarterly revenue growth."]),
        new("Watch for the fuller results before drawing conclusions.", "inference", ["TCS reported quarterly revenue growth."]),
        [new("TCS", "unclear", "Revenue growth alone does not establish earnings quality.",
            "The underlying results need checking.", "TCS reported quarterly revenue growth.", "unspecified", "low")],
        [new("The isolated test results have entered the chat.", "interpretation", [Article.Excerpt!]),
            new("This test report says revenue grew; think of revenue as incoming sales, not automatically profit.", "explanation", [Article.Excerpt!]),
            new("The test-only takeaway is a reported increase, not a fictional victory lap.", "reported", [Article.Excerpt!])],
        [new("TCS says the money it earned from sales grew during the quarter.", "reported", [Article.Excerpt!]),
            new("Think of a shop collecting more money from customers. That tells us about sales, not how much is left after paying bills.", "explanation", [Article.Excerpt!])]);

    [Fact]
    public async Task Disabled_writer_reports_unavailable_without_calling_a_model()
    {
        var writer = new Writer { IsConfigured = false };
        using var service = Service(writer, new MemoryCache());
        var state = await service.ReadAsync(Article.Url.AbsoluteUri, false, default);
        Assert.Equal("not-configured", state!.Status);
        Assert.Null(state.Editorial);
        var error = await Assert.ThrowsAsync<EditorialException>(() => service.ReadAsync(Article.Url.AbsoluteUri, true, default));
        Assert.Equal("EDITORIAL_NOT_CONFIGURED", error.Code);
        Assert.Equal(0, writer.Calls);
    }

    [Fact]
    public async Task Only_explicit_generation_calls_the_writer_and_subsequent_reads_share_the_result()
    {
        var writer = new Writer();
        using var service = Service(writer, new MemoryCache());
        Assert.Equal("not-generated", (await service.ReadAsync(Article.Url.AbsoluteUri, false, default))!.Status);
        Assert.Equal(0, writer.Calls);
        var first = await service.ReadAsync(Article.Url.AbsoluteUri, true, default);
        var second = await service.ReadAsync(Article.Url.AbsoluteUri, true, default);
        Assert.Equal(first!.Editorial, second!.Editorial);
        Assert.Equal(1, writer.Calls);
        Assert.Null(await service.ReadAsync("https://example.com/not-in-archive", true, default));
        Assert.Equal(1, writer.Calls);
    }

    [Fact]
    public async Task One_generation_slot_returns_explicit_backpressure()
    {
        var started = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var release = new TaskCompletionSource(TaskCreationOptions.RunContinuationsAsynchronously);
        var writer = new Writer { Run = async token => { started.SetResult(); await release.Task.WaitAsync(token); return Draft(); } };
        using var service = Service(writer, new MemoryCache());
        var first = service.ReadAsync(Article.Url.AbsoluteUri, true, default);
        await started.Task;
        var error = await Assert.ThrowsAsync<EditorialException>(() => service.ReadAsync(Article.Url.AbsoluteUri, true, default));
        Assert.Equal("EDITORIAL_BUSY", error.Code);
        Assert.Equal(429, error.StatusCode);
        release.SetResult();
        await first;
        Assert.Equal(1, writer.Calls);
    }

    [Fact]
    public void Identity_changes_for_source_model_and_revision_but_not_receipt_time()
    {
        var key = StoryEditorial.Fingerprint(Article, "provider", "model", "revision");
        Assert.Equal(key, StoryEditorial.Fingerprint(Article with { FirstSeenAt = Article.FirstSeenAt.AddHours(1) }, "provider", "model", "revision"));
        Assert.NotEqual(key, StoryEditorial.Fingerprint(Article with { Excerpt = Article.Excerpt + " Updated." }, "provider", "model", "revision"));
        Assert.NotEqual(key, StoryEditorial.Fingerprint(Article, "provider", "model", "new-revision"));
        Assert.NotEqual(key, StoryEditorial.Fingerprint(Article, "another-provider", "model", "revision"));
    }

    [Fact]
    public void Unknown_cause_cannot_be_promoted_to_an_inferred_reported_cause()
    {
        var draft = Draft();
        EditorialValidation.Validate(draft, Article, ListedStocks.Match(Article));
        Assert.Throws<EditorialException>(() => EditorialValidation.Validate(draft with
        {
            Why = new("A guess about the cause.", "inference", ["TCS reported quarterly revenue growth."])
        }, Article, ListedStocks.Match(Article)));
        Assert.Throws<EditorialException>(() => EditorialValidation.Validate(draft with
        {
            Happened = new("Invented fact.", "reported", ["A quotation that never appeared."])
        }, Article, ListedStocks.Match(Article)));
    }

    [Fact]
    public void Tea_has_its_own_connected_paragraphs_and_evidence_not_the_investor_beats()
    {
        var draft = Draft();
        EditorialValidation.Validate(draft, Article, ListedStocks.Match(Article));
        Assert.DoesNotContain(draft.Tea!, paragraph => paragraph.Text == draft.Shareholder.Text);
        foreach (var invalid in new[]
        {
            draft with { Tea = null },
            draft with { Tea = draft.Tea![..2] },
            draft with { Tea = Enumerable.Repeat(draft.Tea![0], 6).ToArray() },
            draft with { Tea = [draft.Tea![0] with { EvidenceQuotes = ["An invented quotation."] }, .. draft.Tea[1..]] },
            draft with { Tea = [draft.Tea![0] with { Basis = "confirmed-outside-context" }, .. draft.Tea[1..]] },
            draft with { Tea = [draft.Tea![0] with { Text = string.Join(" ", Enumerable.Repeat("padding", 180)) },
                draft.Tea[1] with { Text = string.Join(" ", Enumerable.Repeat("padding", 180)) }, draft.Tea[2]] },
            draft with { Tea = [draft.Tea![0] with { Text = "One paragraph.\nA hidden second paragraph." }, .. draft.Tea[1..]] }
        })
            Assert.Equal("EDITORIAL_INVALID_OUTPUT", Assert.Throws<EditorialException>(() =>
                EditorialValidation.Validate(invalid, Article, ListedStocks.Match(Article))).Code);
    }

    [Fact]
    public void Every_new_publication_requires_a_separate_grounded_simple_explanation()
    {
        var draft = Draft();
        foreach (var invalid in new[]
        {
            draft with { Eli5 = null }, draft with { Eli5 = draft.Eli5![..1] },
            draft with { Eli5 = [draft.Eli5![0] with { EvidenceQuotes = ["An invented event."] }, draft.Eli5[1]] },
            draft with { Eli5 = [draft.Eli5![0] with { Basis = "inference" }, draft.Eli5[1]] },
            draft with { Eli5 = [draft.Eli5![0] with { Text = string.Join(" ", Enumerable.Repeat("padding", 181)) }, draft.Eli5[1]] }
        })
            Assert.Throws<EditorialException>(() => EditorialValidation.Validate(invalid, Article, ListedStocks.Match(Article)));
    }

    [Fact]
    public void Stocks_must_be_named_reviewed_unique_and_never_guaranteed()
    {
        var draft = Draft();
        foreach (var invalid in new[]
        {
            draft with { Impacts = [draft.Impacts[0] with { Symbol = "INFY" }] },
            draft with { Impacts = [draft.Impacts[0] with { Direction = "will-rise" }] },
            draft with { Impacts = [draft.Impacts[0] with { Direction = "unaffected" }] },
            draft with { Impacts = [draft.Impacts[0], draft.Impacts[0]] }
        })
            Assert.Throws<EditorialException>(() => EditorialValidation.Validate(invalid, Article, ListedStocks.Match(Article)));
        Assert.Empty(ListedStocks.Match(Article with { Title = "India-US mobility concerns", Excerpt = "Professionals face uncertainty." }));
        Assert.Empty(ListedStocks.Match(Article with { Title = "Reliance on imports in India", Excerpt = null }));
        Assert.Single(ListedStocks.Match(Article with { Title = "Tata Steel India update", Excerpt = "Tata Steel and TATASTEEL are the same reviewed identity." }));
    }

    [Fact]
    public void Named_benchmarks_and_Eternal_are_not_lost_or_mislabelled_as_equities()
    {
        var matches = ListedStocks.Match(Article with
        {
            Title = "Isolated India market: Sensex up 100 points, Nifty near 25000; Eternal shares up 6%",
            Excerpt = "Sensex and Nifty50 traded higher. ETERNAL was also named."
        });
        Assert.Equal(["SENSEX", "NIFTY50", "ETERNAL"], matches.Select(stock => stock.Symbol));
        Assert.All(matches.Take(2), stock => Assert.Equal("index", stock.Kind));
        Assert.Equal("BSE", matches[0].Exchange);
        Assert.Equal("NSE", matches[1].Exchange);
        Assert.Equal("equity", matches[2].Kind);
        foreach (var title in new[] { "Bank Nifty falls in India", "Nifty Bank rises in India",
            "Nifty IT update in India", "Nifty Next 50 news in India", "Nifty 500 India update" })
            Assert.Empty(ListedStocks.Match(Article with { Title = title, Excerpt = null }));
    }

    [Fact]
    public async Task Provider_receives_only_bounded_source_and_returns_a_complete_draft()
    {
        string? body = null;
        var handler = new Handler(async request =>
        {
            body = await request.Content!.ReadAsStringAsync();
            return Response(Draft());
        });
        var writer = new OpenAiEditorialWriter(new HttpClient(handler), Options());
        var result = await writer.WriteAsync(Article, ListedStocks.Match(Article), default);
        EditorialValidation.Validate(result, Article, ListedStocks.Match(Article));
        using var requestJson = JsonDocument.Parse(body!);
        Assert.Equal("test-model", requestJson.RootElement.GetProperty("model").GetString());
        Assert.False(requestJson.RootElement.GetProperty("stream").GetBoolean());
        var format = requestJson.RootElement.GetProperty("response_format");
        Assert.Equal("json_schema", format.GetProperty("type").GetString());
        Assert.True(format.GetProperty("json_schema").GetProperty("strict").GetBoolean());
        var properties = format.GetProperty("json_schema").GetProperty("schema").GetProperty("properties");
        var tea = properties.GetProperty("tea");
        Assert.Equal(3, tea.GetProperty("minItems").GetInt32());
        Assert.Equal(5, tea.GetProperty("maxItems").GetInt32());
        Assert.Equal(1, tea.GetProperty("items").GetProperty("properties").GetProperty("evidenceQuotes").GetProperty("minItems").GetInt32());
        var inference = properties.GetProperty("shareholder").GetProperty("anyOf")[0].GetProperty("properties");
        Assert.Equal(1, inference.GetProperty("evidenceQuotes").GetProperty("minItems").GetInt32());
        Assert.Equal("TCS reported quarterly revenue growth.",
            inference.GetProperty("evidenceQuotes").GetProperty("items").GetProperty("enum")[1].GetString());
        Assert.Equal("TCS", properties.GetProperty("impacts").GetProperty("items")
            .GetProperty("properties").GetProperty("symbol").GetProperty("enum")[0].GetString());
        var input = requestJson.RootElement.GetProperty("messages")[1].GetProperty("content").GetString()!;
        Assert.Contains(Article.Excerpt!, input);
        Assert.DoesNotContain("ApiKey", input);
        Assert.DoesNotContain("FirstSeenAt", input);
    }

    [Fact]
    public async Task Source_without_reviewed_stocks_requires_an_empty_impact_array()
    {
        var article = Article with { Title = "Indian market update", Excerpt = "Indian markets await further details." };
        var handler = new Handler(async request =>
        {
            using var json = JsonDocument.Parse(await request.Content!.ReadAsStringAsync());
            var impacts = json.RootElement.GetProperty("response_format").GetProperty("json_schema")
                .GetProperty("schema").GetProperty("properties").GetProperty("impacts");
            Assert.Equal(0, impacts.GetProperty("maxItems").GetInt32());
            Assert.False(impacts.GetProperty("items").TryGetProperty("properties", out _));
            return Response(Draft() with
            {
                Happened = new("Indian markets await further details.", "reported", ["Indian markets await further details."]),
                Shareholder = new("Holder relevance is not established.", "unknown", []),
                WatchNext = new("Further details are not established.", "unknown", []),
                Impacts = []
            });
        });
        await new OpenAiEditorialWriter(new HttpClient(handler), Options()).WriteAsync(article, [], default);
    }

    [Theory]
    [InlineData("length")]
    [InlineData("tool_calls")]
    public async Task Partial_or_tool_responses_are_not_published(string finish)
    {
        var writer = new OpenAiEditorialWriter(new HttpClient(new Handler(_ => Task.FromResult(Response(Draft(), finish)))), Options());
        var error = await Assert.ThrowsAsync<EditorialException>(() => writer.WriteAsync(Article, ListedStocks.Match(Article), default));
        Assert.Equal("EDITORIAL_INVALID_OUTPUT", error.Code);
    }

    [Fact]
    public async Task Provider_failure_does_not_become_a_successful_template()
    {
        var writer = new OpenAiEditorialWriter(new HttpClient(new Handler(_ => Task.FromResult(
            new HttpResponseMessage(HttpStatusCode.ServiceUnavailable)))), Options());
        var error = await Assert.ThrowsAsync<EditorialException>(() => writer.WriteAsync(Article, ListedStocks.Match(Article), default));
        Assert.Equal("EDITORIAL_PROVIDER_UNAVAILABLE", error.Code);
    }

    [Theory]
    [InlineData("http://example.com/v1/chat/completions")]
    [InlineData("https://example.com/v1/chat/completions?key=hidden")]
    [InlineData("https://user:password@example.com/v1/chat/completions")]
    public void Unsafe_provider_configuration_is_rejected(string endpoint) =>
        Assert.Throws<InvalidOperationException>(() => new OpenAiEditorialWriter(new HttpClient(), Options() with { Endpoint = endpoint }));

    [Fact]
    public async Task Cache_survives_reopen_and_rejects_corruption_or_competing_owners()
    {
        var directory = Path.Combine(Path.GetTempPath(), "market-tea-editorial-test-" + Guid.NewGuid().ToString("N"));
        Directory.CreateDirectory(directory);
        var path = Path.Combine(directory, "editorial.json");
        try
        {
            var entry = new EditorialEntry(new string('a', 64), "test-model", "test-revision", StoryEditorial.PromptVersion,
                DateTimeOffset.UtcNow, Draft());
            using (var first = new JsonEditorialCache(path))
            {
                await first.SaveAsync(entry, default);
                using var second = new JsonEditorialCache(path);
                var ownership = await Assert.ThrowsAsync<EditorialException>(() => second.FindAsync(entry.Key, default));
                Assert.Equal("EDITORIAL_STORAGE_ERROR", ownership.Code);
            }
            using (var reopened = new JsonEditorialCache(path))
                Assert.Equal(entry.ModelRevision, (await reopened.FindAsync(entry.Key, default))!.ModelRevision);
            await File.WriteAllTextAsync(path, "{broken");
            using var broken = new JsonEditorialCache(path);
            Assert.Equal("EDITORIAL_STORAGE_ERROR",
                (await Assert.ThrowsAsync<EditorialException>(() => broken.FindAsync(entry.Key, default))).Code);
        }
        finally { Directory.Delete(directory, true); }
    }

    private static EditorialOptions Options() => new("http://127.0.0.1:11434/v1/chat/completions", "test-model", "test-revision", null);
    private static StoryEditorial Service(Writer writer, IEditorialCache cache) => new(new Archive(), writer, cache, TimeProvider.System);
    private static HttpResponseMessage Response(NarrativeDraft draft, string finish = "stop") => new(HttpStatusCode.OK)
    {
        Content = new StringContent(JsonSerializer.Serialize(new
        {
            choices = new[] { new { finish_reason = finish, message = new { content = JsonSerializer.Serialize(draft, new JsonSerializerOptions(JsonSerializerDefaults.Web)) } } }
        }), Encoding.UTF8, "application/json")
    };
    private sealed class Handler(Func<HttpRequestMessage, Task<HttpResponseMessage>> send) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken token) => send(request);
    }
    private sealed class Writer : IEditorialWriter
    {
        public bool IsConfigured { get; init; } = true;
        public string Model => "test-model";
        public string Revision => "test-revision";
        public string ProviderIdentity => "isolated-test-provider";
        public int Calls { get; private set; }
        public Func<CancellationToken, Task<NarrativeDraft>> Run { get; init; } = _ => Task.FromResult(Draft());
        public Task<NarrativeDraft> WriteAsync(SourceArticle article, IReadOnlyList<ListedStock> stocks, CancellationToken token)
        {
            Calls++;
            return Run(token);
        }
    }
    private sealed class Archive : IStoryArchive
    {
        public Task SaveAsync(NewsSnapshot snapshot, CancellationToken token) => Task.CompletedTask;
        public Task<ArchivedStory?> FindAsync(string url, CancellationToken token) =>
            Task.FromResult(url == Article.Url.AbsoluteUri ? new ArchivedStory(Article, DateTimeOffset.UtcNow,
                "Mint RSS", Article.FeedUrl!, "publisher-rss-personal-use-not-realtime") : null);
    }
    private sealed class MemoryCache : IEditorialCache
    {
        private readonly Dictionary<string, EditorialEntry> entries = [];
        public Task<EditorialEntry?> FindAsync(string key, CancellationToken token) => Task.FromResult(entries.GetValueOrDefault(key));
        public Task SaveAsync(EditorialEntry entry, CancellationToken token) { entries[entry.Key] = entry; return Task.CompletedTask; }
    }
}
