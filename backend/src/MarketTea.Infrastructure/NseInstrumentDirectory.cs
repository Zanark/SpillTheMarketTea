using System.Security.Cryptography;
using System.Text;
using System.Text.RegularExpressions;
using MarketTea.Application;
using MarketTea.Domain;
using Microsoft.VisualBasic.FileIO;

namespace MarketTea.Infrastructure;

public sealed class NseInstrumentDirectory(HttpClient client, TimeProvider clock) : IInstrumentDirectory, IDisposable
{
    private readonly SemaphoreSlim gate = new(1, 1);
    private InstrumentSnapshot? current;

    public async Task<InstrumentSnapshot> ReadAsync(CancellationToken token)
    {
        await gate.WaitAsync(token);
        try
        {
            if (current is not null && clock.GetUtcNow() - current.Receipt.ObservedAt < TimeSpan.FromDays(1)) return current;
            var csv = await client.GetStringAsync(ListedStocks.ReferenceUrl, token);
            current = Parse(csv, clock.GetUtcNow());
            return current;
        }
        catch (Exception error) when (error is HttpRequestException or IOException or MalformedLineException or ArgumentException)
        {
            throw new EditorialException("MARKET_DIRECTORY_UNAVAILABLE",
                "The NSE listing directory could not be verified. No AI-proposed symbol was silently accepted.", inner: error);
        }
        finally { gate.Release(); }
    }

    public static InstrumentSnapshot Parse(string csv, DateTimeOffset observedAt)
    {
        if (csv.Length is < 50 or > 1_000_000) throw new ArgumentException("Invalid directory size.");
        using var parser = new TextFieldParser(new StringReader(csv)) { HasFieldsEnclosedInQuotes = true };
        parser.SetDelimiters(",");
        var headers = parser.ReadFields();
        if (headers is null || headers.Length != 8 || headers[0].TrimStart('\uFEFF') != "SYMBOL" || headers[1] != "NAME OF COMPANY")
            throw new ArgumentException("Invalid NSE directory header.");
        var stocks = new Dictionary<string, ListedStock>(StringComparer.Ordinal);
        while (!parser.EndOfData)
        {
            var fields = parser.ReadFields();
            if (fields is not { Length: 8 } || string.IsNullOrWhiteSpace(fields[1]) || fields[1].Length > 200
                || fields[0].Length is < 1 or > 30
                || fields[0].Any(c => !char.IsAsciiLetterUpper(c) && !char.IsAsciiDigit(c) && c is not ('&' or '-'))
                || !stocks.TryAdd(fields[0], new(fields[0], fields[1], [fields[0], fields[1],
                    Regex.Replace(fields[1], @"\s+(Limited|Ltd\.?)$", "", RegexOptions.IgnoreCase | RegexOptions.CultureInvariant,
                        TimeSpan.FromMilliseconds(100))])))
                throw new ArgumentException("Invalid or duplicate listed identity.");
            if (stocks.Count > 10_000) throw new ArgumentException("Directory exceeds identity bound.");
        }
        if (stocks.Count == 0) throw new ArgumentException("Empty listing directory.");
        return new(stocks, new(ListedStocks.ReferenceUrl, observedAt,
            Convert.ToHexStringLower(SHA256.HashData(Encoding.UTF8.GetBytes(csv)))));
    }

    public void Dispose() => gate.Dispose();
}
