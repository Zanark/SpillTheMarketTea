using MarketTea.Application;

public sealed record NewsPreparationOptions(int MaxPreparationsPerRun, string? PriorityStoryUrl = null);

public sealed class NewsPreparationWorker(IServiceScopeFactory scopes, PreparedNews prepared, TimeProvider clock, NewsPreparationOptions options,
    ILogger<NewsPreparationWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var nextSourceCheck = DateTimeOffset.MinValue;
        var attempts = 0;
        var limitReported = false;
        var batchPaused = false;
        while (!stoppingToken.IsCancellationRequested)
        {
            var delay = TimeSpan.FromSeconds(5);
            try
            {
                if (clock.GetUtcNow() >= nextSourceCheck)
                {
                    using var scope = scopes.CreateScope();
                    var snapshot = await scope.ServiceProvider.GetRequiredService<GetCurrentNews>().ExecuteAsync(stoppingToken);
                    await prepared.RefreshAsync(snapshot, stoppingToken);
                    nextSourceCheck = clock.GetUtcNow().AddMinutes(1);
                }
                if (prepared.SupportsBatches)
                {
                    if (!batchPaused && await prepared.PrepareBatchAsync(stoppingToken)) delay = TimeSpan.FromSeconds(1);
                }
                else if (options.MaxPreparationsPerRun == 0 || attempts < options.MaxPreparationsPerRun)
                {
                    try
                    {
                        if (await prepared.PrepareNextAsync(stoppingToken))
                        {
                            attempts++;
                            delay = TimeSpan.FromSeconds(1);
                        }
                    }
                    catch (EditorialException error)
                    {
                        attempts = error.Code == "EDITORIAL_RUN_LIMIT" ? options.MaxPreparationsPerRun : attempts + 1;
                        throw;
                    }
                }
            }
            catch (SourceUnavailableException error)
            {
                prepared.SourceFailed(error);
                logger.LogWarning(error, "Preparation source unavailable: {Code}", error.ReasonCode);
                delay = TimeSpan.FromSeconds(30);
            }
            catch (EditorialException error)
            {
                logger.LogWarning(error, "Story withheld from publication: {Code}", error.Code);
                if (prepared.SupportsBatches && error.Code is "EDITORIAL_RUN_LIMIT" or "EDITORIAL_BUDGET_ERROR")
                {
                    prepared.Pause(new(error.Code, error.Message));
                    batchPaused = true;
                }
                delay = TimeSpan.FromSeconds(30);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            if (options.MaxPreparationsPerRun > 0 && attempts >= options.MaxPreparationsPerRun && !limitReported)
            {
                prepared.Pause(new("EDITORIAL_RUN_LIMIT",
                    $"Preparation paused at this API run's {options.MaxPreparationsPerRun}-attempt limit to bound Copilot usage. Completed Tea remains readable; review the budget before restarting preparation."));
                logger.LogWarning("Preparation paused at this API run's {Limit}-attempt limit. Cached stories remain readable; further Copilot use requires a reviewed restart/budget change.",
                    options.MaxPreparationsPerRun);
                limitReported = true;
            }
            try { await Task.Delay(delay, clock, stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
        }
    }
}
