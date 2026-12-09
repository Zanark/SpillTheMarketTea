import type { StockMention, Story } from "./news";

export type MarketCandidate = {
  symbol: string; companyName: string; relationship: "direct" | "indirect";
  channel: "operations" | "supply-chain" | "competition" | "demand" | "costs" | "regulation" | "financing" | "sector-sentiment";
  direction: "potential-upside" | "potential-downside" | "unclear";
  businessContext: string; rationale: string; condition: string; counterCase: string; evidenceQuote: string;
  horizon: "near-term" | "longer-term" | "unspecified"; confidence: "low" | "moderate";
};
export type MarketAnalysisState = {
  status: "pending" | "failed" | "unavailable" | "ready";
  error: { code: string; message: string } | null;
  analysis: {
    key: string; model: string; modelRevision: string; promptVersion: string; generatedAt: string;
    listing: { sourceUrl: string; observedAt: string; fingerprint: string };
    summary: string; stocks: { stock: StockMention; analysis: MarketCandidate }[];
  } | null;
};

const NSE_DIRECTORY = "https://archives.nseindia.com/content/equities/EQUITY_L.csv";
export class MarketAnalysisParseError extends Error {}
const record = (value: unknown): value is Record<string, unknown> => value !== null && typeof value === "object" && !Array.isArray(value);
const text = (value: unknown, length: number): value is string => typeof value === "string" && value.trim().length > 0
  && value.length <= length && !/[<>]/.test(value);
const hash = (value: unknown): value is string => typeof value === "string" && /^[a-f0-9]{64}$/.test(value);
const date = (value: unknown): value is string => text(value, 50) && Number.isFinite(Date.parse(value))
  && Date.parse(value) <= Date.now() + 60_000;
const identity = (value: string) => value.toUpperCase().split(/[\s.,\-()&]+/).filter(word => word && !["LTD", "LIMITED"].includes(word)).join("");
function choice<T extends string>(value: unknown, values: readonly T[]): value is T {
  return typeof value === "string" && values.some(item => item === value);
}

export function parseMarketAnalysis(value: unknown, story: Pick<Story, "title" | "excerpt">): MarketAnalysisState {
  const invalid = () => new MarketAnalysisParseError("The backend returned an invalid market-analysis receipt. No stock hypothesis was substituted.");
  if (!record(value) || !choice(value.status, ["pending", "failed", "unavailable", "ready"])) throw invalid();
  let error: MarketAnalysisState["error"] = null;
  if (value.error !== null) {
    if (!record(value.error) || !text(value.error.code, 100) || !text(value.error.message, 1500)) throw invalid();
    error = { code: value.error.code, message: value.error.message };
  }
  if (value.status !== "ready") {
    if (value.analysis !== null || (value.status !== "pending" && !error)) throw invalid();
    return { status: value.status, analysis: null, error };
  }
  const entry = value.analysis;
  if (error || !record(entry) || !hash(entry.key) || !text(entry.model, 200) || !text(entry.modelRevision, 200)
    || !text(entry.promptVersion, 80) || !date(entry.generatedAt) || !text(entry.summary, 1000)
    || !record(entry.listing) || entry.listing.sourceUrl !== NSE_DIRECTORY || !date(entry.listing.observedAt)
    || !hash(entry.listing.fingerprint) || Date.parse(entry.listing.observedAt) > Date.parse(entry.generatedAt) + 60_000
    || !Array.isArray(entry.stocks) || entry.stocks.length > 8) throw invalid();
  const source = `${story.title}\n${story.excerpt ?? ""}`, seen = new Set<string>();
  const stocks = entry.stocks.map((item: unknown): NonNullable<MarketAnalysisState["analysis"]>["stocks"][number] => {
    if (!record(item) || !record(item.stock) || !record(item.analysis)) throw invalid();
    const stock = item.stock, candidate = item.analysis;
    if (!text(stock.symbol, 30) || !/^[A-Z0-9][A-Z0-9&-]*$/.test(stock.symbol) || seen.has(stock.symbol)
      || !text(stock.name, 200) || stock.kind !== "equity" || stock.exchange !== "NSE"
      || candidate.symbol !== stock.symbol || !text(candidate.companyName, 200) || identity(candidate.companyName) !== identity(stock.name)
      || !choice(candidate.relationship, ["direct", "indirect"])
      || !choice(candidate.channel, ["operations", "supply-chain", "competition", "demand", "costs", "regulation", "financing", "sector-sentiment"])
      || !choice(candidate.direction, ["potential-upside", "potential-downside", "unclear"])
      || !text(candidate.businessContext, 500) || !text(candidate.rationale, 600) || !text(candidate.condition, 500)
      || !text(candidate.counterCase, 500) || !text(candidate.evidenceQuote, 1200) || candidate.evidenceQuote.length < 8
      || !source.includes(candidate.evidenceQuote) || !choice(candidate.horizon, ["near-term", "longer-term", "unspecified"])
      || !choice(candidate.confidence, ["low", "moderate"]) || (candidate.relationship === "indirect" && candidate.confidence !== "low")) throw invalid();
    seen.add(stock.symbol);
    return { stock: { symbol: stock.symbol, name: stock.name, aliases: [stock.symbol, stock.name], kind: "equity", exchange: "NSE" },
      analysis: { symbol: stock.symbol, companyName: candidate.companyName, relationship: candidate.relationship,
        channel: candidate.channel, direction: candidate.direction, businessContext: candidate.businessContext,
        rationale: candidate.rationale, condition: candidate.condition, counterCase: candidate.counterCase,
        evidenceQuote: candidate.evidenceQuote, horizon: candidate.horizon, confidence: candidate.confidence } };
  });
  return { status: "ready", error: null, analysis: { key: entry.key, model: entry.model, modelRevision: entry.modelRevision,
    promptVersion: entry.promptVersion, generatedAt: entry.generatedAt, summary: entry.summary, stocks,
    listing: { sourceUrl: NSE_DIRECTORY, observedAt: entry.listing.observedAt, fingerprint: entry.listing.fingerprint } } };
}
