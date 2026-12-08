using System.Net;
using System.Text.Json;
using MarketTea.Application;
using MarketTea.Domain;
using Microsoft.AspNetCore.Mvc.Testing;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;

namespace MarketTea.Tests;

public sealed class ApiTests
{
    [Fact]
    public async Task Returns_actual_contract_without_claiming_realtime()
    {
        await using var app = CreateApp(false);
        using var client = app.CreateClient();
        using var response = await client.GetAsync("/api/v1/stories");
        response.EnsureSuccessStatusCode();
        var payload = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal("indexed-news-not-guaranteed-realtime", payload.GetProperty("dataStatus").GetString());
        Assert.Equal("20261208T070000Z", payload.GetProperty("articles")[0].GetProperty("seendate").GetString());
        Assert.True(response.Headers.CacheControl!.NoStore);
    }

    [Fact]
    public async Task Source_outage_is_a_503_problem_not_seeded_news()
    {
        await using var app = CreateApp(true);
        using var client = app.CreateClient();
        using var response = await client.GetAsync("/api/v1/stories");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        var payload = JsonDocument.Parse(await response.Content.ReadAsStringAsync()).RootElement;
        Assert.Equal("SOURCE_RATE_LIMITED", payload.GetProperty("reasonCode").GetString());
        Assert.False(payload.TryGetProperty("articles", out _));
    }

    [Fact]
    public async Task Prices_remain_unavailable_without_entitlement()
    {
        await using var app = CreateApp(false);
        using var client = app.CreateClient();
        using var response = await client.GetAsync("/api/v1/markets/quotes");
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        Assert.Contains("MARKET_ENTITLEMENT_REQUIRED", await response.Content.ReadAsStringAsync());
    }

    private static WebApplicationFactory<Program> CreateApp(bool fail) =>
        new WebApplicationFactory<Program>().WithWebHostBuilder(builder => builder.ConfigureServices(services =>
        {
            services.RemoveAll<INewsSource>();
            services.AddSingleton<INewsSource>(new StubSource(fail));
        }));

    private sealed class StubSource(bool fail) : INewsSource
    {
        public Task<NewsSnapshot> FetchAsync(CancellationToken cancellationToken)
        {
            if (fail) throw new SourceUnavailableException("SOURCE_RATE_LIMITED", "Isolated test rate limit");
            return Task.FromResult(new NewsSnapshot(
                [new SourceArticle("Isolated test earnings headline", new Uri("https://example.com/a"), new DateTimeOffset(2026, 12, 8, 7, 0, 0, TimeSpan.Zero))],
                new DateTimeOffset(2026, 12, 8, 8, 0, 0, TimeSpan.Zero), 0));
        }
    }
}
