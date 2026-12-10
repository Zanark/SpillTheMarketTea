using System.Globalization;
using System.Net;
using System.Text.RegularExpressions;
using System.Xml;
using System.Xml.Linq;
using MarketTea.Application;
using MarketTea.Domain;

namespace MarketTea.Infrastructure;

public sealed class RssFeedCache : IDisposable
{
    internal SemaphoreSlim Gate { get; } = new(1, 1);
    internal NewsSnapshot? Snapshot { get; set; }
    public void Dispose() => Gate.Dispose();
}

public sealed record RssFeedDefinition(string Name, Uri Url, string Publisher);

public sealed class RssNewsSource(HttpClient client, TimeProvider clock, RssFeedCache cache) : INewsSource
{
    public const string SourceName = "Mint + BusinessLine RSS";
    public const string Status = "publisher-rss-personal-use-not-realtime";
    public static readonly Uri SourcePage = new("https://github.com/Zanark/SpillTheMarketTea/blob/design/swipe-reader/docs/chapters/06-rss-sources.md");
    public static readonly IReadOnlyList<RssFeedDefinition> Feeds =
    [
        new("Mint Markets", new("https://www.livemint.com/rss/markets"), "Mint"),
        new("Mint Companies", new("https://www.livemint.com/rss/companies"), "Mint"),
        new("Mint Economy", new("https://www.livemint.com/rss/economy"), "Mint"),
        new("BusinessLine Markets", new("https://www.thehindubusinessline.com/markets/feeder/default.rss"), "BusinessLine"),
        new("BusinessLine Companies", new("https://www.thehindubusinessline.com/companies/feeder/default.rss"), "BusinessLine"),
        new("BusinessLine Economy", new("https://www.thehindubusinessline.com/economy/feeder/default.rss"), "BusinessLine"),
        new("Mint Money", new("https://www.livemint.com/rss/money"), "Mint"),
        new("Mint Industry", new("https://www.livemint.com/rss/industry"), "Mint"),
        new("Mint Technology", new("https://www.livemint.com/rss/technology"), "Mint"),
        new("Mint AI", new("https://www.livemint.com/rss/AI"), "Mint"),
        new("Mint News", new("https://www.livemint.com/rss/news"), "Mint")
    ];

    public async Task<NewsSnapshot> FetchAsync(CancellationToken cancellationToken)
    {
        await cache.Gate.WaitAsync(cancellationToken);
        try
        {
            if (cache.Snapshot is { } previous && clock.GetUtcNow() - previous.ReceivedAt < TimeSpan.FromMinutes(1))
                return previous;
            var results = await Task.WhenAll(Feeds.Select(feed => ReadAsync(feed, cancellationToken)));
            var available = results.Where(result => result.Receipt.Status == "ok").ToArray();
            if (available.Length == 0)
                throw new SourceUnavailableException("RSS_SOURCES_UNAVAILABLE",
                    "The publisher feeds could not be read. " + string.Join(" ", results.Select(result => result.Receipt.Error)));
            var articles = available.SelectMany(result => result.Articles)
                .GroupBy(article => article.Url.AbsoluteUri, StringComparer.Ordinal)
                .Select(group => group.First() with { FeedUrls = group.Select(article => article.FeedUrl!).Distinct().ToArray() })
                .OrderByDescending(article => article.PublishedAt).Take(200).ToArray();
            cache.Snapshot = new NewsSnapshot(articles, clock.GetUtcNow(), available.Sum(result => result.Skipped))
            {
                Source = SourceName,
                SourceUrl = SourcePage,
                DataStatus = Status,
                Feeds = results.Select(result => result.Receipt).ToArray(),
                MarketExcluded = available.Sum(result => result.MarketExcluded)
            };
            return cache.Snapshot;
        }
        finally { cache.Gate.Release(); }
    }

    private async Task<FeedResult> ReadAsync(RssFeedDefinition feed, CancellationToken cancellationToken)
    {
        var (name, url, publisher) = feed;
        using var deadline = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken);
        deadline.CancelAfter(client.Timeout);
        var token = deadline.Token;
        try
        {
            using var response = await client.GetAsync(url, HttpCompletionOption.ResponseHeadersRead, token);
            if (!response.IsSuccessStatusCode)
                return Failed(name, url, $"{name}: HTTP {(int)response.StatusCode}.");
            const int limit = 1_000_000;
            if (response.Content.Headers.ContentLength > limit)
                return Failed(name, url, $"{name}: feed exceeds 1 MB.");
            await using var stream = await response.Content.ReadAsStreamAsync(token);
            using var buffer = new MemoryStream();
            var chunk = new byte[8192];
            int count;
            while ((count = await stream.ReadAsync(chunk, token)) > 0)
            {
                if (buffer.Length + count > limit)
                    return Failed(name, url, $"{name}: feed exceeds 1 MB.");
                buffer.Write(chunk, 0, count);
            }
            buffer.Position = 0;
            using var reader = XmlReader.Create(buffer, new XmlReaderSettings
            {
                DtdProcessing = DtdProcessing.Prohibit,
                XmlResolver = null,
                MaxCharactersInDocument = limit,
                Async = true
            });
            var document = await XDocument.LoadAsync(reader, LoadOptions.None, token);
            var channel = document.Root?.Name.LocalName == "rss" ? document.Root.Element("channel") : null;
            if (channel is null) return Failed(name, url, $"{name}: unexpected RSS schema.");
            var rows = channel.Elements("item").Take(251).ToArray();
            if (rows.Length > 250) return Failed(name, url, $"{name}: too many records.");
            var now = clock.GetUtcNow();
            var articles = new List<SourceArticle>();
            var skipped = 0;
            var marketExcluded = 0;
            foreach (var row in rows)
            {
                var date = Regex.Replace(row.Element("pubDate")?.Value.Trim() ?? "", @"([+-]\d{2})(\d{2})$", "$1:$2",
                    RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(100));
                if (!DateTimeOffset.TryParse(date, CultureInfo.InvariantCulture, DateTimeStyles.AllowWhiteSpaces, out var published)
                    || published > now.AddMinutes(1) || published < now.AddHours(-72)
                    || !SourceArticle.TryCreate(WebUtility.HtmlDecode(row.Element("title")?.Value),
                        row.Element("link")?.Value.Trim(), now.ToString("yyyyMMdd'T'HHmmss'Z'", CultureInfo.InvariantCulture),
                        "English", now, out var article)
                    || (article!.Url.Host != url.Host && "www." + article.Url.Host != url.Host))
                {
                    skipped++;
                    continue;
                }
                var excerpt = Excerpt(row.Element("description")?.Value);
                if (!IndianMarketScope.Matches(article.Title, excerpt))
                {
                    marketExcluded++;
                    continue;
                }
                var (image, imageError) = ReadImage(row, publisher);
                articles.Add(article with
                {
                    PublishedAt = published.ToUniversalTime(),
                    Publisher = publisher,
                    Excerpt = excerpt,
                    FeedUrl = url,
                    Image = image,
                    ImageError = imageError
                });
            }
            if (rows.Length > 0 && articles.Count == 0 && marketExcluded == 0)
                return Failed(name, url, $"{name}: no records passed source, date and freshness checks.");
            return new FeedResult(articles, skipped, marketExcluded, new FeedReceipt(name, url, "ok", null));
        }
        catch (OperationCanceledException) when (!cancellationToken.IsCancellationRequested)
        {
            return Failed(name, url, $"{name}: request timed out.");
        }
        catch (HttpRequestException)
        {
            return Failed(name, url, $"{name}: network request failed.");
        }
        catch (XmlException)
        {
            return Failed(name, url, $"{name}: invalid or unsafe XML.");
        }
        catch (IOException)
        {
            return Failed(name, url, $"{name}: response stream failed.");
        }
        catch (RegexMatchTimeoutException)
        {
            return Failed(name, url, $"{name}: invalid text content.");
        }
    }

    private static (ArticleImage? Image, string? Error) ReadImage(XElement row, string publisher)
    {
        XNamespace media = "http://search.yahoo.com/mrss/";
        var candidates = row.Elements(media + "content").Concat(row.Elements(media + "thumbnail"))
            .Concat(row.Elements("enclosure").Where(element =>
                ((string?)element.Attribute("type"))?.StartsWith("image/", StringComparison.Ordinal) == true)).Take(16).ToArray();
        foreach (var element in candidates)
        {
            var value = (string?)element.Attribute("url");
            if (value is null || value.Length > 2048 || !Uri.TryCreate(value, UriKind.Absolute, out var uri)
                || uri.Scheme != Uri.UriSchemeHttps || !uri.IsDefaultPort || !string.IsNullOrEmpty(uri.UserInfo)
                || !(publisher == "Mint" && uri.Host == "www.livemint.com" && uri.AbsolutePath.StartsWith("/lm-img/", StringComparison.Ordinal)
                    || publisher == "BusinessLine" && uri.Host == "bl-i.thgim.com" && uri.AbsolutePath.StartsWith("/public/", StringComparison.Ordinal))
                || !new[] { ".jpg", ".jpeg", ".png", ".webp", ".avif" }.Contains(Path.GetExtension(uri.AbsolutePath).ToLowerInvariant()))
                continue;
            return (new ArticleImage(new UriBuilder(uri) { Fragment = "" }.Uri,
                ImageText(element.Element(media + "description")?.Value ?? row.Element(media + "description")?.Value, 300),
                ImageText(element.Element(media + "credit")?.Value ?? row.Element(media + "credit")?.Value, 160)), null);
        }
        return (null, candidates.Length > 0 ? "The feed image was withheld because its publisher URL or image format was not approved." : null);
    }

    private static string? ImageText(string? value, int limit)
    {
        var text = Excerpt(value);
        return text?.Length > limit ? text[..limit] : text;
    }

    private static string? Excerpt(string? value)
    {
        if (string.IsNullOrWhiteSpace(value)) return null;
        var text = WebUtility.HtmlDecode(WebUtility.HtmlDecode(value[..Math.Min(value.Length, 10_000)]));
        text = Regex.Replace(text, @"<[^>]*>", " ", RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(100));
        var words = text.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries).Take(75);
        var excerpt = string.Join(" ", words);
        return excerpt.Length > 1200 ? excerpt[..1200] : excerpt;
    }

    private static FeedResult Failed(string name, Uri url, string error) =>
        new([], 0, 0, new FeedReceipt(name, url, "unavailable", error));

    private sealed record FeedResult(IReadOnlyList<SourceArticle> Articles, int Skipped, int MarketExcluded, FeedReceipt Receipt);
}
