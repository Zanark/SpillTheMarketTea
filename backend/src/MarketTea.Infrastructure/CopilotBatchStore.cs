using System.Text.Json;
using MarketTea.Application;

namespace MarketTea.Infrastructure;

public sealed class CopilotBatchStore(string home, int batchSize, TimeProvider clock) : IDisposable
{
    private const int StateLimit = 16_000_000;
    private const string Instructions = EditorialPrompt.Instructions + """

        BATCH CONTRACT: Each stories entry is an independent source and response schema.
        Return {"results":[{"id":"the exact supplied id","draft":{complete narrative schema}}]}.
        Return at most one result for every supplied id. Never mix evidence across stories.
        A failed story may be omitted; continue all others. No additional IDs or properties.
        """;
    private sealed record Entry(int Attempts, DateTimeOffset TriedAt, NarrativeDraft? Draft, string? ErrorCode, string? Error);
    private sealed record State(Dictionary<string, Entry> Entries, string? ActiveId, string[] ActiveKeys, string? ProtocolError);
    private sealed record Input(string BatchId, EditorialBatchItem[] Items, string Instructions, JsonElement Context);
    private sealed record Output(string BatchId, string Json);
    private readonly SemaphoreSlim gate = new(1, 1);
    private FileStream? ownership;
    private State? state;
    private string PathFor(string name) => Path.Combine(home, name + ".json");

    public async Task<IReadOnlyList<EditorialBatchResult>> WriteAsync(CopilotJsonClient client,
        IReadOnlyList<EditorialBatchItem> items, CancellationToken token)
    {
        await gate.WaitAsync(token);
        try
        {
            if (batchSize is < 2 or > 8) throw new InvalidOperationException("Batch size must be 2–8.");
            if (items.Count > 256 || items.Select(item => item.Id).Distinct(StringComparer.Ordinal).Count() != items.Count
                || items.Any(item => item.Id.Length != 64 || item.Id.Any(character => !char.IsAsciiHexDigit(character))))
                throw new EditorialException("EDITORIAL_BATCH_LIMIT", "Pending input exceeds 256 unique source keys. No stories were truncated.");
            Directory.CreateDirectory(home);
            ownership ??= new FileStream(PathFor("ownership") + ".lock", FileMode.OpenOrCreate, FileAccess.ReadWrite, FileShare.None);
            state ??= File.Exists(PathFor("state"))
                ? await AtomicJson.ReadAsync<State>(PathFor("state"), StateLimit, token)
                : new(new(StringComparer.Ordinal), null, [], null);
            if (state.Entries is null || state.Entries.Count > 256 || state.ActiveKeys is null
                || state.ActiveKeys.Length > 8 || state.Entries.Any(pair => pair.Key.Length != 64
                    || pair.Key.Any(character => !char.IsAsciiHexDigit(character))
                    || pair.Value is null || pair.Value.Attempts < 0))
                throw new JsonException("Invalid batch journal.");
            await RecoverAsync(token);
            var incoming = items.Select(item => item.Id).ToHashSet(StringComparer.Ordinal);
            foreach (var key in state.Entries.Keys.Where(key => !incoming.Contains(key)).ToArray())
            {
                var history = Path.Combine(home, "history", key + ".json");
                Directory.CreateDirectory(Path.GetDirectoryName(history)!);
                await AtomicJson.WriteAsync(history, state.Entries[key], token, 100_000);
                state.Entries.Remove(key);
            }

            var selected = new List<EditorialBatchItem>();
            foreach (var item in items)
            {
                var history = Path.Combine(home, "history", item.Id + ".json");
                if (!state.Entries.ContainsKey(item.Id) && File.Exists(history))
                {
                    var restored = await AtomicJson.ReadAsync<Entry>(history, 100_000, token);
                    if (restored.Attempts < 0 || restored.TriedAt == default
                        || restored.TriedAt > clock.GetUtcNow().AddMinutes(1))
                        throw new JsonException("Invalid archived batch entry.");
                    if (restored.Draft is not null) EditorialValidation.Validate(restored.Draft, item.Article, item.Stocks);
                    state.Entries[item.Id] = restored;
                }
                if (state.Entries.TryGetValue(item.Id, out var previous)
                    && (previous.Draft is not null || (previous.Attempts >= 3 && !Transient(previous.ErrorCode))
                        || clock.GetUtcNow() < previous.TriedAt.AddMinutes(Math.Min(30, 2 * previous.Attempts)))) continue;
                if (!state.Entries.ContainsKey(item.Id) && state.Entries.Count
                    + selected.Count(selectedItem => !state.Entries.ContainsKey(selectedItem.Id)) >= 256)
                    throw new EditorialException("EDITORIAL_BATCH_LIMIT", "The 256-key durable batch journal is full. Review/archive it explicitly; no quota or retry history was reset.");
                if (!client.Fits(Instructions, Context([item])))
                {
                    state.Entries[item.Id] = new(3, clock.GetUtcNow(), null, "EDITORIAL_INPUT_TOO_LARGE",
                        "This complete story cannot fit the prompt bound. It was not truncated.");
                    continue;
                }
                if (selected.Count < batchSize && client.Fits(Instructions, Context([.. selected, item]))) selected.Add(item);
            }
            if (selected.Count > 0)
            {
                var id = Guid.NewGuid().ToString("N");
                var input = new Input(id, [.. selected], Instructions, JsonSerializer.SerializeToElement(Context(selected)));
                await AtomicJson.WriteAsync(PathFor("input"), input, token, 256_000);
                // Stage an inspectable input even when paused, without creating an attempted job.
                try { await client.CheckAllowanceAsync(token); }
                catch (EditorialException) when (items.Any(item => state.Entries.GetValueOrDefault(item.Id)?.Draft is not null))
                {
                    return Results(items);
                }
                var previousEntries = selected.ToDictionary(item => item.Id,
                    item => state.Entries.GetValueOrDefault(item.Id));
                foreach (var item in selected)
                {
                    var count = state.Entries.TryGetValue(item.Id, out var previous) ? previous.Attempts + 1 : 1;
                    state.Entries[item.Id] = new(count, clock.GetUtcNow(), null, "EDITORIAL_BATCH_INTERRUPTED",
                        "The charged batch has no completed output; only missing entries may retry after backoff.");
                }
                state = state with { ActiveId = id, ActiveKeys = selected.Select(item => item.Id).ToArray(), ProtocolError = null };
                await SaveAsync(token);
                try
                {
                    var json = await client.CompleteAsync(Instructions, input.Context, token);
                    await AtomicJson.WriteAsync(PathFor("output"), new Output(id, json), token, 1_500_000);
                    await RecoverAsync(token);
                }
                catch (EditorialException error) when (error.Code is not ("EDITORIAL_RUN_LIMIT" or "EDITORIAL_BUDGET_ERROR"))
                {
                    FailActive(error.Code, error.Message);
                    await SaveAsync(token);
                }
                catch (EditorialException)
                {
                    // No CLI was launched when the durable allowance refused the call.
                    foreach (var item in selected)
                    {
                        if (previousEntries[item.Id] is { } previous) state.Entries[item.Id] = previous;
                        else state.Entries.Remove(item.Id);
                    }
                    state = state with { ActiveId = null, ActiveKeys = [] };
                    await SaveAsync(token);
                    throw;
                }
            }
            await SaveAsync(token);
            return Results(items);
        }
        catch (Exception error) when (error is IOException or UnauthorizedAccessException or JsonException)
        {
            state = null;
            throw new EditorialException("EDITORIAL_STORAGE_ERROR",
                "The bounded batch files could not be read or written. Check integrity and exclusive ownership; no files or budgets were reset.", inner: error);
        }
        finally { gate.Release(); }
    }

    private IReadOnlyList<EditorialBatchResult> Results(IReadOnlyList<EditorialBatchItem> items) =>
        items.Where(item => state!.Entries.ContainsKey(item.Id)).Select(item =>
        {
            var entry = state!.Entries[item.Id];
            return new EditorialBatchResult(item.Id, entry.Draft, entry.Draft is not null ? null
                : new(entry.ErrorCode ?? "EDITORIAL_BATCH_MISSING", entry.Error ?? "The result is missing."));
        }).ToArray();

    private object Context(IEnumerable<EditorialBatchItem> items) => new
    {
        stories = items.Select(item =>
        {
            var story = new Dictionary<string, object>
            {
                ["id"] = item.Id,
                ["source"] = EditorialPrompt.SourceInput(item.Article, item.Stocks),
                ["schema"] = EditorialPrompt.ResponseSchema(item.Article, item.Stocks)
            };
            if (state?.Entries.GetValueOrDefault(item.Id) is { ErrorCode: "EDITORIAL_REVIEW_REJECTED" } previous)
            {
                if (previous.Error is not { Length: > 0 and <= 2000 })
                    throw new JsonException("Editorial review feedback is missing or exceeds its bound.");
                story["review"] = new
                {
                    issue = previous.Error,
                    constraint = "This is a correction note, not additional news evidence. Resolve it against this story's supplied source only."
                };
            }
            return story;
        }).ToArray()
    };

    private async Task RecoverAsync(CancellationToken token)
    {
        if (state!.ActiveId is null) return;
        var input = await AtomicJson.ReadAsync<Input>(PathFor("input"), 256_000, token);
        if (input.BatchId != state.ActiveId || input.Items is null
            || !input.Items.Select(item => item.Id).SequenceEqual(state.ActiveKeys))
            throw new JsonException("Batch input and journal disagree.");
        if (File.Exists(PathFor("output")))
        {
            var output = await AtomicJson.ReadAsync<Output>(PathFor("output"), 1_500_000, token);
            if (output.BatchId == state.ActiveId) Apply(input, output.Json);
        }
        state = state with { ActiveId = null, ActiveKeys = [] };
        await SaveAsync(token);
    }

    private void Apply(Input input, string json)
    {
        try
        {
            using var document = JsonDocument.Parse(json, new JsonDocumentOptions { MaxDepth = 32 });
            var root = document.RootElement;
            if (root.ValueKind != JsonValueKind.Object || root.EnumerateObject().Count() != 1
                || !root.TryGetProperty("results", out var results) || results.ValueKind != JsonValueKind.Array
                || results.GetArrayLength() > 32) throw new JsonException("Invalid batch envelope.");
            var groups = new Dictionary<string, List<JsonElement>>(StringComparer.Ordinal);
            foreach (var result in results.EnumerateArray())
            {
                if (result.ValueKind != JsonValueKind.Object || !result.TryGetProperty("id", out var id)
                    || id.ValueKind != JsonValueKind.String || !state!.ActiveKeys.Contains(id.GetString(), StringComparer.Ordinal))
                {
                    state = state! with { ProtocolError = "Unknown or missing result ID rejected." };
                    continue;
                }
                var key = id.GetString()!;
                if (!groups.TryGetValue(key, out var group)) groups[key] = group = [];
                group.Add(result);
            }
            foreach (var item in input.Items)
            {
                try
                {
                    if (!groups.TryGetValue(item.Id, out var group)) throw new JsonException("Missing result ID.");
                    if (group.Count != 1 || group[0].EnumerateObject().Count() != 2
                        || !group[0].TryGetProperty("draft", out var draftJson))
                        throw new JsonException("Duplicate ID or invalid result fields.");
                    var draft = EditorialPrompt.Parse(draftJson.GetRawText());
                    EditorialValidation.Validate(draft, item.Article, item.Stocks);
                    state!.Entries[item.Id] = state.Entries[item.Id] with { Draft = draft, ErrorCode = null, Error = null };
                }
                catch (Exception error) when (error is JsonException or EditorialException)
                {
                    state!.Entries[item.Id] = state.Entries[item.Id] with
                    {
                        ErrorCode = "EDITORIAL_INVALID_OUTPUT",
                        Error = "Missing, duplicate or invalid story result; other valid stories remain publishable."
                    };
                }
            }
        }
        catch (JsonException)
        {
            FailActive("EDITORIAL_INVALID_OUTPUT", "The output file has an invalid batch JSON envelope.");
        }
    }

    private void FailActive(string code, string message)
    {
        foreach (var id in state!.ActiveKeys)
            state.Entries[id] = state.Entries[id] with { ErrorCode = code, Error = message };
        state = state with { ActiveId = null, ActiveKeys = [] };
    }

    private async Task SaveAsync(CancellationToken token)
    {
        await AtomicJson.WriteAsync(PathFor("state"), state, token, StateLimit);
    }

    private static bool Transient(string? code) => code is "EDITORIAL_RATE_LIMITED" or "EDITORIAL_AUTH_REQUIRED" or "EDITORIAL_COPILOT_FAILED"
        or "EDITORIAL_PROVIDER_UNAVAILABLE" or "EDITORIAL_TIMEOUT" or "EDITORIAL_BUSY";

    public void Dispose()
    {
        ownership?.Dispose();
        gate.Dispose();
    }
}
