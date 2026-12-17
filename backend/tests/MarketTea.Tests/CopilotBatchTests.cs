using System.Diagnostics;
using System.Text.Json;
using MarketTea.Application;
using MarketTea.Domain;
using MarketTea.Infrastructure;

namespace MarketTea.Tests;

public sealed class CopilotBatchTests
{
    [Theory]
    [InlineData("copilot-cli-1.0.122-auto-balance-v1")]
    [InlineData("copilot-cli-1.0.123-auto-balance-v1")]
    public async Task Cli_upgrade_reads_reviewed_v10_cache_without_rekeying_relabelling_budget_access_or_generation(string revision)
    {
        using var fixture = new Fixture();
        var article = fixture.Items(1)[0].Article;
        var cachePath = Path.Combine(fixture.Root, "cache.json");
        var budgetPath = Path.Combine(fixture.Root, "must-not-be-accessed-budget.json");
        var options = fixture.Options with { Revision = "copilot-cli-1.0.124-auto-balance-v1", BudgetPath = budgetPath };
        using var archive = new JsonStoryArchive(Path.Combine(fixture.Root, "archive.json"), fixture.Clock);
        using var cache = new JsonEditorialCache(cachePath);
        using var client = new CopilotJsonClient(options, fixture.Command);
        using var store = fixture.Store();
        using var writer = new CopilotEditorialWriter(options, fixture.Command, client, store);
        using var editorial = new StoryEditorial(archive, writer, cache, fixture.Clock);
        var snapshot = new NewsSnapshot([article], fixture.Clock.Now, 0);
        await archive.SaveAsync(snapshot, default);
        var key = StoryEditorial.Fingerprint(article, writer.ProviderIdentity, writer.Model, revision);
        var entry = new EditorialEntry(key, writer.Model, revision, StoryEditorial.PromptVersion, fixture.Clock.Now, Draft(article));
        await cache.SaveAsync(entry, default);
        var bytes = await File.ReadAllBytesAsync(cachePath);
        Assert.NotEqual(key, editorial.KeyFor(article));
        Assert.Equal(entry, (await editorial.ReadAsync(article.Url.AbsoluteUri, true, default))!.Editorial);
        var prepared = new PreparedNews(editorial, fixture.Clock);
        await prepared.RefreshAsync(snapshot, default);
        var published = await prepared.ReadAsync(default);
        Assert.Single(published.Source.Articles);
        Assert.Equal(entry, published.Editorials[article.Url.AbsoluteUri].Editorial);
        Assert.False(await prepared.PrepareBatchAsync(default));
        Assert.Equal(entry, Assert.Single(await editorial.PrepareBatchAsync([article], default)).State!.Editorial);
        Assert.Equal(bytes, await File.ReadAllBytesAsync(cachePath));
        Assert.False(File.Exists(budgetPath));
        Assert.Equal(0, fixture.Command.Calls);
    }

    [Theory]
    [InlineData("source")]
    [InlineData("model")]
    [InlineData("unreviewed-revision")]
    public async Task Cli_cache_compatibility_does_not_ignore_source_model_or_revision_identity(string mutation)
    {
        using var fixture = new Fixture();
        var article = fixture.Items(1)[0].Article;
        var options = fixture.Options with { Revision = "copilot-cli-1.0.124-auto-balance-v1" };
        using var archive = new JsonStoryArchive(Path.Combine(fixture.Root, "archive.json"), fixture.Clock);
        using var cache = new JsonEditorialCache(Path.Combine(fixture.Root, "cache.json"));
        using var client = new CopilotJsonClient(options, fixture.Command);
        using var writer = new CopilotEditorialWriter(options, fixture.Command, client);
        using var editorial = new StoryEditorial(archive, writer, cache, fixture.Clock);
        var revision = mutation == "unreviewed-revision" ? "copilot-cli-1.0.121-auto-balance-v1" : "copilot-cli-1.0.122-auto-balance-v1";
        var model = mutation == "model" ? "github-copilot/another-model" : writer.Model;
        var key = StoryEditorial.Fingerprint(article, writer.ProviderIdentity, model, revision);
        await cache.SaveAsync(new(key, model, revision, StoryEditorial.PromptVersion, fixture.Clock.Now, Draft(article)), default);
        if (mutation == "source") article = article with { Excerpt = article.Excerpt + " The source was corrected." };
        await archive.SaveAsync(new([article], fixture.Clock.Now, 0), default);
        Assert.Null((await editorial.ReadAsync(article.Url.AbsoluteUri, false, default))!.Editorial);
        Assert.Equal(0, fixture.Command.Calls);
    }

    [Theory]
    [InlineData("contract")]
    [InlineData("metadata")]
    public async Task Compatible_cache_still_validates_complete_drafts_and_stored_identity(string mutation)
    {
        using var fixture = new Fixture();
        var article = fixture.Items(1)[0].Article;
        var options = fixture.Options with { Revision = "copilot-cli-1.0.124-auto-balance-v1" };
        using var archive = new JsonStoryArchive(Path.Combine(fixture.Root, "archive.json"), fixture.Clock);
        using var cache = new JsonEditorialCache(Path.Combine(fixture.Root, "cache.json"));
        using var client = new CopilotJsonClient(options, fixture.Command);
        using var writer = new CopilotEditorialWriter(options, fixture.Command, client);
        using var editorial = new StoryEditorial(archive, writer, cache, fixture.Clock);
        await archive.SaveAsync(new([article], fixture.Clock.Now, 0), default);
        const string revision = "copilot-cli-1.0.122-auto-balance-v1";
        var key = StoryEditorial.Fingerprint(article, writer.ProviderIdentity, writer.Model, revision);
        await cache.SaveAsync(new(key, writer.Model,
            mutation == "metadata" ? "copilot-cli-1.0.123-auto-balance-v1" : revision,
            StoryEditorial.PromptVersion, fixture.Clock.Now,
            mutation == "contract" ? Draft(article) with { Eli5 = null } : Draft(article)), default);
        var error = await Assert.ThrowsAsync<EditorialException>(() => editorial.ReadAsync(article.Url.AbsoluteUri, false, default));
        Assert.Equal("EDITORIAL_INVALID_OUTPUT", error.Code);
        Assert.Equal(0, fixture.Command.Calls);
    }

    [Fact]
    public async Task Exhausted_budget_stages_one_real_input_without_an_attempt_job_output_or_command()
    {
        using var fixture = new Fixture();
        var budgetPath = Path.Combine(fixture.Root, "budget.json");
        const string exhausted = """{"Limit":6,"Calls":6}""";
        await File.WriteAllTextAsync(budgetPath, exhausted);
        using var client = new CopilotJsonClient(fixture.Options with { MaxCallsPerRun = 6, BudgetPath = budgetPath }, fixture.Command);
        using var store = fixture.Store();
        var error = await Assert.ThrowsAsync<EditorialException>(() => store.WriteAsync(client, fixture.Items(3), default));
        Assert.Equal("EDITORIAL_RUN_LIMIT", error.Code);
        using var input = JsonDocument.Parse(await File.ReadAllTextAsync(fixture.PathFor("input")));
        Assert.Equal(3, input.RootElement.GetProperty("Items").GetArrayLength());
        Assert.False(File.Exists(fixture.PathFor("state")));
        Assert.False(File.Exists(fixture.PathFor("output")));
        Assert.Equal(exhausted, await File.ReadAllTextAsync(budgetPath));
        Assert.Equal(0, fixture.Command.Calls);
    }

    [Fact]
    public async Task Oversized_artifact_metadata_is_rejected_before_persistence_or_inference()
    {
        using var fixture = new Fixture();
        var items = fixture.Items(2);
        items[0] = items[0] with
        {
            Article = items[0].Article with
            {
                FeedUrls = Enumerable.Repeat(new Uri("https://www.livemint.com/test-" + new string('x', 500)), 1000).ToArray()
            }
        };
        using var store = fixture.Store();
        var error = await Assert.ThrowsAsync<EditorialException>(() => store.WriteAsync(fixture.Client, items, default));
        Assert.Equal("EDITORIAL_STORAGE_ERROR", error.Code);
        Assert.False(File.Exists(fixture.PathFor("input")));
        Assert.Equal(0, fixture.Command.Calls);
    }

    [Fact]
    public async Task Real_files_flow_through_writer_validation_cache_and_prepared_publication_with_fake_Copilot()
    {
        using var fixture = new Fixture();
        var articles = fixture.Items(3).Select(item => item.Article).ToArray();
        var snapshot = new NewsSnapshot(articles, fixture.Clock.Now, 0);
        var budgetPath = Path.Combine(fixture.Root, "budget.json");
        var archivePath = Path.Combine(fixture.Root, "archive.json");
        var cachePath = Path.Combine(fixture.Root, "cache.json");
        await File.WriteAllTextAsync(budgetPath, """{"Limit":1,"Calls":0}""");
        var options = fixture.Options with { Revision = "copilot-cli-1.0.124-auto-balance-v1", MaxCallsPerRun = 1, BudgetPath = budgetPath };
        fixture.Command.Respond = stories =>
        {
            using var input = JsonDocument.Parse(File.ReadAllText(fixture.PathFor("input")));
            Assert.Equal(3, input.RootElement.GetProperty("Context").GetProperty("stories").GetArrayLength());
            Assert.Equal(stories.Select(story => story.GetProperty("id").GetString()),
                input.RootElement.GetProperty("Items").EnumerateArray().Select(item => item.GetProperty("Id").GetString()));
            return new
            {
                results = new[]
                {
                    new { id = stories[0].GetProperty("id").GetString(), draft = Draft(articles[0]) with { Eli5 = null } },
                    new { id = stories[1].GetProperty("id").GetString(), draft = Draft(articles[1]) }
                }
            };
        };
        using (var client = new CopilotJsonClient(options, fixture.Command))
        using (var archive = new JsonStoryArchive(archivePath, fixture.Clock))
        using (var cache = new JsonEditorialCache(cachePath))
        using (var store = fixture.Store())
        using (var writer = new CopilotEditorialWriter(options, fixture.Command, client, store))
        using (var editorial = new StoryEditorial(archive, writer, cache, fixture.Clock))
        {
            await archive.SaveAsync(snapshot, default);
            var prepared = new PreparedNews(editorial, fixture.Clock);
            await prepared.RefreshAsync(snapshot, default);
            Assert.True(await prepared.PrepareBatchAsync(default));
            var published = await prepared.ReadAsync(default);
            Assert.Equal(articles[1].Url, Assert.Single(published.Source.Articles).Url);
            Assert.Equal(2, published.Preparation.Failed);
            Assert.NotNull(published.Editorials[articles[1].Url.AbsoluteUri].Editorial!.Draft.Eli5);
            Assert.Equal(options.Revision, published.Editorials[articles[1].Url.AbsoluteUri].Editorial!.ModelRevision);
            Assert.True(File.Exists(fixture.PathFor("output")));
            Assert.True(File.Exists(fixture.PathFor("state")));
            Assert.True(File.Exists(cachePath));
        }
        using (var client = new CopilotJsonClient(options, fixture.Command))
        using (var archive = new JsonStoryArchive(archivePath, fixture.Clock))
        using (var cache = new JsonEditorialCache(cachePath))
        using (var store = fixture.Store())
        using (var writer = new CopilotEditorialWriter(options, fixture.Command, client, store))
        using (var editorial = new StoryEditorial(archive, writer, cache, fixture.Clock))
        {
            var prepared = new PreparedNews(editorial, fixture.Clock);
            await prepared.RefreshAsync(snapshot, default);
            Assert.Equal(articles[1].Url, Assert.Single((await prepared.ReadAsync(default)).Source.Articles).Url);
            await prepared.PrepareBatchAsync(default);
            Assert.Equal(1, fixture.Command.Calls);
            using var budget = JsonDocument.Parse(await File.ReadAllTextAsync(budgetPath));
            Assert.Equal(1, budget.RootElement.GetProperty("Calls").GetInt32());
        }
    }

    [Fact]
    public async Task Bounded_batches_leave_overflow_pending_without_dropping_or_repeating_stories()
    {
        using var fixture = new Fixture();
        var items = fixture.Items(5);
        fixture.Command.Respond = stories => new
        {
            results = stories.Select(story => new
            {
                id = story.GetProperty("id").GetString(),
                draft = Draft(items.Single(item => item.Id == story.GetProperty("id").GetString()).Article)
            }).ToArray()
        };
        using var store = fixture.Store();
        var first = await store.WriteAsync(fixture.Client, items, default);
        Assert.InRange(first.Count, 2, 4);
        Assert.Equal(first.Count, fixture.Command.Sent[0].Length);
        var second = await store.WriteAsync(fixture.Client, items, default);
        Assert.Equal(5, second.Count);
        Assert.All(second, item => Assert.NotNull(item.Draft));
        Assert.Equal(5 - first.Count, fixture.Command.Sent[1].Length);
        Assert.Equal(5, fixture.Command.Sent.SelectMany(ids => ids).Distinct().Count());
    }

    [Fact]
    public async Task Corrupt_or_foreign_owned_batch_state_is_not_reset_or_sent_to_inference()
    {
        using var fixture = new Fixture();
        using (var owner = fixture.Store())
        {
            await owner.WriteAsync(fixture.Client, fixture.Items(2), default);
            using var competing = fixture.Store();
            var error = await Assert.ThrowsAsync<EditorialException>(() => competing.WriteAsync(fixture.Client, fixture.Items(2), default));
            Assert.Equal("EDITORIAL_STORAGE_ERROR", error.Code);
        }
        await File.WriteAllTextAsync(fixture.PathFor("state"), "{}");
        using var corrupt = fixture.Store();
        var corruption = await Assert.ThrowsAsync<EditorialException>(() => corrupt.WriteAsync(fixture.Client, fixture.Items(2), default));
        Assert.Equal("EDITORIAL_STORAGE_ERROR", corruption.Code);
        Assert.Equal("{}", await File.ReadAllTextAsync(fixture.PathFor("state")));
        Assert.Equal(1, fixture.Command.Calls);
    }

    [Fact]
    public async Task One_invocation_persists_multiple_complete_sources_and_retries_only_missing_or_failed_after_restart()
    {
        using var fixture = new Fixture();
        var items = fixture.Items(3);
        fixture.Command.Respond = stories => new
        {
            results = new object[]
            {
                new { id = items[0].Id, draft = Draft(items[0].Article) },
                new { id = items[1].Id, draft = Draft(items[1].Article) with { Eli5 = null } }
            }
        };
        using (var store = fixture.Store())
        {
            var first = await store.WriteAsync(fixture.Client, items, default);
            Assert.NotNull(first.Single(result => result.Id == items[0].Id).Draft);
            Assert.Equal(2, first.Count(result => result.Error is not null));
            Assert.Equal(1, fixture.Command.Calls);
            Assert.Equal(3, fixture.Command.Sent.Single().Length);
            using var input = JsonDocument.Parse(await File.ReadAllTextAsync(fixture.PathFor("input")));
            Assert.Equal(3, input.RootElement.GetProperty("Items").GetArrayLength());
            using var output = JsonDocument.Parse(await File.ReadAllTextAsync(fixture.PathFor("output")));
            Assert.Equal(input.RootElement.GetProperty("BatchId").GetString(), output.RootElement.GetProperty("BatchId").GetString());
        }
        fixture.Clock.Now += TimeSpan.FromMinutes(2);
        fixture.Command.Respond = stories => new
        {
            results = stories.Select(story => new
            {
                id = story.GetProperty("id").GetString(),
                draft = Draft(items.Single(item => item.Id == story.GetProperty("id").GetString()).Article)
            }).ToArray()
        };
        using (var restarted = fixture.Store())
        {
            var result = await restarted.WriteAsync(fixture.Client, items, default);
            Assert.All(result, item => Assert.NotNull(item.Draft));
            Assert.Equal(2, fixture.Command.Calls);
            Assert.DoesNotContain(items[0].Id, fixture.Command.Sent[1]);
            Assert.Equal(2, fixture.Command.Sent[1].Length);
        }
    }

    [Fact]
    public async Task Duplicate_and_unknown_ids_never_publish_but_do_not_discard_a_valid_sibling()
    {
        using var fixture = new Fixture();
        var items = fixture.Items(2);
        fixture.Command.Respond = _ => new
        {
            results = new[]
            {
                new { id = items[0].Id, draft = Draft(items[0].Article) },
                new { id = items[0].Id, draft = Draft(items[0].Article) },
                new { id = new string('f', 64), draft = Draft(items[0].Article) },
                new { id = items[1].Id, draft = Draft(items[1].Article) }
            }
        };
        using var store = fixture.Store();
        var result = await store.WriteAsync(fixture.Client, items, default);
        Assert.Equal("EDITORIAL_INVALID_OUTPUT", result[0].Error!.Code);
        Assert.Null(result[0].Draft);
        Assert.NotNull(result[1].Draft);
        Assert.Equal(2, result.Count);
        Assert.Contains("Unknown or missing", await File.ReadAllTextAsync(fixture.PathFor("state")));
    }

    [Fact]
    public async Task Reviewed_rejection_sends_bounded_feedback_without_resetting_attempts_or_changing_source()
    {
        using var fixture = new Fixture();
        var item = fixture.Items(1)[0];
        const string reason = "The source comparison is annual, not month-to-month.";
        var rejected = new
        {
            Entries = new Dictionary<string, object>
            {
                [item.Id] = new
                {
                    Attempts = 1,
                    TriedAt = fixture.Clock.Now.AddMinutes(-3),
                    Draft = (NarrativeDraft?)null,
                    ErrorCode = "EDITORIAL_REVIEW_REJECTED",
                    Error = reason
                }
            },
            ActiveId = (string?)null,
            ActiveKeys = Array.Empty<string>(),
            ProtocolError = (string?)null
        };
        await File.WriteAllTextAsync(fixture.PathFor("state"), JsonSerializer.Serialize(rejected));
        fixture.Command.Respond = stories =>
        {
            var story = Assert.Single(stories);
            Assert.Equal(reason, story.GetProperty("review").GetProperty("issue").GetString());
            Assert.Equal(item.Article.Excerpt, story.GetProperty("source").GetProperty("Excerpt").GetString());
            return new { results = new[] { new { id = item.Id, draft = Draft(item.Article) } } };
        };
        using var store = fixture.Store();
        Assert.NotNull(Assert.Single(await store.WriteAsync(fixture.Client, [item], default)).Draft);
        using var saved = JsonDocument.Parse(await File.ReadAllTextAsync(fixture.PathFor("state")));
        Assert.Equal(2, saved.RootElement.GetProperty("Entries").GetProperty(item.Id).GetProperty("Attempts").GetInt32());
        Assert.Equal(1, fixture.Command.Calls);
    }

    [Fact]
    public async Task Output_is_replayed_without_inference_if_process_stopped_before_journal_application()
    {
        using var fixture = new Fixture();
        var items = fixture.Items(2);
        fixture.Command.Respond = _ => new { results = items.Select(item => new { id = item.Id, draft = Draft(item.Article) }).ToArray() };
        using (var store = fixture.Store()) await store.WriteAsync(fixture.Client, items, default);
        using var input = JsonDocument.Parse(await File.ReadAllTextAsync(fixture.PathFor("input")));
        var interrupted = new
        {
            Entries = items.ToDictionary(item => item.Id, _ => new
            {
                Attempts = 1,
                TriedAt = fixture.Clock.Now,
                Draft = (NarrativeDraft?)null,
                ErrorCode = "EDITORIAL_BATCH_INTERRUPTED",
                Error = "Isolated crash window."
            }),
            ActiveId = input.RootElement.GetProperty("BatchId").GetString(),
            ActiveKeys = items.Select(item => item.Id).ToArray(),
            ProtocolError = (string?)null
        };
        await File.WriteAllTextAsync(fixture.PathFor("state"), JsonSerializer.Serialize(interrupted));
        using var restarted = fixture.Store();
        var recovered = await restarted.WriteAsync(fixture.Client, items, default);
        Assert.All(recovered, result => Assert.NotNull(result.Draft));
        Assert.Equal(1, fixture.Command.Calls);
    }

    [Fact]
    public async Task Failed_entries_back_off_and_keep_three_attempt_ceiling_across_restarts()
    {
        using var fixture = new Fixture();
        var items = fixture.Items(2);
        fixture.Command.Respond = _ => new { results = Array.Empty<object>() };
        for (var attempt = 1; attempt <= 3; attempt++)
        {
            using (var store = fixture.Store())
            {
                await store.WriteAsync(fixture.Client, items, default);
                await store.WriteAsync(fixture.Client, items, default);
            }
            Assert.Equal(attempt, fixture.Command.Calls);
            fixture.Clock.Now += TimeSpan.FromMinutes(2 * attempt);
        }
        using var restarted = fixture.Store();
        await restarted.WriteAsync(fixture.Client, items, default);
        Assert.Equal(3, fixture.Command.Calls);
    }

    [Fact]
    public async Task Rolling_journal_archives_and_restores_spent_invalid_attempts_without_reset()
    {
        using var fixture = new Fixture();
        var item = fixture.Items(1)[0];
        using var store = fixture.Store();
        for (var attempt = 1; attempt <= 3; attempt++)
        {
            await store.WriteAsync(fixture.Client, [item], default);
            fixture.Clock.Now += TimeSpan.FromMinutes(2 * attempt);
        }
        await store.WriteAsync(fixture.Client, [], default);
        Assert.True(File.Exists(Path.Combine(fixture.Root, "history", item.Id + ".json")));
        var restored = Assert.Single(await store.WriteAsync(fixture.Client, [item], default));
        Assert.Equal("EDITORIAL_INVALID_OUTPUT", restored.Error!.Code);
        Assert.Equal(3, fixture.Command.Calls);
        using var saved = JsonDocument.Parse(await File.ReadAllTextAsync(fixture.PathFor("state")));
        Assert.Equal(3, saved.RootElement.GetProperty("Entries").GetProperty(item.Id).GetProperty("Attempts").GetInt32());
    }

    [Fact]
    public async Task Transient_provider_failures_can_recover_after_three_attempts_but_keep_backoff_and_usage()
    {
        using var fixture = new Fixture();
        var item = fixture.Items(1)[0];
        await File.WriteAllTextAsync(fixture.PathFor("state"), JsonSerializer.Serialize(new
        {
            Entries = new Dictionary<string, object>
            {
                [item.Id] = new
                {
                    Attempts = 3,
                    TriedAt = fixture.Clock.Now,
                    Draft = (NarrativeDraft?)null,
                    ErrorCode = "EDITORIAL_RATE_LIMITED",
                    Error = "Isolated provider rate limit."
                }
            },
            ActiveId = (string?)null,
            ActiveKeys = Array.Empty<string>(),
            ProtocolError = (string?)null
        }));
        fixture.Command.Respond = _ => new { results = new[] { new { id = item.Id, draft = Draft(item.Article) } } };
        using var store = fixture.Store();
        await store.WriteAsync(fixture.Client, [item], default);
        Assert.Equal(0, fixture.Command.Calls);
        fixture.Clock.Now += TimeSpan.FromMinutes(6);
        Assert.NotNull(Assert.Single(await store.WriteAsync(fixture.Client, [item], default)).Draft);
        using var saved = JsonDocument.Parse(await File.ReadAllTextAsync(fixture.PathFor("state")));
        Assert.Equal(4, saved.RootElement.GetProperty("Entries").GetProperty(item.Id).GetProperty("Attempts").GetInt32());
        Assert.Equal(1, fixture.Command.Calls);
    }

    [Fact]
    public async Task Oversized_story_is_explicitly_failed_not_truncated_and_does_not_block_small_siblings()
    {
        using var fixture = new Fixture();
        var items = fixture.Items(3);
        items[0] = items[0] with { Article = items[0].Article with { Excerpt = new string('x', 40_000) } };
        fixture.Command.Respond = _ => new
        {
            results = items.Skip(1).Select(item => new { id = item.Id, draft = Draft(item.Article) }).ToArray()
        };
        using var store = fixture.Store();
        var results = await store.WriteAsync(fixture.Client, items, default);
        Assert.Equal("EDITORIAL_INPUT_TOO_LARGE", results[0].Error!.Code);
        Assert.All(results.Skip(1), result => Assert.NotNull(result.Draft));
        Assert.Equal(2, fixture.Command.Sent.Single().Length);
    }

    [Fact]
    public async Task Durable_shared_budget_survives_restart_and_rejects_an_implicit_increase()
    {
        using var fixture = new Fixture();
        var budget = Path.Combine(fixture.Root, "budget.json");
        await File.WriteAllTextAsync(budget, """{"Limit":1,"Calls":0}""");
        var options = fixture.Options with { MaxCallsPerRun = 1, BudgetPath = budget };
        using (var client = new CopilotJsonClient(options, fixture.Command))
            await client.CompleteAsync("Isolated budget test", new { }, default);
        using (var restarted = new CopilotJsonClient(options, fixture.Command))
        {
            var error = await Assert.ThrowsAsync<EditorialException>(() => restarted.CompleteAsync("No renewal", new { }, default));
            Assert.Equal("EDITORIAL_RUN_LIMIT", error.Code);
        }
        using (var increased = new CopilotJsonClient(options with { MaxCallsPerRun = 2 }, fixture.Command))
        {
            var error = await Assert.ThrowsAsync<EditorialException>(() => increased.CompleteAsync("No increase", new { }, default));
            Assert.Equal("EDITORIAL_BUDGET_ERROR", error.Code);
        }
        Assert.Equal(1, fixture.Command.Calls);
    }

    [Fact]
    public async Task Missing_durable_budget_is_never_initialized_implicitly()
    {
        using var fixture = new Fixture();
        var path = Path.Combine(fixture.Root, "not-initialized-budget.json");
        using var client = new CopilotJsonClient(fixture.Options with { BudgetPath = path }, fixture.Command);
        var error = await Assert.ThrowsAsync<EditorialException>(() => client.CompleteAsync("No implicit renewal", new { }, default));
        Assert.Equal("EDITORIAL_BUDGET_ERROR", error.Code);
        Assert.False(File.Exists(path));
        Assert.Equal(0, fixture.Command.Calls);
    }

    private static NarrativeDraft Draft(SourceArticle article) => new(
        new(article.Excerpt!, "reported", [article.Excerpt!]),
        new("The reason is unknown.", "unknown", []),
        new("Holder relevance is unknown.", "unknown", []),
        new("Further evidence is unknown.", "unknown", []), [],
        [new("An isolated test update.", "reported", [article.Excerpt!]),
            new("This test report describes an isolated Indian company.", "reported", [article.Excerpt!]),
            new("No application news is invented.", "explanation", [article.Excerpt!])],
        [new("An isolated test company shared results.", "reported", [article.Excerpt!]),
            new("Think of a shop report card; the comparison explains sharing results.", "explanation", [article.Excerpt!])]);

    private sealed class Fixture : IDisposable
    {
        public string Root { get; } = Path.Combine(Directory.GetCurrentDirectory(), ".local", "batch-tests-" + Guid.NewGuid().ToString("N"));
        public Clock Clock { get; } = new();
        public Command Command { get; } = new();
        public CopilotEditorialOptions Options { get; }
        public CopilotJsonClient Client { get; }
        public Fixture()
        {
            Directory.CreateDirectory(Root);
            Options = new(Environment.ProcessPath!, Root, "isolated-test");
            Client = new(Options, Command);
        }
        public string PathFor(string name) => Path.Combine(Root, name + ".json");
        public CopilotBatchStore Store() => new(Root, 4, Clock);
        public EditorialBatchItem[] Items(int count) => Enumerable.Range(1, count).Select(number =>
        {
            var article = new SourceArticle("Isolated India test " + number, new Uri("https://www.livemint.com/test-batch-" + number), Clock.Now)
            {
                Publisher = "Mint",
                FeedUrl = new("https://www.livemint.com/rss/companies"),
                Excerpt = "The isolated Indian company shared test results number " + number + "."
            };
            return new EditorialBatchItem(new string((char)('0' + number), 64), article, []);
        }).ToArray();
        public void Dispose()
        {
            Client.Dispose();
            Directory.Delete(Root, recursive: true);
        }
    }
    private sealed class Clock : TimeProvider
    {
        public DateTimeOffset Now { get; set; } = DateTimeOffset.UtcNow;
        public override DateTimeOffset GetUtcNow() => Now;
    }
    private sealed class Command : ICopilotCommand
    {
        public int Calls { get; private set; }
        public List<string[]> Sent { get; } = [];
        public Func<JsonElement[], object> Respond { get; set; } = _ => new { results = Array.Empty<object>() };
        public Task<CopilotCommandResult> RunAsync(ProcessStartInfo start, CancellationToken token)
        {
            Calls++;
            var prompt = start.ArgumentList[^1];
            const string marker = "\nCONTEXT_JSON:\n";
            using var input = JsonDocument.Parse(prompt[(prompt.IndexOf(marker, StringComparison.Ordinal) + marker.Length)..]);
            var stories = input.RootElement.TryGetProperty("stories", out var array) ? array.EnumerateArray().ToArray() : [];
            Sent.Add(stories.Select(story => story.GetProperty("id").GetString()!).ToArray());
            var content = JsonSerializer.Serialize(Respond(stories), new JsonSerializerOptions(JsonSerializerDefaults.Web));
            return Task.FromResult(new CopilotCommandResult(0,
                JsonSerializer.Serialize(new { type = "assistant.message", data = new { content, toolRequests = Array.Empty<object>(), phase = "final_answer" } })
                + "\n" + """{"type":"assistant.turn_end","data":{}}""" + "\n" + """{"type":"result","exitCode":0}""", ""));
        }
    }
}
