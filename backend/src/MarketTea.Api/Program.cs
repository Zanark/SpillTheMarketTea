using System.Globalization;
using System.Net;
using MarketTea.Application;
using MarketTea.Domain;
using MarketTea.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenApi();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddSingleton<RssFeedCache>();
builder.Services.AddHttpClient<INewsSource, RssNewsSource>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(8);
    client.DefaultRequestHeaders.UserAgent.ParseAdd("MarketTea/0.1 (+https://github.com/Zanark/SpillTheMarketTea)");
});
builder.Services.AddSingleton<IStoryArchive>(new JsonStoryArchive(
    Path.Combine(builder.Environment.ContentRootPath, ".local", "news-archive.json")));
builder.Services.AddScoped<GetCurrentNews>();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://127.0.0.1:3100", "http://localhost:3100",
        "http://127.0.0.1:3101", "http://localhost:3101").WithMethods("GET")));
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.Use(async (context, next) =>
{
    if (context.Connection.RemoteIpAddress is { } address && !IPAddress.IsLoopback(address))
    {
        await Results.Problem(statusCode: StatusCodes.Status403Forbidden,
            title: "Personal local reader only",
            detail: "The configured publisher feeds are restricted to personal, noncommercial newsreader use.")
            .ExecuteAsync(context);
        return;
    }
    await next(context);
});
app.UseCors();
app.MapOpenApi();
app.MapGet("/health", () => Results.Ok(new { status = "ok", scope = "api-process-only" }));
app.MapGet("/api/v1/stories", async (GetCurrentNews query, HttpContext context, ILogger<Program> logger, CancellationToken token) =>
{
    context.Response.Headers.CacheControl = "no-store";
    try
    {
        var result = await query.ExecuteAsync(token);
        return Results.Ok(ToPayload(result));
    }
    catch (SourceUnavailableException error)
    {
        logger.LogWarning(error, "News source unavailable: {ReasonCode}: {Message}", error.ReasonCode, error.Message);
        return Results.Problem(statusCode: StatusCodes.Status503ServiceUnavailable,
            title: "News source unavailable", detail: error.Message,
            extensions: new Dictionary<string, object?> { ["reasonCode"] = error.ReasonCode });
    }
}).WithName("GetCurrentStories");
app.MapGet("/api/v1/stories/lookup", async (string url, IStoryArchive archive, HttpContext context,
    ILogger<Program> logger, CancellationToken token) =>
{
    context.Response.Headers.CacheControl = "no-store";
    if (url.Length > 2048 || !Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != "https")
        return Results.Problem(statusCode: 400, title: "A valid saved source URL is required.");
    try
    {
        var stored = await archive.FindAsync(url, token);
        if (stored is null) return Results.Problem(statusCode: 404, title: "Story not in the local archive",
            detail: "The original source link is still available. No article was reconstructed.");
        if ((stored.Source == RssNewsSource.SourceName || stored.Source == "Mint RSS")
            && !IndianMarketScope.Matches(stored.Article.Title, stored.Article.Excerpt))
            return Results.Problem(statusCode: 404, title: "Saved story is outside the Indian-market scope",
                detail: "The original saved source link remains available. US coverage is coming soon.");
        return Results.Ok(ToPayload(new NewsSnapshot([stored.Article], stored.ReceivedAt, 0)
        {
            Source = stored.Source,
            SourceUrl = stored.SourceUrl,
            DataStatus = stored.DataStatus
        }, archived: true));
    }
    catch (SourceUnavailableException error)
    {
        logger.LogWarning(error, "Archive unavailable: {ReasonCode}", error.ReasonCode);
        return Results.Problem(statusCode: 503, title: "Local archive unavailable", detail: error.Message);
    }
});
app.MapGet("/api/v1/markets/quotes", () => Results.Problem(
    statusCode: StatusCodes.Status503ServiceUnavailable, title: "Real-time market feed not connected",
    detail: "No authorized public real-time display and redistribution provider is configured. No prices were invented.",
    extensions: new Dictionary<string, object?> { ["reasonCode"] = "MARKET_ENTITLEMENT_REQUIRED" }));
app.MapGet("/api/v1/categories", () => Results.Ok(new[] { "Markets", "Companies", "Economy" }));
app.Run();

static object ToPayload(NewsSnapshot result, bool archived = false) => new
{
    source = result.Source,
    market = result.Market,
    marketExcluded = result.MarketExcluded,
    sourceUrl = result.SourceUrl.AbsoluteUri,
    receivedAt = result.ReceivedAt,
    dataStatus = result.DataStatus,
    skipped = result.Skipped,
    feeds = result.Feeds,
    archived,
    articles = result.Articles.Select(article => new
    {
        title = article.Title,
        url = article.Url.AbsoluteUri,
        domain = article.Url.Host,
        seendate = article.FirstSeenAt.UtcDateTime.ToString("yyyyMMdd'T'HHmmss'Z'", CultureInfo.InvariantCulture),
        publishedAt = article.PublishedAt,
        publisher = article.Publisher,
        excerpt = article.Excerpt,
        feedUrl = article.FeedUrl?.AbsoluteUri,
        feedUrls = article.FeedUrls.Select(url => url.AbsoluteUri),
        language = "English"
    })
};

public partial class Program;
