using System.Security.Cryptography;
using System.Text.Json;
using MarketTea.Application;
using MarketTea.Domain;
using MarketTea.Infrastructure;

namespace MarketTea.Preparation;

public sealed record SnapshotJobOptions(string JobPath, string SourceDataPath, string ExistingHome,
    string Executable, string Revision, bool Resume = false, bool InspectOnly = false);
public sealed record SnapshotJobManifest(string JobId, DateTimeOffset CreatedAt, DateTimeOffset SourceReceivedAt,
    string SourceDataPath, string ArchiveHash, string SeedCacheHash, string Executable, string Revision,
    int StoryCount, int MaxCalls);
public sealed record SnapshotStoryResult(string Url, string Key, string Status, string? ErrorCode, string? Error,
    string? CacheKey = null);
public sealed record SnapshotJobReport(string JobId, DateTimeOffset ObservedAt, string Status, int Calls,
    int Limit, int Ready, int Pending, int Failed, string? LastError, SnapshotStoryResult[] Stories);

public sealed class SnapshotPreparation(TimeProvider clock, ICopilotCommand command)
{
    private sealed record Budget(int Limit, int Calls);
    private sealed record Attempt(int Count, DateTimeOffset At, bool HasDraft, string? ErrorCode, string? Error);

    public async Task<SnapshotJobReport> RunAsync(SnapshotJobOptions options, CancellationToken token)
    {
        if (options.InspectOnly && !options.Resume)
            throw new InvalidOperationException("Inspection requires an existing frozen job and --resume.");
        var job = Path.GetFullPath(options.JobPath);
        var source = Path.GetFullPath(options.SourceDataPath);
        if (string.Equals(job, source, StringComparison.OrdinalIgnoreCase)
            || job.StartsWith(source + Path.DirectorySeparatorChar, StringComparison.OrdinalIgnoreCase))
            throw new InvalidOperationException("The job must be isolated from the active API data directory.");
        Directory.CreateDirectory(job);
        using var ownership = new FileStream(Path.Combine(job, "job.lock"), FileMode.OpenOrCreate,
            FileAccess.ReadWrite, FileShare.None);
        if (File.Exists(Path.Combine(job, "review-incomplete.json")))
            throw new InvalidOperationException("An interrupted editorial review requires recovery before preparation can resume.");
        var manifestPath = Path.Combine(job, "manifest.json");
        var archivePath = Path.Combine(job, "news-archive.json");
        var cachePath = Path.Combine(job, "editorial-cache.json");
        var seedPath = Path.Combine(job, "seed-cache.json");
        var budgetPath = Path.Combine(job, "call-budget.json");
        var home = Path.Combine(job, "home");
        SnapshotJobManifest manifest;
        if (options.Resume)
        {
            manifest = await AtomicJson.ReadAsync<SnapshotJobManifest>(manifestPath, 16_000, token);
            if (manifest.SourceDataPath != source || manifest.Executable != options.Executable
                || manifest.Revision != options.Revision || manifest.ArchiveHash != Hash(archivePath)
                || manifest.SeedCacheHash != Hash(seedPath) || !File.Exists(cachePath) || !File.Exists(budgetPath))
                throw new InvalidOperationException("Resume identity/files differ from the frozen job. Nothing was reset.");
        }
        else
        {
            if (Directory.EnumerateFileSystemEntries(job).Any(path => Path.GetFileName(path) != "job.lock"))
                throw new InvalidOperationException("A new job requires an empty directory; use --resume for an existing job.");
            var collected = await AtomicJson.ReadAsync<Dictionary<string, ArchivedStory>>(
                Path.Combine(source, "news-archive.json"), 5_000_000, token);
            var latest = collected.Values.MaxBy(story => story.ReceivedAt)?.ReceivedAt
                ?? throw new InvalidOperationException("No collected stories are available.");
            if (latest > clock.GetUtcNow().AddMinutes(1) || clock.GetUtcNow() - latest > TimeSpan.FromMinutes(5))
                throw new InvalidOperationException("The source snapshot is not recently collected. Its timestamp was not refreshed.");
            var snapshot = collected.Where(pair => pair.Value.ReceivedAt == latest
                && IndianMarketScope.Matches(pair.Value.Article.Title, pair.Value.Article.Excerpt))
                .ToDictionary(pair => pair.Key, pair => pair.Value, StringComparer.Ordinal);
            if (snapshot.Count is < 1 or > 200)
                throw new InvalidOperationException("A job requires 1-200 collected Indian-market stories; nothing was truncated.");
            await AtomicJson.WriteAsync(archivePath, snapshot, token, 5_000_000);
            File.Copy(Path.Combine(source, "editorial-cache.json"), seedPath, overwrite: false);
            File.Copy(seedPath, cachePath, overwrite: false);
            manifest = new(Guid.NewGuid().ToString("N"), clock.GetUtcNow(), latest, source,
                Hash(archivePath), Hash(seedPath), options.Executable, options.Revision, snapshot.Count, snapshot.Count);
            await AtomicJson.WriteAsync(manifestPath, manifest, token, 16_000);
            await AtomicJson.WriteAsync(budgetPath, new Budget(manifest.MaxCalls, 0), token, 1024);
            Directory.CreateDirectory(home);
            foreach (var file in new[] { "config.json", "settings.json", "mcp-config.json" })
                File.Copy(Path.Combine(options.ExistingHome, file), Path.Combine(home, file), overwrite: false);
        }
        var frozen = await AtomicJson.ReadAsync<Dictionary<string, ArchivedStory>>(archivePath, 5_000_000, token);
        if (frozen.Count != manifest.StoryCount || manifest.MaxCalls != manifest.StoryCount)
            throw new InvalidOperationException("The manifest and frozen source collection disagree.");
        if (new[] { "config.json", "settings.json", "mcp-config.json" }
            .Any(file => !File.Exists(Path.Combine(home, file))))
            throw new InvalidOperationException("The isolated profile is incomplete. It was not replaced by a global profile.");
        var allowance = await AtomicJson.ReadAsync<Budget>(budgetPath, 1024, token);
        if (allowance.Limit != manifest.MaxCalls || allowance.Calls < 0 || allowance.Calls > allowance.Limit)
            throw new InvalidOperationException("The budget differs from this job's finite allowance. Nothing was reset.");
        using var archive = new JsonStoryArchive(archivePath);
        using var cache = new JsonEditorialCache(cachePath);
        var writerOptions = new CopilotEditorialOptions(options.Executable, home, options.Revision,
            MaxCallsPerRun: manifest.MaxCalls, BudgetPath: budgetPath);
        using var client = new CopilotJsonClient(writerOptions, command);
        var batchesPath = Path.Combine(job, "batches");
        using var batches = new CopilotBatchStore(batchesPath, 8, clock);
        using var writer = new CopilotEditorialWriter(writerOptions, command, client, batches);
        using var editorial = new StoryEditorial(archive, writer, cache, clock);
        var stories = new Dictionary<string, SnapshotStoryResult>(StringComparer.Ordinal);
        var remaining = new Dictionary<string, SourceArticle>(StringComparer.Ordinal);
        foreach (var (url, stored) in frozen)
        {
            var existing = await editorial.ReadAsync(url, false, token);
            var ready = existing?.Editorial is { } entry && editorial.Matches(stored.Article, entry);
            stories[url] = new(url, editorial.KeyFor(stored.Article), ready ? "ready" : "pending", null, null,
                ready ? existing!.Editorial!.Key : null);
            if (!ready) remaining.Add(url, stored.Article);
        }
        var status = options.InspectOnly ? "inspected" : "running";
        string? lastError = null;
        async Task<SnapshotJobReport> SaveReportAsync()
        {
            var budget = await AtomicJson.ReadAsync<Budget>(budgetPath, 1024, CancellationToken.None);
            var report = new SnapshotJobReport(manifest.JobId, clock.GetUtcNow(), status, budget.Calls, budget.Limit,
                stories.Values.Count(story => story.Status == "ready"),
                stories.Values.Count(story => story.Status == "pending"),
                stories.Values.Count(story => story.Status == "failed"), lastError, [.. stories.Values]);
            await AtomicJson.WriteAsync(Path.Combine(job, options.InspectOnly ? "inspection.json" : "report.json"),
                report, CancellationToken.None, 1_000_000);
            Console.WriteLine($"{report.ObservedAt:O} {status}: {report.Ready}/{stories.Count} ready; {report.Pending} pending; {report.Failed} failed; calls {report.Calls}/{report.Limit}");
            return report;
        }
        var initial = await SaveReportAsync();
        if (options.InspectOnly) return initial;
        while (remaining.Count > 0)
        {
            token.ThrowIfCancellationRequested();
            var attempts = await ReadAttemptsAsync(batchesPath, token);
            foreach (var article in remaining.Values)
            {
                if (attempts.TryGetValue(editorial.KeyFor(article), out var attempt)
                    && !attempt.HasDraft && attempt.Count >= 3)
                    stories[article.Url.AbsoluteUri] = stories[article.Url.AbsoluteUri] with
                    {
                        Status = "failed",
                        ErrorCode = attempt.ErrorCode ?? "EDITORIAL_ATTEMPTS_EXHAUSTED",
                        Error = attempt.Error ?? "The retained three-attempt limit is exhausted; no retry history was reset."
                    };
            }
            var retryable = remaining.Values.Where(article => !attempts.TryGetValue(editorial.KeyFor(article), out var attempt)
                || attempt.HasDraft || attempt.Count < 3).ToArray();
            if (retryable.Length == 0) break;
            var next = retryable.Min(article => attempts.TryGetValue(editorial.KeyFor(article), out var attempt)
                && !attempt.HasDraft ? attempt.At.AddMinutes(2 * attempt.Count) : DateTimeOffset.MinValue);
            if (next > clock.GetUtcNow())
            {
                await Task.Delay(next - clock.GetUtcNow(), clock, token);
                continue;
            }
            IReadOnlyList<EditorialPreparationResult> results;
            try { results = await editorial.PrepareBatchAsync(retryable, token); }
            catch (EditorialException error)
            {
                await CaptureBatchAsync(batchesPath, token);
                lastError = $"{error.Code}: {error.Message}";
                status = error.Code == "EDITORIAL_RUN_LIMIT" ? "budget-exhausted" : "stopped";
                break;
            }
            await CaptureBatchAsync(batchesPath, token);
            foreach (var result in results)
            {
                var url = result.Article.Url.AbsoluteUri;
                if (result.State?.Editorial is { } entry && editorial.Matches(result.Article, entry))
                {
                    stories[url] = stories[url] with { Status = "ready", ErrorCode = null, Error = null, CacheKey = entry.Key };
                    remaining.Remove(url);
                }
                else if (result.Error is { } error)
                {
                    stories[url] = stories[url] with { Status = "failed", ErrorCode = error.Code, Error = error.Message };
                    if (error.Code == "EDITORIAL_INSUFFICIENT_SOURCE") remaining.Remove(url);
                    if (error.Code is "EDITORIAL_COPILOT_FAILED" or "EDITORIAL_STORAGE_ERROR"
                        or "EDITORIAL_PROVIDER_UNAVAILABLE")
                    {
                        status = "stopped";
                        lastError = $"{error.Code}: {error.Message}";
                    }
                }
            }
            await SaveReportAsync();
            if (status == "stopped") break;
            if (results.Count == 0) await Task.Delay(TimeSpan.FromSeconds(5), clock, token);
        }
        if (status == "running") status = stories.Values.All(story => story.Status == "ready") ? "complete" : "partial";
        return await SaveReportAsync();
    }

    private static async Task<Dictionary<string, Attempt>> ReadAttemptsAsync(string batches, CancellationToken token)
    {
        var path = Path.Combine(batches, "state.json");
        if (!File.Exists(path)) return new(StringComparer.Ordinal);
        using var document = JsonDocument.Parse(await File.ReadAllTextAsync(path, token));
        return document.RootElement.GetProperty("Entries").EnumerateObject().ToDictionary(pair => pair.Name,
            pair => new Attempt(pair.Value.GetProperty("Attempts").GetInt32(),
                pair.Value.GetProperty("TriedAt").GetDateTimeOffset(),
                pair.Value.GetProperty("Draft").ValueKind != JsonValueKind.Null,
                pair.Value.GetProperty("ErrorCode").GetString(),
                pair.Value.GetProperty("Error").GetString()), StringComparer.Ordinal);
    }

    private static async Task CaptureBatchAsync(string batches, CancellationToken token)
    {
        var inputPath = Path.Combine(batches, "input.json");
        if (!File.Exists(inputPath)) return;
        using var input = JsonDocument.Parse(await File.ReadAllTextAsync(inputPath, token));
        var id = input.RootElement.GetProperty("BatchId").GetString()!;
        if (!Guid.TryParseExact(id, "N", out _)) throw new JsonException("Invalid batch ID.");
        var destination = Path.Combine(batches, id);
        Directory.CreateDirectory(destination);
        foreach (var file in new[] { "input.json", "output.json", "state.json" })
        {
            var path = Path.Combine(batches, file);
            if (!File.Exists(path)) continue;
            if (file == "output.json")
            {
                using var output = JsonDocument.Parse(await File.ReadAllTextAsync(path, token));
                if (output.RootElement.GetProperty("BatchId").GetString() != id) continue;
            }
            var target = Path.Combine(destination, file);
            if (!File.Exists(target)) File.Copy(path, target);
        }
    }

    private static string Hash(string path) => Convert.ToHexStringLower(SHA256.HashData(File.ReadAllBytes(path)));
}
