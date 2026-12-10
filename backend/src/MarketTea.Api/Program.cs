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
var writerProvider = builder.Configuration["Editorial:Provider"] ?? "openai-compatible";
var enableMarketAnalysis = builder.Configuration.GetValue("Editorial:EnableMarketAnalysis", true);
if (writerProvider == "copilot-cli")
{
    builder.Services.AddSingleton(new CopilotEditorialOptions(
        builder.Configuration["Editorial:CopilotExecutable"] ?? "",
        builder.Configuration["Editorial:CopilotHome"] ?? "",
        builder.Configuration["Editorial:ModelRevision"] ?? "",
        builder.Configuration["Editorial:Model"] ?? "auto",
        builder.Configuration.GetValue("Editorial:MaxPreparationsPerRun", 12),
        builder.Configuration["Editorial:BudgetPath"] ?? throw new InvalidOperationException("Copilot requires an explicitly initialized durable Editorial:BudgetPath."),
        builder.Configuration["Editorial:SessionId"]));
    builder.Services.AddSingleton<ICopilotCommand, CopilotCommand>();
    builder.Services.AddSingleton<CopilotJsonClient>();
    var batchSize = builder.Configuration.GetValue("Editorial:BatchSize", 4);
    if (batchSize is < 2 or > 8) throw new InvalidOperationException("Editorial:BatchSize must be between 2 and 8.");
    builder.Services.AddSingleton(services => new CopilotBatchStore(
        Path.Combine(builder.Environment.ContentRootPath, ".local", "editorial-batches"), batchSize,
        services.GetRequiredService<TimeProvider>()));
    builder.Services.AddSingleton<IEditorialWriter, CopilotEditorialWriter>();
    builder.Services.AddSingleton<IMarketAnalyzer, CopilotMarketAnalyzer>();
}
else if (writerProvider == "openai-compatible")
{
    builder.Services.AddSingleton<IMarketAnalyzer, UnconfiguredMarketAnalyzer>();
    builder.Services.AddSingleton(new EditorialOptions(builder.Configuration["Editorial:Endpoint"],
        builder.Configuration["Editorial:Model"], builder.Configuration["Editorial:ModelRevision"],
        builder.Configuration["Editorial:ApiKey"]));
    builder.Services.AddHttpClient<IEditorialWriter, OpenAiEditorialWriter>(client =>
        client.Timeout = Timeout.InfiniteTimeSpan).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler
        {
            AllowAutoRedirect = false,
            AutomaticDecompression = DecompressionMethods.None
        });
}
else throw new InvalidOperationException("Unknown Editorial:Provider. Use copilot-cli or the parked openai-compatible adapter.");
builder.Services.AddSingleton<IEditorialCache>(new JsonEditorialCache(
    Path.Combine(builder.Environment.ContentRootPath, ".local", "editorial-cache.json")));
builder.Services.AddSingleton<StoryEditorial>();
builder.Services.AddSingleton<PreparedNews>();
builder.Services.AddHttpClient("nse-directory", client =>
{
    client.Timeout = TimeSpan.FromSeconds(20);
    client.MaxResponseContentBufferSize = 1_000_000;
    client.DefaultRequestHeaders.UserAgent.ParseAdd("MarketTea/0.1 (+https://github.com/Zanark/SpillTheMarketTea)");
}).ConfigurePrimaryHttpMessageHandler(() => new HttpClientHandler { AllowAutoRedirect = false });
builder.Services.AddSingleton<IInstrumentDirectory>(services => new NseInstrumentDirectory(
    services.GetRequiredService<IHttpClientFactory>().CreateClient("nse-directory"), services.GetRequiredService<TimeProvider>()));
builder.Services.AddSingleton<IMarketAnalysisCache>(new JsonMarketAnalysisCache(
    Path.Combine(builder.Environment.ContentRootPath, ".local", "market-analysis-cache.json")));
builder.Services.AddSingleton<MarketAnalysis>();
var generationLimit = builder.Configuration.GetValue("Editorial:MaxPreparationsPerRun", 12);
if (generationLimit is < 0 or > 200)
    throw new InvalidOperationException("Editorial:MaxPreparationsPerRun must be 0 (continuous, provider quota still applies) or between 1 and 200.");
builder.Services.AddSingleton(new NewsPreparationOptions(generationLimit, builder.Configuration["Editorial:PriorityStoryUrl"]));
builder.Services.AddHostedService<NewsPreparationWorker>();
if (enableMarketAnalysis)
    builder.Services.AddHostedService<MarketAnalysisWorker>();
string[] readerOrigins = ["http://127.0.0.1:3100", "http://localhost:3100",
    "http://127.0.0.1:3101", "http://localhost:3101", "http://127.0.0.1:5100", "http://localhost:5100"];
builder.Services.AddCors(options => options.AddDefaultPolicy(policy =>
    policy.WithOrigins(readerOrigins).WithMethods("GET", "POST")
        .WithHeaders("Content-Type", "X-Market-Tea-Editorial")));
builder.Services.AddProblemDetails();
var app = builder.Build();
if (!enableMarketAnalysis)
    app.Services.GetRequiredService<MarketAnalysis>().Pause(new("MARKET_ANALYSIS_DISABLED",
        "Optional per-story stock analysis is disabled to reserve the shared allowance for batch Tea. Existing validated analyses remain readable."));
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
app.UseDefaultFiles();
app.UseStaticFiles();
app.MapOpenApi();
app.MapGet("/health", () => Results.Ok(new { status = "ok", scope = "api-process-only" }));
app.MapGet("/api/v1/stories", async (PreparedNews prepared, MarketAnalysis analysis, HttpContext context, ILogger<Program> logger, CancellationToken token) =>
{
    context.Response.Headers.CacheControl = "no-store";
    try
    {
        var result = await prepared.ReadAsync(token);
        var analyses = new Dictionary<string, MarketAnalysisState>(StringComparer.Ordinal);
        foreach (var article in result.Source.Articles)
            analyses[article.Url.AbsoluteUri] = await analysis.ReadAsync(article.Url.AbsoluteUri, false, token);
        return Results.Ok(ToPayload(result.Source, editorials: result.Editorials, preparation: result.Preparation, analyses: analyses));
    }
    catch (SourceUnavailableException error)
    {
        logger.LogWarning(error, "News source unavailable: {ReasonCode}: {Message}", error.ReasonCode, error.Message);
        return Results.Problem(statusCode: StatusCodes.Status503ServiceUnavailable,
            title: "News source unavailable", detail: error.Message,
            extensions: new Dictionary<string, object?> { ["reasonCode"] = error.ReasonCode });
    }
    catch (EditorialException error)
    {
        logger.LogWarning(error, "Prepared reader unavailable: {Code}", error.Code);
        return Results.Problem(statusCode: error.StatusCode, title: "Prepared reader unavailable", detail: error.Message,
            extensions: new Dictionary<string, object?> { ["reasonCode"] = error.Code });
    }
}).WithName("GetCurrentStories");
app.MapGet("/api/v1/stories/lookup", async (string url, IStoryArchive archive, StoryEditorial editorial, HttpContext context,
    MarketAnalysis analysis, ILogger<Program> logger, CancellationToken token) =>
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
        var state = await editorial.ReadAsync(url, false, token);
        if (state?.Editorial is null)
            return Results.Problem(statusCode: 404, title: "No completed Tea in the local archive",
                detail: "The saved original report remains available. No unfinished story was presented.");
        return Results.Ok(ToPayload(new NewsSnapshot([stored.Article], stored.ReceivedAt, 0)
        {
            Source = stored.Source,
            SourceUrl = stored.SourceUrl,
            DataStatus = stored.DataStatus
        }, archived: true, editorials: new Dictionary<string, EditorialState> { [url] = state },
            analyses: new Dictionary<string, MarketAnalysisState> { [url] = await analysis.ReadAsync(url, false, token) }));
    }
    catch (SourceUnavailableException error)
    {
        logger.LogWarning(error, "Archive unavailable: {ReasonCode}", error.ReasonCode);
        return Results.Problem(statusCode: 503, title: "Local archive unavailable", detail: error.Message);
    }
    catch (EditorialException error)
    {
        logger.LogWarning(error, "Archived Tea unavailable: {Code}", error.Code);
        return Results.Problem(statusCode: error.StatusCode, title: "Archived Tea unavailable", detail: error.Message);
    }
});
app.MapGet("/api/v1/markets/quotes", () => Results.Problem(
    statusCode: StatusCodes.Status503ServiceUnavailable, title: "Real-time market feed not connected",
    detail: "No authorized public real-time display and redistribution provider is configured. No prices were invented.",
    extensions: new Dictionary<string, object?> { ["reasonCode"] = "MARKET_ENTITLEMENT_REQUIRED" }));
app.MapGet("/api/v1/categories", () => Results.Ok(new[] { "Markets", "Companies", "Economy" }));
app.MapMethods("/api/v1/editorial", ["GET", "POST"], async (string url, StoryEditorial editorial,
    HttpContext context, ILogger<Program> logger, CancellationToken token) =>
{
    context.Response.Headers.CacheControl = "no-store";
    var generate = HttpMethods.IsPost(context.Request.Method);
    var origin = context.Request.Headers.Origin.ToString();
    if (generate && (context.Request.Headers["X-Market-Tea-Editorial"] != "1"
        || (origin.Length > 0 && !readerOrigins.Contains(origin, StringComparer.Ordinal))))
        return Results.Problem(statusCode: 403, title: "Generation requires the local reader's request header and origin.");
    if (generate && writerProvider == "copilot-cli")
        return Results.Problem(statusCode: 405, title: "Copilot preparation is background-owned",
            detail: "Read completed stories from the prepared collection. Direct generation cannot bypass the durable shared call allowance.");
    if (url.Length > 2048 || !Uri.TryCreate(url, UriKind.Absolute, out var uri) || uri.Scheme != "https")
        return Results.Problem(statusCode: 400, title: "An archived source URL is required.");
    try
    {
        var result = await editorial.ReadAsync(url, generate, token);
        return result is null ? Results.Problem(statusCode: 404, title: "Story not in the Indian-market archive.")
            : Results.Ok(result);
    }
    catch (EditorialException error)
    {
        logger.LogWarning(error, "Editorial unavailable: {Code}", error.Code);
        return Results.Problem(statusCode: error.StatusCode, title: "AI writer unavailable", detail: error.Message,
            extensions: new Dictionary<string, object?> { ["reasonCode"] = error.Code });
    }
    catch (SourceUnavailableException error)
    {
        logger.LogWarning(error, "Editorial source archive unavailable: {Code}", error.ReasonCode);
        return Results.Problem(statusCode: 503, title: "Source archive unavailable", detail: error.Message);
    }
});
app.Run();

static object ToPayload(NewsSnapshot result, bool archived = false,
    IReadOnlyDictionary<string, EditorialState>? editorials = null, NewsPreparation? preparation = null,
    IReadOnlyDictionary<string, MarketAnalysisState>? analyses = null) => new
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
        preparation,
        articles = result.Articles.Select(article => new
        {
            title = article.Title,
            url = article.Url.AbsoluteUri,
            domain = article.Url.Host,
            seendate = article.FirstSeenAt.UtcDateTime.ToString("yyyyMMdd'T'HHmmss'Z'", CultureInfo.InvariantCulture),
            publishedAt = article.PublishedAt,
            publisher = article.Publisher,
            excerpt = article.Excerpt,
            image = article.Image,
            imageError = article.ImageError,
            feedUrl = article.FeedUrl?.AbsoluteUri,
            feedUrls = article.FeedUrls.Select(url => url.AbsoluteUri),
            stockMentions = ListedStocks.Match(article),
            editorial = editorials?.GetValueOrDefault(article.Url.AbsoluteUri),
            marketAnalysis = analyses?.GetValueOrDefault(article.Url.AbsoluteUri),
            language = "English"
        })
    };

public partial class Program;
