using MarketTea.Application;

public sealed class MarketAnalysisWorker(PreparedNews prepared, MarketAnalysis analysis, TimeProvider clock,
    NewsPreparationOptions options, ILogger<MarketAnalysisWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        while (!stoppingToken.IsCancellationRequested)
        {
            try
            {
                var snapshot = await prepared.ReadAsync(stoppingToken);
                await analysis.PrepareNextAsync(snapshot, options.PriorityStoryUrl, stoppingToken);
            }
            catch (EditorialException error)
            {
                logger.LogWarning(error, "Market analysis unavailable; Tea remains independent: {Code}", error.Code);
                if (error.Code is "EDITORIAL_RUN_LIMIT" or "EDITORIAL_BUDGET_ERROR")
                {
                    analysis.Pause(new(error.Code, error.Message));
                    return;
                }
            }
            catch (SourceUnavailableException error)
            {
                logger.LogWarning(error, "Market analysis is waiting for source availability: {Code}", error.ReasonCode);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
            try { await Task.Delay(TimeSpan.FromSeconds(5), clock, stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
        }
    }
}
