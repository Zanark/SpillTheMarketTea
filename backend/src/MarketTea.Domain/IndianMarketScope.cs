using System.Text.RegularExpressions;

namespace MarketTea.Domain;

public static class IndianMarketScope
{
    private static readonly Regex Indicators = new(
        @"\b(India|Indian|NSE|BSE|RBI|SEBI|Nifty|Sensex|rupees?|INR|Dalal Street|FIIs?|FPIs?|DIIs?|GST|UPI|e-way|Aadhaar|Reliance|HDFC|ICICI|Infosys|TCS|Tata|Adani|Wipro|Bharti|Bajaj|Mahindra|Maruti|Hindustan|Vedanta|ITC|SBI|Zomato|Swiggy)\b|₹",
        RegexOptions.IgnoreCase | RegexOptions.CultureInvariant,
        TimeSpan.FromMilliseconds(100));

    public static bool Matches(string title, string? excerpt) => Indicators.IsMatch(title + " " + excerpt);
}
