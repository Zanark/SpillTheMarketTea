using System.Text.RegularExpressions;

namespace MarketTea.Domain;

public sealed record ListedStock(string Symbol, string Name, string[] Aliases, string Kind = "equity", string Exchange = "NSE");

public static class ListedStocks
{
    public const string ReferenceUrl = "https://archives.nseindia.com/content/equities/EQUITY_L.csv";
    public const string Version = "reviewed-instruments-2026-12-09";

    // Reviewed company identities plus benchmark indices, not a complete security master.
    private static readonly ListedStock[] Reviewed =
    [
        new("SENSEX", "SENSEX", ["Sensex"], "index", "BSE"),
        new("NIFTY50", "NIFTY", ["Nifty50", "Nifty 50", "Nifty"], "index"),
        new("ETERNAL", "ETERNAL", ["Eternal"]),
        new("APLAPOLLO", "APL Apollo Tubes", ["APL Apollo", "APLAPOLLO"]),
        new("BEL", "Bharat Electronics", ["Bharat Electronics", "BEL"]),
        new("FORTIS", "Fortis Healthcare", ["Fortis Healthcare", "Fortis"]),
        new("HAL", "Hindustan Aeronautics", ["Hindustan Aeronautics", "HAL"]),
        new("HCLTECH", "HCL Technologies", ["HCL Technologies", "HCLTech"]),
        new("HDFCBANK", "HDFC Bank", ["HDFC Bank", "HDFCBANK"]),
        new("ICICIBANK", "ICICI Bank", ["ICICI Bank", "ICICIBANK"]),
        new("INFY", "Infosys", ["Infosys", "INFY"]),
        new("RELIANCE", "Reliance Industries", ["Reliance Industries", "RIL"]),
        new("STARHEALTH", "Star Health", ["Star Health", "STARHEALTH"]),
        new("TATACONSUM", "Tata Consumer Products", ["Tata Consumer", "TATACONSUM"]),
        new("TATASTEEL", "Tata Steel", ["Tata Steel", "TATASTEEL"]),
        new("TCS", "Tata Consultancy Services", ["Tata Consultancy Services", "TCS"]),
        new("TECHM", "Tech Mahindra", ["Tech Mahindra", "TECHM"]),
        new("UPL", "UPL", ["UPL"]),
        new("WIPRO", "Wipro", ["Wipro"])
    ];

    public static IReadOnlyList<ListedStock> Match(SourceArticle article)
        => Reviewed.Where(stock => Mentions(article, stock)).ToArray();

    public static bool Mentions(SourceArticle article, ListedStock stock)
    {
        var text = article.Title + "\n" + article.Excerpt;
        return stock.Aliases.Any(alias =>
            Regex.Matches(text, @"(?<![\p{L}\p{N}])" + Regex.Escape(alias) + @"(?![\p{L}\p{N}])",
                RegexOptions.IgnoreCase | RegexOptions.CultureInvariant, TimeSpan.FromMilliseconds(100))
                .Any(match => alias != "Nifty" || IsBenchmarkNifty(text, match)));
    }

    private static bool IsBenchmarkNifty(string text, Match match)
    {
        const string qualifiers = @"Bank|IT|Auto|Pharma|Metal|Realty|Energy|FMCG|Financial|Finserv|Midcap|Smallcap|Next|Private|PSU|Healthcare|Consumer|Alpha|Quality|Low|Total|Microcap|Infrastructure|MNC|CPSE|PSE|Services|100|200|500";
        const RegexOptions options = RegexOptions.IgnoreCase | RegexOptions.CultureInvariant;
        return !Regex.IsMatch(text[..match.Index], @"\b(?:" + qualifiers + @")\s+$", options, TimeSpan.FromMilliseconds(100))
            && !Regex.IsMatch(text[(match.Index + match.Length)..], @"^\s+(?:" + qualifiers + @")\b", options, TimeSpan.FromMilliseconds(100));
    }
}
