using System.Text.Json;
using MarketTea.Application;
using MarketTea.Infrastructure;
using MarketTea.Preparation;

if (args.Length is < 5 or > 7 || args.Skip(5).Any(value => value is not ("--resume" or "--inspect"))
    || args.Skip(5).Distinct().Count() != args.Length - 5)
{
    Console.Error.WriteLine("Usage: MarketTea.Preparation <job-directory> <source-data-directory> <isolated-profile> <copilot-executable> <cli-revision> [--resume] [--inspect]");
    return 2;
}

using var stop = new CancellationTokenSource();
Console.CancelKeyPress += (_, cancel) => { cancel.Cancel = true; stop.Cancel(); };
try
{
    var report = await new SnapshotPreparation(TimeProvider.System, new CopilotCommand()).RunAsync(
        new(args[0], args[1], args[2], args[3], args[4], args.Contains("--resume"), args.Contains("--inspect")), stop.Token);
    Console.WriteLine(JsonSerializer.Serialize(new
    {
        report.Status,
        report.Ready,
        report.Pending,
        report.Failed,
        report.Calls,
        report.Limit,
        report.LastError,
        ReportPath = Path.Combine(Path.GetFullPath(args[0]), args.Contains("--inspect") ? "inspection.json" : "report.json")
    }));
    return report.Status is "complete" or "inspected" ? 0 : 1;
}
catch (Exception error) when (error is IOException or UnauthorizedAccessException or JsonException
    or EditorialException or SourceUnavailableException or InvalidOperationException or OperationCanceledException)
{
    Console.Error.WriteLine($"{error.GetType().Name}: {error.Message}");
    return 1;
}
