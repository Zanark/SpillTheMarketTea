import { describe, expect, it, vi } from "vitest";
import { classify, fetchFeed, filterStories, isStale, parseFeed, parseSeenAt, safeSourceUrl } from "../../lib/news";

const now = Date.parse("2026-12-08T08:00:00Z");
// Isolated test metadata; never imported by application code or exported as news.
const article = { title: "Test company earnings", url: "https://example.com/a", seendate: "20261208T070000Z", language: "English" };

describe("source metadata boundary", () => {
  it("keeps source first-seen separate from receipt and only deduplicates exact URLs", () => {
    const result = parseFeed({ articles: [article, { ...article, url: article.url + "#fragment" }, { ...article, url: "https://example.com/b" }] }, now);
    expect(result.stories).toHaveLength(2);
    expect(result.stories[0].firstSeenAt).toBe("2026-12-08T07:00:00.000Z");
    expect(result.receivedAt).toBe("2026-12-08T08:00:00.000Z");
    expect(result.stories[0].matchedTerms).toEqual(["company", "earnings"]);
  });
  it.each(["javascript:alert(1)", "http://example.com/a", "https://user:pass@example.com/a", "https://127.0.0.1/a", "https://localhost/a", "https://example.local/a", "https://example.com:999/a"])("rejects unsafe source link %s", url => {
    expect(safeSourceUrl(url)).toBeNull();
  });
  it.each(["20260230T070000Z", "20261308T070000Z", "20261208T250000Z", "20261209T070000Z", "invalid"])("rejects invalid/future first-seen time %s", value => {
    expect(parseSeenAt(value, now)).toBeNull();
  });
  it("reports excluded records but never silently accepts an entirely invalid payload", () => {
    expect(parseFeed({ articles: [article, { ...article, language: "Hindi" }, null] }, now).skipped).toBe(2);
    expect(() => parseFeed({ articles: [null] }, now)).toThrow("No returned stories passed");
    expect(() => parseFeed({ unexpected: [] }, now)).toThrow("unexpected response");
    expect(parseFeed({ articles: [] }, now).stories).toEqual([]);
  });
  it("marks the response stale at the exact five-minute boundary", () => {
    expect(isStale("2026-12-08T08:00:00Z", now + 299_999)).toBe(false);
    expect(isStale("2026-12-08T08:00:00Z", now + 300_000)).toBe(true);
  });
  it("preserves API receipt and excluded-record evidence instead of laundering it as a new provider fetch", () => {
    const payload = { articles: [article], receivedAt: "2026-12-08T07:58:00Z", skipped: 3,
      source: "GDELT DOC 2.0", dataStatus: "indexed-news-not-guaranteed-realtime" };
    const result = parseFeed(payload, now, true);
    expect(result.receivedAt).toBe("2026-12-08T07:58:00.000Z");
    expect(result.skipped).toBe(3);
    expect(() => parseFeed({ ...payload, receivedAt: "invalid" }, now, true)).toThrow("invalid source provenance");
    expect(() => parseFeed({ ...payload, skipped: -1 }, now, true)).toThrow("invalid source provenance");
  });
  it("cancels oversized streamed responses rather than reading an unbounded body", async () => {
    const mock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("x".repeat(1_000_001)));
    try { await expect(fetchFeed(new AbortController().signal)).rejects.toThrow("exceeded"); }
    finally { mock.mockRestore(); }
  });
  it("uses neutral concept context for unknown vocabulary instead of an invented explanation", () => {
    expect(classify("Unmatched test headline")).toEqual({ topic: "Economy", conceptId: "economy", matchedTerms: [] });
    const { stories } = parseFeed({ articles: [article] }, now);
    expect(filterStories(stories, "  EARNINGS ")).toHaveLength(1);
    expect(filterStories(stories, "", "Markets")).toHaveLength(0);
  });
  it("fails explicitly on rate limits and malformed JSON without success-shaped fallbacks", async () => {
    const mock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 429 }));
    try {
      await expect(fetchFeed(new AbortController().signal)).rejects.toThrow("rate-limiting");
      mock.mockResolvedValue(new Response("<html>error</html>", { status: 200 }));
      await expect(fetchFeed(new AbortController().signal)).rejects.toThrow("non-JSON");
    } finally { mock.mockRestore(); }
  });
});
