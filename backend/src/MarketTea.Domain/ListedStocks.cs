using System.Text.RegularExpressions;

namespace MarketTea.Domain;

public sealed record ListedStock(string Symbol, string Name, string[] Aliases);

public static class ListedStocks
{
    public const string ReferenceUrl = "https://archives.nseindia.com/content/equities/EQUITY_L.csv";
    public const string Version = "nse-reviewed-subset-2026-12-08";

    // Names/symbols checked against the official listing; this is not a security master.
    private static readonly ListedStock[] Reviewed =
    [
        new("APLAPOLLO", "APL Apollo Tubes", ["APL Apollo", "APLAPOLLO"]),
        new("HCLTECH", "HCL Technologies", ["HCL Technologies", "HCLTech"]),
        new("HDFCBANK", "HDFC Bank", ["HDFC Bank", "HDFCBANK"]),
        new("ICICIBANK", "ICICI Bank", ["ICICI Bank", "ICICIBANK"]),
        new("INFY", "Infosys", ["Infosys", "INFY"]),
        new("RELIANCE", "Reliance Industries", ["Reliance Industries", "RIL"]),
        new("TATASTEEL", "Tata Steel", ["Tata Steel", "TATASTEEL"]),
        new("TCS", "Tata Consultancy Services", ["Tata Consultancy Services", "TCS"]),
        new("TECHM", "Tech Mahindra", ["Tech Mahindra", "TECHM"]),
        new("WIPRO", "Wipro", ["Wipro"])
    ];

    public static IReadOnlyList<ListedStock> Match(SourceArticle article)
    {
        var text = article.Title + "\n" + article.Excerpt;
        return Reviewed.Where(stock => stock.Aliases.Any(alias =>
            Regex.IsMatch(text, @"(?<![\p{L}\p{N}])" + Regex.Escape(alias) + @"(?![\p{L}\p{N}])",
                RegexOptions.IgnoreCase | RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(100)))).ToArray();
    }
}
