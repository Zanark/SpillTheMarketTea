using System.Diagnostics;
using System.Text.Json;
using MarketTea.Application;
using MarketTea.Domain;
using MarketTea.Infrastructure;
using MarketTea.Preparation;

namespace MarketTea.Tests;

public sealed class SnapshotPreparationTests
{
    [Fact]
    public async Task Snapshot_prepares_independently_preserves_active_state_and_resumes_without_another_call()
    {
        using var fixture = new Fixture();
        await fixture.SeedAsync();
        var job = new SnapshotPreparation(TimeProvider.System, fixture.Command);
        var result = await job.RunAsync(fixture.Options, default);
        Assert.Equal("complete", result.Status);
        Assert.Equal(3, result.Ready);
        Assert.Equal(1, result.Calls);
        Assert.Equal(3, result.Limit);
        Assert.Equal("{}", await File.ReadAllTextAsync(Path.Combine(fixture.Source, "editorial-cache.json")));
        Assert.Equal("""{"Calls":6,"Limit":6}""",
            await File.ReadAllTextAsync(Path.Combine(fixture.Home, "call-budget.json")));
        var batch = Assert.Single(Directory.GetDirectories(Path.Combine(fixture.Job, "batches")));
        Assert.True(File.Exists(Path.Combine(batch, "input.json")));
        Assert.True(File.Exists(Path.Combine(batch, "output.json")));
        var resumed = await job.RunAsync(fixture.Options with { Resume = true }, default);
        Assert.Equal("complete", resumed.Status);
        Assert.Equal(3, resumed.Ready);
        Assert.Equal(1, fixture.Command.Calls);
    }

    [Fact]
    public async Task Inspection_keeps_failure_report_and_budget_unchanged_without_inference()
    {
        using var fixture = new Fixture();
        await fixture.SeedAsync();
        fixture.Command.Fail = true;
        var job = new SnapshotPreparation(TimeProvider.System, fixture.Command);
        await job.RunAsync(fixture.Options, default);
        var reportPath = Path.Combine(fixture.Job, "report.json");
        var budgetPath = Path.Combine(fixture.Job, "call-budget.json");
        var report = await File.ReadAllTextAsync(reportPath);
        var budget = await File.ReadAllTextAsync(budgetPath);
        var inspection = await job.RunAsync(fixture.Options with { Resume = true, InspectOnly = true }, default);
        Assert.Equal("inspected", inspection.Status);
        Assert.Equal(0, inspection.Ready);
        Assert.Equal(3, inspection.Pending);
        Assert.Equal(report, await File.ReadAllTextAsync(reportPath));
        Assert.Equal(budget, await File.ReadAllTextAsync(budgetPath));
        Assert.Equal(1, fixture.Command.Calls);
    }

    [Fact]
    public async Task Compatible_seed_cache_reports_its_actual_identity_without_another_call()
    {
        using var fixture = new Fixture();
        await fixture.SeedAsync();
        var job = new SnapshotPreparation(TimeProvider.System, fixture.Command);
        var seedOptions = fixture.Options with
        {
            JobPath = fixture.Job + "-seed",
            Revision = "copilot-cli-1.0.123-auto-balance-v1"
        };
        var seed = await job.RunAsync(seedOptions, default);
        File.Copy(Path.Combine(seedOptions.JobPath, "editorial-cache.json"),
            Path.Combine(fixture.Source, "editorial-cache.json"), overwrite: true);
        var report = await job.RunAsync(fixture.Options, default);
        Assert.Equal(3, report.Ready);
        Assert.Equal(0, report.Calls);
        Assert.All(report.Stories, story =>
        {
            Assert.NotEqual(story.Key, story.CacheKey);
            Assert.Contains(seed.Stories, original => original.CacheKey == story.CacheKey && original.Url == story.Url);
        });
        Assert.Equal(1, fixture.Command.Calls);
    }

    [Theory]
    [InlineData("EDITORIAL_REVIEW_REJECTED", "An isolated source comparison needs correction.")]
    [InlineData("EDITORIAL_INVALID_OUTPUT", "An isolated model result failed validation.")]
    public async Task Resume_reports_exhausted_uncached_attempts_as_failed_without_another_call(string code, string reason)
    {
        using var fixture = new Fixture();
        await fixture.SeedAsync();
        var job = new SnapshotPreparation(TimeProvider.System, fixture.Command);
        var initial = await job.RunAsync(fixture.Options, default);
        var key = initial.Stories[0].Key;
        var cachePath = Path.Combine(fixture.Job, "editorial-cache.json");
        var cache = System.Text.Json.Nodes.JsonNode.Parse(await File.ReadAllTextAsync(cachePath))!.AsObject();
        cache.Remove(key);
        await File.WriteAllTextAsync(cachePath, cache.ToJsonString());
        var statePath = Path.Combine(fixture.Job, "batches", "state.json");
        var state = System.Text.Json.Nodes.JsonNode.Parse(await File.ReadAllTextAsync(statePath))!;
        var entry = state["Entries"]![key]!;
        entry["Attempts"] = 3;
        entry["Draft"] = null;
        entry["ErrorCode"] = code;
        entry["Error"] = reason;
        await File.WriteAllTextAsync(statePath, state.ToJsonString());
        var budgetPath = Path.Combine(fixture.Job, "call-budget.json");
        var budget = await File.ReadAllTextAsync(budgetPath);

        var resumed = await job.RunAsync(fixture.Options with { Resume = true }, default);

        Assert.Equal("partial", resumed.Status);
        Assert.Equal(2, resumed.Ready);
        Assert.Equal(0, resumed.Pending);
        Assert.Equal(1, resumed.Failed);
        var failure = Assert.Single(resumed.Stories, story => story.Status == "failed");
        Assert.Equal(code, failure.ErrorCode);
        Assert.Equal(reason, failure.Error);
        Assert.Equal(1, fixture.Command.Calls);
        Assert.Equal(budget, await File.ReadAllTextAsync(budgetPath));
    }

    [Theory]
    [InlineData("budget")]
    [InlineData("limit")]
    [InlineData("profile")]
    [InlineData("review-marker")]
    [InlineData("source")]
    public async Task Resume_never_reinitializes_missing_budget_or_accepts_changed_frozen_source(string mutation)
    {
        using var fixture = new Fixture();
        await fixture.SeedAsync();
        var job = new SnapshotPreparation(TimeProvider.System, fixture.Command);
        await job.RunAsync(fixture.Options, default);
        var budget = Path.Combine(fixture.Job, "call-budget.json");
        if (mutation == "budget") File.Delete(budget);
        else if (mutation == "limit") await File.WriteAllTextAsync(budget, """{"Limit":200,"Calls":0}""");
        else if (mutation == "profile") File.Delete(Path.Combine(fixture.Job, "home", "settings.json"));
        else if (mutation == "review-marker") await File.WriteAllTextAsync(Path.Combine(fixture.Job, "review-incomplete.json"), "{}");
        else await File.AppendAllTextAsync(Path.Combine(fixture.Job, "news-archive.json"), "\n");
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            job.RunAsync(fixture.Options with { Resume = true }, default));
        Assert.Equal(1, fixture.Command.Calls);
        if (mutation == "budget") Assert.False(File.Exists(budget));
    }

    [Fact]
    public async Task Provider_failure_stops_the_job_without_spending_the_entire_snapshot_allowance()
    {
        using var fixture = new Fixture();
        await fixture.SeedAsync();
        fixture.Command.Fail = true;
        var report = await new SnapshotPreparation(TimeProvider.System, fixture.Command).RunAsync(fixture.Options, default);
        Assert.Equal("stopped", report.Status);
        Assert.Equal(0, report.Ready);
        Assert.Equal(1, report.Calls);
        Assert.Equal(3, report.Failed);
        Assert.Contains("EDITORIAL_COPILOT_FAILED", report.LastError);
        Assert.Equal("{}", await File.ReadAllTextAsync(Path.Combine(fixture.Source, "editorial-cache.json")));
    }

    [Fact]
    public async Task An_old_collection_is_not_relabelled_recent_or_sent_to_the_model()
    {
        using var fixture = new Fixture();
        await fixture.SeedAsync(DateTimeOffset.UtcNow.AddHours(-1));
        await Assert.ThrowsAsync<InvalidOperationException>(() =>
            new SnapshotPreparation(TimeProvider.System, fixture.Command).RunAsync(fixture.Options, default));
        Assert.Equal(0, fixture.Command.Calls);
        Assert.False(File.Exists(Path.Combine(fixture.Job, "call-budget.json")));
    }

    private sealed class Fixture : IDisposable
    {
        private readonly string root = Path.Combine(Directory.GetCurrentDirectory(), ".local",
            "snapshot-tests-" + Guid.NewGuid().ToString("N"));
        public string Source => Path.Combine(root, "active");
        public string Home => Path.Combine(root, "home");
        public string Job => Path.Combine(root, "job");
        public Command Command { get; } = new();
        public SnapshotJobOptions Options => new(Job, Source, Home, Environment.ProcessPath!, "isolated-test");

        public async Task SeedAsync(DateTimeOffset? received = null)
        {
            Directory.CreateDirectory(Source);
            Directory.CreateDirectory(Home);
            foreach (var file in new[] { "config.json", "settings.json", "mcp-config.json" })
                await File.WriteAllTextAsync(Path.Combine(Home, file), "{}");
            await File.WriteAllTextAsync(Path.Combine(Home, "call-budget.json"), """{"Calls":6,"Limit":6}""");
            await File.WriteAllTextAsync(Path.Combine(Source, "editorial-cache.json"), "{}");
            var now = received ?? DateTimeOffset.UtcNow;
            using var archive = new JsonStoryArchive(Path.Combine(Source, "news-archive.json"));
            var articles = Enumerable.Range(1, 3).Select(number => new SourceArticle(
                "Isolated India batch test " + number, new Uri("https://www.livemint.com/test-snapshot-" + number), now)
            {
                Publisher = "Mint",
                FeedUrl = new("https://www.livemint.com/rss/companies"),
                Excerpt = "The isolated Indian company shared test results number " + number + "."
            }).ToArray();
            await archive.SaveAsync(new(articles, now, 0), default);
        }

        public void Dispose() => Directory.Delete(root, recursive: true);
    }

    private sealed class Command : ICopilotCommand
    {
        public int Calls { get; private set; }
        public bool Fail { get; set; }
        public Task<CopilotCommandResult> RunAsync(ProcessStartInfo start, CancellationToken token)
        {
            Calls++;
            if (Fail) return Task.FromResult(new CopilotCommandResult(1, "", "Isolated provider failure."));
            var prompt = start.ArgumentList[^1];
            const string marker = "\nCONTEXT_JSON:\n";
            using var input = JsonDocument.Parse(prompt[(prompt.IndexOf(marker, StringComparison.Ordinal) + marker.Length)..]);
            var results = input.RootElement.GetProperty("stories").EnumerateArray().Select(story =>
            {
                var quote = story.GetProperty("source").GetProperty("Excerpt").GetString()!;
                var unknown = new NarrativeBeat("This is not established by the isolated source.", "unknown", []);
                var draft = new NarrativeDraft(new(quote, "reported", [quote]), unknown, unknown, unknown, [],
                    [new("An isolated test update.", "reported", [quote]),
                        new("An isolated Indian company shared its test results.", "reported", [quote]),
                        new("These are synthetic inputs inside an automated test.", "explanation", [quote])],
                    [new("The isolated company shared results.", "reported", [quote]),
                        new("A report card is a comparison for sharing results.", "explanation", [quote])]);
                return new { id = story.GetProperty("id").GetString(), draft };
            }).ToArray();
            var content = JsonSerializer.Serialize(new { results }, new JsonSerializerOptions(JsonSerializerDefaults.Web));
            var output = JsonSerializer.Serialize(new
            {
                type = "assistant.message",
                data = new { content, toolRequests = Array.Empty<object>(), phase = "final_answer" }
            }) + "\n" + """{"type":"assistant.turn_end","data":{}}""" + "\n" + """{"type":"result","exitCode":0}""";
            return Task.FromResult(new CopilotCommandResult(0, output, ""));
        }
    }
}
