using System.Globalization;
using MarketTea.Application;
using MarketTea.Infrastructure;

var builder = WebApplication.CreateBuilder(args);
builder.Services.AddOpenApi();
builder.Services.AddSingleton(TimeProvider.System);
builder.Services.AddHttpClient<INewsSource, GdeltNewsSource>(client =>
{
    client.Timeout = TimeSpan.FromSeconds(18);
    client.DefaultRequestHeaders.UserAgent.ParseAdd("MarketTea/0.1 (+https://github.com/Zanark/SpillTheMarketTea)");
});
builder.Services.AddScoped<GetCurrentNews>();
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins("http://127.0.0.1:3100", "http://localhost:3100",
        "http://127.0.0.1:3101", "http://localhost:3101").WithMethods("GET")));
builder.Services.AddProblemDetails();
var app = builder.Build();
app.UseExceptionHandler();
app.UseCors();
app.MapOpenApi();
app.MapGet("/health", () => Results.Ok(new { status = "ok", scope = "api-process-only" }));
app.MapGet("/api/v1/stories", async (GetCurrentNews query, HttpContext context, ILogger<Program> logger, CancellationToken token) =>
{
    context.Response.Headers.CacheControl = "no-store";
    try
    {
        var result = await query.ExecuteAsync(token);
        return Results.Ok(new
        {
            source = "GDELT DOC 2.0",
            sourceUrl = "https://www.gdeltproject.org/",
            receivedAt = result.ReceivedAt,
            dataStatus = "indexed-news-not-guaranteed-realtime",
            skipped = result.Skipped,
            articles = result.Articles.Select(article => new
            {
                title = article.Title,
                url = article.Url.AbsoluteUri,
                domain = article.Url.Host,
                seendate = article.FirstSeenAt.UtcDateTime.ToString("yyyyMMdd'T'HHmmss'Z'", CultureInfo.InvariantCulture),
                language = "English"
            })
        });
    }
    catch (SourceUnavailableException error)
    {
        logger.LogWarning("News source unavailable: {ReasonCode}: {Message}", error.ReasonCode, error.Message);
        return Results.Problem(statusCode: StatusCodes.Status503ServiceUnavailable,
            title: "News source unavailable", detail: error.Message,
            extensions: new Dictionary<string, object?> { ["reasonCode"] = error.ReasonCode });
    }
}).WithName("GetCurrentStories");
app.MapGet("/api/v1/markets/quotes", () => Results.Problem(
    statusCode: StatusCodes.Status503ServiceUnavailable, title: "Real-time market feed not connected",
    detail: "No authorized public real-time display and redistribution provider is configured. No prices were invented.",
    extensions: new Dictionary<string, object?> { ["reasonCode"] = "MARKET_ENTITLEMENT_REQUIRED" }));
app.MapGet("/api/v1/categories", () => Results.Ok(new[] { "Markets", "Companies", "Economy" }));
app.Run();

public partial class Program;
