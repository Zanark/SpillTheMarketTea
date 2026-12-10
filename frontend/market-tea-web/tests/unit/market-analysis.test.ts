import { describe, expect, it } from "vitest";
import { parseMarketAnalysis } from "../../lib/market-analysis";

const story = { title: "Isolated Indian aerospace facility proposal", excerpt: "An isolated group proposes a manufacturing facility." };
function ready() {
  const candidate = { symbol: "TESTSYSTEM", companyName: "Example Systems Limited", relationship: "indirect", channel: "competition",
    direction: "potential-downside", businessContext: "Unverified AI background: a hypothetical peer.",
    rationale: "Overlapping products could increase competition.", condition: "The project must be completed and win overlapping customers.",
    counterCase: "The effect could be negligible if the products differ.", evidenceQuote: story.excerpt, horizon: "longer-term", confidence: "low" };
  return { status: "ready", error: null, analysis: { key: "a".repeat(64), model: "isolated-test", modelRevision: "test",
    promptVersion: "market-transmission-v1", generatedAt: new Date().toISOString(), summary: "A conditional competitive effect.",
    listing: { sourceUrl: "https://archives.nseindia.com/content/equities/EQUITY_L.csv", observedAt: new Date().toISOString(), fingerprint: "b".repeat(64) },
    stocks: [{ stock: { symbol: "TESTSYSTEM", name: "Example Systems Limited", kind: "equity", exchange: "NSE" }, analysis: candidate }] } };
}
describe("independent market-analysis contract", () => {
  it("accepts and/ampersand legal-name equivalents but not omitted words", () => {
    const payload = ready();
    payload.analysis.stocks[0].stock.name = "Example & Systems Limited";
    payload.analysis.stocks[0].analysis.companyName = "Example and Systems Limited";
    expect(parseMarketAnalysis(payload, story).status).toBe("ready");
    payload.analysis.stocks[0].analysis.companyName = "Example Systems Limited";
    expect(() => parseMarketAnalysis(payload, story)).toThrow();
  });
  it("retains generation time when a persisted draft gets a later identity verification", () => {
    const payload = ready();
    payload.analysis.generatedAt = new Date(Date.now() - 3_600_000).toISOString();
    expect(parseMarketAnalysis(payload, story).analysis?.generatedAt).toBe(payload.analysis.generatedAt);
    payload.analysis.listing.observedAt = new Date(Date.now() + 120_000).toISOString();
    expect(() => parseMarketAnalysis(payload, story)).toThrow();
  });
  it("accepts a source-anchored indirect equity outside the mention directory", () => {
    expect(parseMarketAnalysis(ready(), story).analysis?.stocks[0].stock.symbol).toBe("TESTSYSTEM");
  });
  it("separates pending, failed, unconfigured and completed-empty analysis", () => {
    expect(parseMarketAnalysis({ status: "pending", analysis: null, error: null }, story).status).toBe("pending");
    for (const status of ["failed", "unavailable"]) expect(parseMarketAnalysis({ status, analysis: null,
      error: { code: "ISOLATED_FAILURE", message: "Analysis unavailable; Tea remains independent." } }, story).status).toBe(status);
    const empty = ready(); empty.analysis.stocks = [];
    expect(parseMarketAnalysis(empty, story).analysis?.stocks).toEqual([]);
  });
  it("rejects invented evidence, mismatched identities, unsupported directions and overconfident indirect claims", () => {
    for (const field of ["evidenceQuote", "symbol", "companyName", "direction", "confidence"]) {
      const payload = ready();
      payload.analysis.stocks[0].analysis[field as keyof typeof payload.analysis.stocks[0]["analysis"]] = "unsupported";
      expect(() => parseMarketAnalysis(payload, story)).toThrow(/invalid market-analysis receipt/);
    }
    const duplicate = ready(); duplicate.analysis.stocks.push(duplicate.analysis.stocks[0]);
    expect(() => parseMarketAnalysis(duplicate, story)).toThrow();
    const wrongSource = ready(); wrongSource.analysis.listing.sourceUrl = "https://example.com/not-an-exchange";
    expect(() => parseMarketAnalysis(wrongSource, story)).toThrow();
  });
});
