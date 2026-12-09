using MarketTea.Application;

public sealed class NewsPreparationWorker(IServiceScopeFactory scopes, PreparedNews prepared, TimeProvider clock,
    ILogger<NewsPreparationWorker> logger) : BackgroundService
{
    protected override async Task ExecuteAsync(CancellationToken stoppingToken)
    {
        var nextSourceCheck = DateTimeOffset.MinValue;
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
                if (await prepared.PrepareNextAsync(stoppingToken)) delay = TimeSpan.FromSeconds(1);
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
                delay = TimeSpan.FromSeconds(30);
            }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested)
            {
                break;
            }
            try { await Task.Delay(delay, clock, stoppingToken); }
            catch (OperationCanceledException) when (stoppingToken.IsCancellationRequested) { break; }
        }
    }
}
