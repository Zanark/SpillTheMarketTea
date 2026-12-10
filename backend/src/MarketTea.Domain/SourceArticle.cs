using System.Globalization;
using System.Net;

namespace MarketTea.Domain;

public sealed record ArticleImage(Uri Url, string? Caption, string? Credit);

public sealed record SourceArticle(string Title, Uri Url, DateTimeOffset FirstSeenAt)
{
    public DateTimeOffset? PublishedAt { get; init; }
    public string? Publisher { get; init; }
    public string? Excerpt { get; init; }
    public Uri? FeedUrl { get; init; }
    public IReadOnlyList<Uri> FeedUrls { get; init; } = [];
    public ArticleImage? Image { get; init; }
    public string? ImageError { get; init; }

    public static bool TryCreate(string? title, string? url, string? seenDate, string? language,
        DateTimeOffset now, out SourceArticle? article)
    {
        article = null;
        if (string.IsNullOrWhiteSpace(title) || title.Length > 600 || url?.Length > 2048
            || language != "English"
            || !Uri.TryCreate(url, UriKind.Absolute, out var uri)
            || uri.Scheme != Uri.UriSchemeHttps || !string.IsNullOrEmpty(uri.UserInfo)
            || !uri.IsDefaultPort || !uri.Host.Contains('.') || uri.Host.EndsWith(".local", StringComparison.OrdinalIgnoreCase)
            || IPAddress.TryParse(uri.Host, out _)
            || !DateTimeOffset.TryParseExact(seenDate, "yyyyMMdd'T'HHmmss'Z'", CultureInfo.InvariantCulture,
                DateTimeStyles.AssumeUniversal, out var firstSeen)
            || firstSeen > now.AddMinutes(1))
            return false;
        var canonical = new UriBuilder(uri) { Fragment = "" }.Uri;
        article = new SourceArticle(title.Trim(), canonical, firstSeen);
        return true;
    }
}
