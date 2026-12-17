using System.Net;
using MarketTea.Application;
using MarketTea.Domain;
using MarketTea.Infrastructure;

namespace MarketTea.Tests;

public sealed class RssArchiveTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 8, 8, 0, 0, TimeSpan.Zero);
    // Transport fixtures are isolated from the running reader and its archive.
    private const string Rss = """
        <rss version="2.0"><channel><item>
        <title>Isolated test Indian company earnings</title>
        <link>https://www.livemint.com/test-earnings</link>
        <description>&lt;p&gt;An isolated publisher excerpt &amp;amp; evidence.&lt;/p&gt;</description>
        <pubDate>Tue, 08 Dec 2026 12:00:00 +0530</pubDate>
        </item></channel></rss>
        """;

    [Fact]
    public async Task Parses_publisher_dates_deduplicates_channels_and_caches_original_receipt()
    {
        using var handler = new FeedHandler(Rss);
        using var client = new HttpClient(handler);
        using var cache = new RssFeedCache();
        var source = new RssNewsSource(client, new FixedClock(), cache);
        var snapshot = await source.FetchAsync(CancellationToken.None);
        Assert.Equal(2, snapshot.Articles.Count);
        var article = Assert.Single(snapshot.Articles, item => item.Publisher == "Mint");
        Assert.Equal(Now, article.FirstSeenAt);
        Assert.Equal(Now.AddMinutes(-90), article.PublishedAt);
        Assert.Equal("An isolated publisher excerpt & evidence.", article.Excerpt);
        Assert.Equal("Mint", article.Publisher);
        Assert.Equal(RssNewsSource.Feeds.Where(feed => feed.Publisher == "Mint").Select(feed => feed.Url), article.FeedUrls);
        Assert.Contains(new Uri("https://www.livemint.com/rss/companies"), article.FeedUrls);
        var businessLine = Assert.Single(snapshot.Articles, item => item.Publisher == "BusinessLine");
        Assert.Equal("www.thehindubusinessline.com", businessLine.Url.Host);
        Assert.Equal(RssNewsSource.Feeds.Where(feed => feed.Publisher == "BusinessLine").Select(feed => feed.Url), businessLine.FeedUrls);
        Assert.Equal(RssNewsSource.SourceName, snapshot.Source);
        Assert.All(snapshot.Feeds, receipt => Assert.Equal("ok", receipt.Status));
        Assert.Same(snapshot, await source.FetchAsync(CancellationToken.None));
        Assert.Equal(RssNewsSource.Feeds.Count, handler.Requests);
    }

    [Theory]
    [InlineData("Mint", "https://www.livemint.com/lm-img/isolated-test.jpg")]
    [InlineData("BusinessLine", "https://bl-i.thgim.com/public/isolated-test.jpg")]
    public async Task Original_feed_image_keeps_its_caption_and_credit_without_fetching_image_bytes(string publisher, string url)
    {
        var body = Rss.Replace("<item>", $"""
            <item xmlns:media="http://search.yahoo.com/mrss/">
            <media:content medium="image" url="{url}">
              <media:description>&lt;b&gt;Isolated source caption&lt;/b&gt;</media:description>
              <media:credit>Isolated photographer</media:credit>
            </media:content>
            """, StringComparison.Ordinal);
        using var handler = new FeedHandler(body);
        using var client = new HttpClient(handler);
        using var cache = new RssFeedCache();
        var result = await new RssNewsSource(client, new FixedClock(), cache).FetchAsync(CancellationToken.None);
        var article = Assert.Single(result.Articles, item => item.Publisher == publisher);
        Assert.Equal(new ArticleImage(new(url),
            "Isolated source caption", "Isolated photographer"), article.Image);
        Assert.Null(article.ImageError);
        Assert.Equal(RssNewsSource.Feeds.Count, handler.Requests);
    }

    [Theory]
    [InlineData("https://www.livemint.com.attacker.example/lm-img/test.jpg")]
    [InlineData("https://bl-i.thgim.com/public/test.jpg")]
    [InlineData("https://www.livemint.com/not-image/test.jpg")]
    [InlineData("https://www.livemint.com/lm-img/test.svg")]
    [InlineData("http://www.livemint.com/lm-img/test.jpg")]
    [InlineData("https://user:password@www.livemint.com/lm-img/test.jpg")]
    [InlineData("https://www.livemint.com:999/lm-img/test.jpg")]
    public async Task Unapproved_media_is_withheld_without_discarding_the_actual_story(string url)
    {
        var body = Rss.Replace("<item>", $"""
            <item xmlns:media="http://search.yahoo.com/mrss/">
            <media:content medium="image" url="{url}" />
            """, StringComparison.Ordinal);
        using var client = new HttpClient(new FeedHandler(body));
        using var cache = new RssFeedCache();
        var result = await new RssNewsSource(client, new FixedClock(), cache).FetchAsync(CancellationToken.None);
        var article = Assert.Single(result.Articles, item => item.Publisher == "Mint");
        Assert.Null(article.Image);
        Assert.Contains("withheld", article.ImageError);
        Assert.Equal("Isolated test Indian company earnings", article.Title);
    }

    [Fact]
    public async Task Partial_channel_failure_remains_explicit_beside_available_news()
    {
        using var client = new HttpClient(new FeedHandler(Rss, failCompanies: true));
        using var cache = new RssFeedCache();
        var result = await new RssNewsSource(client, new FixedClock(), cache).FetchAsync(CancellationToken.None);
        Assert.Equal(2, result.Articles.Count);
        Assert.Equal("Mint Companies: HTTP 503.", Assert.Single(result.Feeds, item => item.Status == "unavailable").Error);
    }

    [Fact]
    public async Task Indian_scope_excludes_unrelated_global_news_without_treating_it_as_source_failure()
    {
        var foreign = Rss.Replace("Isolated test Indian company earnings", "Isolated US technology report", StringComparison.Ordinal);
        using var client = new HttpClient(new FeedHandler(foreign));
        using var cache = new RssFeedCache();
        var result = await new RssNewsSource(client, new FixedClock(), cache).FetchAsync(CancellationToken.None);
        Assert.Empty(result.Articles);
        Assert.Equal("IN", result.Market);
        Assert.Equal(RssNewsSource.Feeds.Count, result.MarketExcluded);
        Assert.Equal(0, result.Skipped);
        Assert.All(result.Feeds, receipt => Assert.Equal("ok", receipt.Status));
    }

    [Theory]
    [InlineData("Nifty stocks report", null, true)]
    [InlineData("Policy report", "The RBI decision concerns India.", true)]
    [InlineData("Company earnings", "Revenue reached ₹100 crore.", true)]
    [InlineData("Reliance company earnings", null, true)]
    [InlineData("US technology earnings", "The Nasdaq closed higher.", false)]
    public void Market_scope_requires_an_explicit_Indian_reference(string title, string? excerpt, bool expected)
    {
        Assert.Equal(expected, IndianMarketScope.Matches(title, excerpt));
    }

    [Theory]
    [InlineData("<!DOCTYPE rss [<!ENTITY x SYSTEM 'file:///private'>]><rss><channel>&x;</channel></rss>")]
    [InlineData("<rss><channel><item><title>Old test</title><link>https://www.livemint.com/old</link><pubDate>Tue, 01 Dec 2026 12:00:00 +0530</pubDate></item></channel></rss>")]
    [InlineData("<rss><channel><item><title>Wrong source</title><link>https://example.com/a</link><pubDate>Tue, 08 Dec 2026 12:00:00 +0530</pubDate></item></channel></rss>")]
    public async Task Unsafe_or_unusable_feeds_never_become_successful_news(string body)
    {
        using var client = new HttpClient(new FeedHandler(body));
        using var cache = new RssFeedCache();
        var error = await Assert.ThrowsAsync<SourceUnavailableException>(
            () => new RssNewsSource(client, new FixedClock(), cache).FetchAsync(CancellationToken.None));
        Assert.Equal("RSS_SOURCES_UNAVAILABLE", error.ReasonCode);
    }

    [Fact]
    public async Task Archive_reopens_persisted_metadata_without_refreshing_source_time()
    {
        var directory = Directory.CreateTempSubdirectory("market-tea-archive-test-");
        var path = Path.Combine(directory.FullName, "archive.json");
        var article = new SourceArticle("Isolated test headline", new Uri("https://example.com/a"), Now.AddHours(-1))
        {
            FeedUrls = [new("https://www.livemint.com/rss/markets"), new("https://www.livemint.com/rss/companies")],
            Image = new(new("https://www.livemint.com/lm-img/isolated-test.jpg"), "Isolated source caption", "Isolated credit")
        };
        try
        {
            using (var archive = new JsonStoryArchive(path, new FixedClock()))
                await archive.SaveAsync(new NewsSnapshot([article], Now, 0), CancellationToken.None);
            using var reopened = new JsonStoryArchive(path, new FixedClock());
            var stored = await reopened.FindAsync(article.Url.AbsoluteUri, CancellationToken.None);
            Assert.NotNull(stored);
            Assert.Equal(Now, stored.ReceivedAt);
            Assert.Equivalent(article, stored.Article);
            Assert.Null(await reopened.FindAsync("https://example.com/missing", CancellationToken.None));
        }
        finally { directory.Delete(recursive: true); }
    }

    [Theory]
    [InlineData("{broken")]
    [InlineData("{\"https://example.com/a\":{\"Article\":{\"Title\":\"Test\",\"Url\":null}}}")]
    public async Task Corrupt_archive_fails_explicitly_instead_of_resetting_saved_content(string content)
    {
        var directory = Directory.CreateTempSubdirectory("market-tea-archive-test-");
        var path = Path.Combine(directory.FullName, "archive.json");
        try
        {
            await File.WriteAllTextAsync(path, content);
            using var archive = new JsonStoryArchive(path);
            var error = await Assert.ThrowsAsync<SourceUnavailableException>(
                () => archive.FindAsync("https://example.com/a", CancellationToken.None));
            Assert.Equal("ARCHIVE_STORAGE_ERROR", error.ReasonCode);
            Assert.Equal(content, await File.ReadAllTextAsync(path));
        }
        finally { directory.Delete(recursive: true); }
    }

    [Fact]
    public async Task Archive_prunes_expired_publications_without_removing_the_cutoff_or_undated_recent_records()
    {
        var directory = Directory.CreateTempSubdirectory("market-tea-retention-test-");
        var path = Path.Combine(directory.FullName, "archive.json");
        var clock = new FixedClock { Current = Now.AddDays(-1) };
        var expired = new SourceArticle("Expired", new("https://example.com/old"), Now) { PublishedAt = Now.AddDays(-14).AddSeconds(-1) };
        var boundary = new SourceArticle("Boundary", new("https://example.com/boundary"), Now) { PublishedAt = Now.AddDays(-14) };
        var undated = new SourceArticle("Undated", new("https://example.com/undated"), Now.AddDays(-2));
        try
        {
            using (var archive = new JsonStoryArchive(path, clock))
                await archive.SaveAsync(new([expired, boundary, undated], clock.Current, 0), default);
            clock.Current = Now;
            using var reopened = new JsonStoryArchive(path, clock);
            Assert.Null(await reopened.FindAsync(expired.Url.AbsoluteUri, default));
            Assert.NotNull(await reopened.FindAsync(boundary.Url.AbsoluteUri, default));
            await reopened.SaveAsync(new([expired], Now, 0), default);
            Assert.NotNull(await reopened.FindAsync(undated.Url.AbsoluteUri, default));
            Assert.DoesNotContain(expired.Url.AbsoluteUri, await File.ReadAllTextAsync(path));
        }
        finally { directory.Delete(recursive: true); }
    }

    private sealed class FixedClock : TimeProvider
    {
        public DateTimeOffset Current { get; set; } = Now;
        public override DateTimeOffset GetUtcNow() => Current;
    }
    private sealed class FeedHandler(string body, bool failCompanies = false) : HttpMessageHandler
    {
        private int requests;
        public int Requests => requests;
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Interlocked.Increment(ref requests);
            Assert.Contains(request.RequestUri!.Host, new[] { "www.livemint.com", "www.thehindubusinessline.com" });
            var status = failCompanies && request.RequestUri.AbsolutePath.EndsWith("/companies", StringComparison.Ordinal)
                ? HttpStatusCode.ServiceUnavailable : HttpStatusCode.OK;
            var content = request.RequestUri.Host == "www.thehindubusinessline.com"
                ? body.Replace("www.livemint.com", "www.thehindubusinessline.com", StringComparison.Ordinal) : body;
            return Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(content) });
        }
    }
}
