using System.Net;
using MarketTea.Application;
using MarketTea.Domain;
using MarketTea.Infrastructure;

namespace MarketTea.Tests;

public sealed class SourceTests
{
    private static readonly DateTimeOffset Now = new(2026, 12, 8, 8, 0, 0, TimeSpan.Zero);

    [Theory]
    [InlineData("javascript:alert(1)", "20261208T070000Z", "English")]
    [InlineData("https://user:password@example.com/story", "20261208T070000Z", "English")]
    [InlineData("https://127.0.0.1/story", "20261208T070000Z", "English")]
    [InlineData("https://example.com/story", "20260230T070000Z", "English")]
    [InlineData("https://example.com/story", "20261209T070000Z", "English")]
    [InlineData("https://example.com/story", "20261208T070000Z", "Hindi")]
    public void Rejects_unsafe_or_ambiguous_source_observations(string url, string seen, string language)
    {
        Assert.False(SourceArticle.TryCreate("Isolated test headline", url, seen, language, Now, out _));
    }

    [Fact]
    public async Task Deduplicates_only_exact_urls_and_preserves_first_seen_and_skipped_count()
    {
        const string payload = """
            {"articles":[
              {"title":"Test earnings headline","url":"https://example.com/a#tracking","seendate":"20261208T070000Z","language":"English"},
              {"title":"Duplicate","url":"https://example.com/a","seendate":"20261208T070000Z","language":"English"},
              {"title":"Bad timestamp","url":"https://example.com/b","seendate":"invalid","language":"English"}
            ]}
            """;
        var source = MakeSource(HttpStatusCode.OK, payload);
        var snapshot = await source.FetchAsync(CancellationToken.None);
        var article = Assert.Single(snapshot.Articles);
        Assert.Equal("https://example.com/a", article.Url.AbsoluteUri);
        Assert.Equal(Now.AddHours(-1), article.FirstSeenAt);
        Assert.Equal(Now, snapshot.ReceivedAt);
        Assert.Equal(1, snapshot.Skipped);
    }

    [Theory]
    [InlineData(HttpStatusCode.TooManyRequests, "{}", "SOURCE_RATE_LIMITED")]
    [InlineData(HttpStatusCode.ServiceUnavailable, "{}", "SOURCE_HTTP_ERROR")]
    [InlineData(HttpStatusCode.OK, "<html>error</html>", "SOURCE_INVALID_JSON")]
    [InlineData(HttpStatusCode.OK, "{}", "SOURCE_INVALID_SCHEMA")]
    [InlineData(HttpStatusCode.OK, "{\"articles\":[null]}", "SOURCE_NO_VALID_RECORDS")]
    public async Task Provider_failure_never_turns_into_empty_success(HttpStatusCode status, string payload, string code)
    {
        var exception = await Assert.ThrowsAsync<SourceUnavailableException>(() => MakeSource(status, payload).FetchAsync(CancellationToken.None));
        Assert.Equal(code, exception.ReasonCode);
    }

    [Fact]
    public async Task Genuine_empty_search_is_not_a_provider_failure()
    {
        var snapshot = await MakeSource(HttpStatusCode.OK, "{\"articles\":[]}").FetchAsync(CancellationToken.None);
        Assert.Empty(snapshot.Articles);
    }

    [Fact]
    public async Task Response_body_is_covered_by_deadline_not_only_response_headers()
    {
        using var client = new HttpClient(new StalledBodyHandler()) { Timeout = TimeSpan.FromMilliseconds(100) };
        var source = new GdeltNewsSource(client, new FixedClock());
        var exception = await Assert.ThrowsAsync<SourceUnavailableException>(
            () => source.FetchAsync(CancellationToken.None).WaitAsync(TimeSpan.FromSeconds(5)));
        Assert.Equal("SOURCE_TIMEOUT", exception.ReasonCode);
    }

    [Fact]
    public async Task Caller_cancellation_is_not_mislabeled_as_an_upstream_timeout()
    {
        using var client = new HttpClient(new StalledBodyHandler());
        using var cancellation = new CancellationTokenSource(TimeSpan.FromMilliseconds(100));
        var source = new GdeltNewsSource(client, new FixedClock());
        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => source.FetchAsync(cancellation.Token));
    }

    private static GdeltNewsSource MakeSource(HttpStatusCode status, string body) =>
        new(new HttpClient(new StubHandler(status, body)), new FixedClock());

    private sealed class FixedClock : TimeProvider { public override DateTimeOffset GetUtcNow() => Now; }
    private sealed class StalledBodyHandler : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken) =>
            Task.FromResult(new HttpResponseMessage(HttpStatusCode.OK) { Content = new StreamContent(new StalledBody()) });
    }
    private sealed class StalledBody : Stream
    {
        public override bool CanRead => true;
        public override bool CanSeek => false;
        public override bool CanWrite => false;
        public override long Length => throw new NotSupportedException();
        public override long Position { get => throw new NotSupportedException(); set => throw new NotSupportedException(); }
        public override void Flush() => throw new NotSupportedException();
        public override int Read(byte[] buffer, int offset, int count) => throw new NotSupportedException();
        public override long Seek(long offset, SeekOrigin origin) => throw new NotSupportedException();
        public override void SetLength(long value) => throw new NotSupportedException();
        public override void Write(byte[] buffer, int offset, int count) => throw new NotSupportedException();
        public override async ValueTask<int> ReadAsync(Memory<byte> buffer, CancellationToken cancellationToken = default)
        {
            await Task.Delay(Timeout.Infinite, cancellationToken);
            return 0;
        }
    }
    private sealed class StubHandler(HttpStatusCode status, string body) : HttpMessageHandler
    {
        protected override Task<HttpResponseMessage> SendAsync(HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Assert.Equal("api.gdeltproject.org", request.RequestUri!.Host);
            return Task.FromResult(new HttpResponseMessage(status) { Content = new StringContent(body) });
        }
    }
}
