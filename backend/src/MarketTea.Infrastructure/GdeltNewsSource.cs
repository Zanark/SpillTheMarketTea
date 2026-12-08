using System.Globalization;
using System.Net;
using System.Text.Json;
using System.Text.Json.Serialization;
using MarketTea.Application;
using MarketTea.Domain;

namespace MarketTea.Infrastructure;

public sealed class GdeltNewsSource(HttpClient client, TimeProvider clock) : INewsSource
{
    public const string Query = "(India OR NSE OR RBI) (economy OR stocks OR inflation OR earnings) sourcelang:english";
    public static readonly Uri Endpoint = new("https://api.gdeltproject.org/api/v2/doc/doc?query="
        + Uri.EscapeDataString(Query) + "&mode=artlist&format=json&maxrecords=60&timespan=24h&sort=datedesc");

    public async Task<NewsSnapshot> FetchAsync(CancellationToken cancellationToken)
    {
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        deadline.CancelAfter(client.Timeout);
        var sourceToken = deadline.Token;
        try
        {
            using var response = await client.GetAsync(Endpoint, HttpCompletionOption.ResponseHeadersRead, sourceToken);
            if (response.StatusCode == HttpStatusCode.TooManyRequests)
                throw new SourceUnavailableException("SOURCE_RATE_LIMITED", "GDELT is rate-limiting requests. Wait before refreshing.");
            if (!response.IsSuccessStatusCode)
                throw new SourceUnavailableException("SOURCE_HTTP_ERROR",
                    $"GDELT returned HTTP {((int)response.StatusCode).ToString(CultureInfo.InvariantCulture)}.");
            const int limit = 1_000_000;
            if (response.Content.Headers.ContentLength > limit)
                throw new SourceUnavailableException("SOURCE_RESPONSE_TOO_LARGE", "GDELT response exceeded the size limit.");
            await using var stream = await response.Content.ReadAsStreamAsync(sourceToken);
            using var buffer = new MemoryStream();
            var chunk = new byte[8192];
            int count;
            while ((count = await stream.ReadAsync(chunk, sourceToken)) > 0)
            {
                if (buffer.Length + count > limit)
                    throw new SourceUnavailableException("SOURCE_RESPONSE_TOO_LARGE", "GDELT response exceeded the size limit.");
                buffer.Write(chunk, 0, count);
            }
            buffer.Position = 0;
            var payload = await JsonSerializer.DeserializeAsync<Payload>(buffer, cancellationToken: sourceToken);
            if (payload?.Articles is null || payload.Articles.Length > 250)
                throw new SourceUnavailableException("SOURCE_INVALID_SCHEMA", "GDELT returned an unexpected schema.");
            var now = clock.GetUtcNow();
            var articles = new List<SourceArticle>();
            var urls = new HashSet<string>(StringComparer.Ordinal);
            var skipped = 0;
            foreach (var row in payload.Articles)
            {
                if (row is null || !SourceArticle.TryCreate(row.Title, row.Url, row.SeenDate, row.Language, now, out var article))
                {
                    skipped++;
                    continue;
                }
                if (urls.Add(article!.Url.AbsoluteUri))
                    articles.Add(article);
            }
            if (payload.Articles.Length > 0 && articles.Count == 0)
                throw new SourceUnavailableException("SOURCE_NO_VALID_RECORDS", "No returned records passed source and timestamp validation.");
            return new NewsSnapshot(articles.OrderByDescending(article => article.FirstSeenAt).ToArray(), now, skipped);
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            throw new SourceUnavailableException("SOURCE_TIMEOUT", "The GDELT request timed out. No substitute observations were generated.");
        }
        catch (HttpRequestException)
        {
            throw new SourceUnavailableException("SOURCE_NETWORK_ERROR", "GDELT could not be reached. No substitute observations were generated.");
        }
        catch (JsonException)
        {
            throw new SourceUnavailableException("SOURCE_INVALID_JSON", "GDELT returned invalid JSON. No substitute observations were generated.");
        }
    }

    private sealed record Payload([property: JsonPropertyName("articles")] Row?[]? Articles);
    private sealed record Row(
        [property: JsonPropertyName("title")] string? Title,
        [property: JsonPropertyName("url")] string? Url,
        [property: JsonPropertyName("seendate")] string? SeenDate,
        [property: JsonPropertyName("language")] string? Language);
}
