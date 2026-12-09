using MarketTea.Application;

public sealed class MarketAnalysisWorker(PreparedNews prepared, MarketAnalysis analysis, TimeProvider clock,
    NewsPreparationOptions options, ILogger<MarketAnalysisWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var attempted = new HashSet<string>(StringComparer.Ordinal);
        while (!stoppingToken.IsCancellationRequested && attempted.Count < options.MaxPreparationsPerRun)
        {
            try
            {
                var snapshot = await prepared.ReadAsync(stoppingToken);
                if (prepared.SupportsBatches && (snapshot.Preparation.Pending > 0 || snapshot.Preparation.Failed > 0))
                {
                    await Task.Delay(TimeSpan.FromSeconds(5), clock, stoppingToken);
                    continue;
                }
                foreach (var article in snapshot.Source.Articles)
                {
                    var state = await analysis.ReadAsync(article.Url.AbsoluteUri, false, stoppingToken);
                    if (state.Status != "pending" || !attempted.Add(analysis.KeyFor(article))) continue;
                    await analysis.ReadAsync(article.Url.AbsoluteUri, true, stoppingToken);
                    break;
                }
            }
            catch (EditorialException error)
            {
                logger.LogWarning(error, "Market analysis unavailable; Tea remains independent: {Code}", error.Code);
                if (error.Code == "EDITORIAL_RUN_LIMIT") return;
            }
            catch (SourceUnavailableException error)
            {
                logger.LogWarning(error, "Market analysis is waiting for source availability: {Code}", error.ReasonCode);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            try { await Task.Delay(TimeSpan.FromSeconds(5), clock, stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
        }
        if (!stoppingToken.IsCancellationRequested) analysis.Pause();
    }
}
