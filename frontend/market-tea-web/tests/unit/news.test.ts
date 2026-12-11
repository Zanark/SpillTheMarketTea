import { describe, expect, it, vi } from "vitest";
import { classify, fetchFeed, filterStories, isStale, parseFeed, parseSeenAt, publisherImage, safeSourceUrl, stockMentions } from "../../lib/news";
import { reportedMovement, storyBadges } from "../../lib/story-badges";
import { RSS_CATALOG_URL, RSS_SOURCES } from "../../lib/rss-sources";
import { withPreparedEditorial } from "../fixtures/prepared";

const now = Date.parse("2026-12-08T08:00:00Z");
// Isolated test metadata; never imported by application code or exported as news.
const article = { title: "Test company earnings", url: "https://example.com/a", seendate: "20261208T070000Z", language: "English" };

describe("reported instrument badges", () => {
  const eternal = { symbol: "ETERNAL", name: "ETERNAL" };
  it("finds benchmark indices and named defence shares without backend instrument metadata", () => {
    expect(storyBadges({ title: "Sensex jumps; Nifty 50 falls" }).map(badge => [badge.code, badge.kind, badge.arrow]))
      .toEqual([["SENSEX", "index", "up"], ["NIFTY50", "index", "down"]]);
    expect(storyBadges({ title: "Bank Nifty falls while Nifty IT climbs" }).some(badge => badge.code === "NIFTY50")).toBe(false);
    expect(storyBadges({ title: "HAL, BEL, Mazagon Dock and Astra Microwave in focus" }).map(badge => badge.code).sort())
      .toEqual(["ASTRAMICRO", "BEL", "HAL", "MAZDOCK"]);
  });
  it("finds all four named jewellers without market analysis and does not assign individual moves", () => {
    const badges = storyBadges({ title: "Titan, Kalyan Jewellers, PC Jeweller to Lalithaa: Jewellery stocks dip up to 5%; buy or wait?" });
    expect(badges.map(badge => [badge.code, badge.arrow, badge.mentioned, badge.movement])).toEqual(
      ["TITAN", "KALYANKJIL", "PCJEWELLER", "LALITHAA"].map(code => [code, "down", true, null]));
    expect(badges.every(badge => badge.label.includes("individual move not stated"))).toBe(true);
  });
  it("uses excerpt mentions and distinguishes similar company names", () => {
    const story = { title: "Tata Motors to hike commercial vehicle prices", excerpt: "SpiceJet and SBI Mutual Fund were also mentioned." };
    expect(storyBadges(story).map(badge => [badge.code, badge.exchange])).toEqual([["TMCV", "NSE"], ["SPICEJET", "BSE"]]);
    expect(storyBadges({ title: "Tata Motors Passenger Vehicles update" }).some(badge => badge.code === "TMCV")).toBe(false);
  });
  it("uses neutral issuer badges for named IPOs without inventing trading tickers", () => {
    const badges = storyBadges({ title: "PRISM (Oravel Stays) and Atomberg Technologies IPO anchor books" });
    expect(badges.map(({ code, kind, movement }) => ({ code, kind, movement }))).toEqual([
      { code: "OYO IPO", kind: "ipo", movement: null }, { code: "Atomberg IPO", kind: "ipo", movement: null },
    ]);
    expect(storyBadges({ title: "OYO parent names a new executive" })).toEqual([]);
  });
  it("keeps a publisher instrument when the editorial mention list is empty", () => {
    const badges = storyBadges({ title: "ETERNAL shares rose 3%", stockMentions: [eternal],
      editorial: { status: "not-generated", configured: true, stocks: [], editorial: null } });
    expect(badges).toMatchObject([{ code: "ETERNAL", mentioned: true, arrow: "up", movement: { direction: "up" } }]);
  });
  it("binds the explicit move to each named instrument, including the Nifty50 alias", () => {
    const story = { title: "Isolated India market: Sensex up 100 points, Nifty near 25000; Eternal shares up 6%",
      excerpt: "Sensex and Nifty50 traded modestly higher." };
    for (const stock of [{ symbol: "SENSEX", name: "SENSEX" }, { symbol: "NIFTY50", name: "NIFTY" }, eternal]) {
      const move = reportedMovement(story, stock);
      expect(move?.direction).toBe("up");
      expect(`${story.title}\n${story.excerpt}`).toContain(move?.quote);
    }
    const mixed = { title: "ETERNAL shares up 6%, TCS shares down 2%" };
    expect(reportedMovement(mixed, eternal)?.direction).toBe("up");
    expect(reportedMovement(mixed, { symbol: "TCS", name: "Tata Consultancy Services" })?.direction).toBe("down");
    expect(reportedMovement({ title: "Bank Nifty rose 2%, Nifty50 fell 1%" },
      { symbol: "NIFTY50", name: "NIFTY" })?.direction).toBe("down");
  });
  it("does not turn financial growth, forecasts, unknowns or conflicting observations into a reported share move", () => {
    for (const title of ["ETERNAL revenue up 6%", "ETERNAL shares may rise 6%", "An analyst expects ETERNAL shares up 6%",
      "ETERNAL shares up 6%?", "Will ETERNAL shares rise 6%?", "ETERNAL shares up 6% is not confirmed",
      "ETERNAL shares unchanged", "ETERNAL shares up 6% then down 2%", "ETERNAL shares up 6%, ETERNAL shares down 2%",
      "SUPERETERNAL shares up 6%"]) {
      expect(reportedMovement({ title }, eternal)).toBeNull();
    }
    expect(reportedMovement({ title: "ETERNAL shares up 6%", excerpt: "ETERNAL shares down 2%" }, eternal)).toBeNull();
  });
  it("preserves reviewed index metadata but rejects malformed or duplicated identities", () => {
    const stock = { symbol: "SENSEX", name: "SENSEX", kind: "index", exchange: "BSE", aliases: ["Sensex"] };
    expect(stockMentions([stock])).toEqual([stock]);
    for (const invalid of [{ ...stock, kind: "company" }, { ...stock, exchange: "unknown" }, { ...stock, aliases: [false] }]) {
      expect(() => stockMentions([invalid])).toThrow("Invalid reviewed");
    }
    expect(() => stockMentions([stock, stock])).toThrow("Invalid reviewed");
  });
});

describe("source metadata boundary", () => {
  it("admits only original image paths from the matching reviewed publisher", () => {
    const image = { url: "https://www.livemint.com/lm-img/test.jpg?width=640", caption: "Isolated caption", credit: "Isolated credit" };
    expect(publisherImage(image, RSS_SOURCES[0].url)).toEqual({ image });
    expect(publisherImage({ url: "https://bl-i.thgim.com/public/test.webp" }, RSS_SOURCES[3].url).image?.url)
      .toBe("https://bl-i.thgim.com/public/test.webp");
    for (const invalid of [
      { ...image, url: "https://www.livemint.com.attacker.example/lm-img/test.jpg" },
      { ...image, url: "http://www.livemint.com/lm-img/test.jpg" },
      { ...image, url: "https://www.livemint.com/not-image/test.jpg" },
      { ...image, url: "https://www.livemint.com/lm-img/test.svg" },
      { ...image, url: "https://user:password@www.livemint.com/lm-img/test.jpg" },
      { ...image, url: "https://bl-i.thgim.com/public/test.jpg" },
      { ...image, caption: "x".repeat(301) },
      { ...image, credit: 3 },
    ]) expect(publisherImage(invalid, RSS_SOURCES[0].url)).toMatchObject({ imageError: expect.stringContaining("withheld") });
    expect(publisherImage(image)).toMatchObject({ imageError: expect.stringContaining("withheld") });
  });
  it("retains a valid story when its optional image is withheld and does not invent an image for legacy records", () => {
    const original = { ...article, url: "https://www.livemint.com/test", publishedAt: "2026-12-08T06:00:00Z",
      publisher: "Mint", excerpt: "Isolated source excerpt", feedUrl: RSS_SOURCES[0].url };
    const payload = { articles: [original], receivedAt: "2026-12-08T07:58:00Z", skipped: 0, source: "Mint RSS",
      sourceUrl: "https://www.livemint.com/rss", dataStatus: "publisher-rss-personal-use-not-realtime", market: "IN",
      marketExcluded: 0, feeds: [] };
    expect(parseFeed(payload, now, true).stories[0].image).toBeUndefined();
    const image = { url: "https://www.livemint.com/lm-img/test.jpg", credit: "Isolated credit" };
    expect(parseFeed({ ...payload, articles: [{ ...original, image }] }, now, true).stories[0].image).toEqual(image);
    const result = parseFeed({ ...payload, articles: [{ ...original, image: { url: "https://example.com/other.jpg" } }] }, now, true);
    expect(result.stories[0]).toMatchObject({ title: original.title, imageError: expect.stringContaining("withheld") });
    expect(result.stories[0].image).toBeUndefined();
    expect(result.skipped).toBe(0);
  });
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
    vi.stubEnv("NEXT_PUBLIC_API_ORIGIN", "http://127.0.0.1:5100");
    const cancel = vi.fn();
    const body = new ReadableStream({
      start(controller) { controller.enqueue(new Uint8Array(8_000_001).fill(120)); },
      cancel,
    });
    const mock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(body));
    try {
      await expect(fetchFeed(new AbortController().signal)).rejects.toThrow("exceeded");
      expect(mock).toHaveBeenCalledExactlyOnceWith("http://127.0.0.1:5100/api/v1/stories", expect.objectContaining({ credentials: "omit" }));
      expect(cancel).toHaveBeenCalledOnce();
    } finally { mock.mockRestore(); vi.unstubAllEnvs(); }
  });
  it("accepts embedded completed Tea and keeps preparation failures out of the story list", () => {
    const prepared = withPreparedEditorial(article);
    const preparation = { pending: 2, failed: 1, lastError: { code: "EDITORIAL_TIMEOUT", message: "No partial story was published." } };
    const result = parseFeed({ articles: [prepared], preparation, receivedAt: "2026-12-08T07:58:00Z", skipped: 0,
      source: "GDELT DOC 2.0", dataStatus: "indexed-news-not-guaranteed-realtime" }, now, true);
    expect(result.stories[0].editorial?.editorial?.draft.happened.text).toBe(article.title);
    expect(result.preparation).toEqual(preparation);
    expect(result.stories).toHaveLength(1);
  });
  it("rejects unfinished published stories, mismatched source anchors and malformed preparation receipts", () => {
    const prepared = withPreparedEditorial(article);
    const payload = { articles: [prepared], preparation: { pending: 0, failed: 0, lastError: null },
      receivedAt: "2026-12-08T07:58:00Z", skipped: 0, source: "GDELT DOC 2.0",
      dataStatus: "indexed-news-not-guaranteed-realtime" };
    expect(() => parseFeed({ ...payload, articles: [article] }, now, true)).toThrow("unfinished");
    expect(() => parseFeed({ ...payload, articles: [{ ...prepared,
      editorial: { status: "not-generated", configured: true, stocks: [], editorial: null } }] }, now, true)).toThrow("unfinished");
    expect(() => parseFeed({ ...payload, articles: [{ ...prepared, title: "An entirely different isolated report" }] }, now, true)).toThrow("invalid evidence receipt");
    for (const preparation of [
      { pending: -1, failed: 0, lastError: null },
      { pending: 0, failed: 251, lastError: null },
      { pending: 0, failed: 1, lastError: { code: "bad code", message: "Failure" } },
    ]) expect(() => parseFeed({ ...payload, preparation }, now, true)).toThrow("invalid preparation receipt");
  });
  it("preserves publisher excerpts, publication and observation times with explicit partial-feed receipts", () => {
    const publisherArticle = { ...article, url: "https://www.livemint.com/test", publishedAt: "2026-12-08T06:00:00Z",
      publisher: "Mint", excerpt: "Isolated publisher excerpt.", feedUrl: "https://www.livemint.com/rss/markets" };
    const payload = { articles: [publisherArticle], receivedAt: "2026-12-08T07:58:00Z", skipped: 0,
      source: "Mint RSS", sourceUrl: "https://www.livemint.com/rss", dataStatus: "publisher-rss-personal-use-not-realtime", market: "IN", marketExcluded: 2,
      archived: true, feeds: [{ name: "Mint Companies", url: "https://www.livemint.com/rss/companies",
        status: "unavailable", error: "Mint Companies: HTTP 503." }] };
    const result = parseFeed(payload, now, true);
    expect(result.stories[0]).toMatchObject({ publishedAt: "2026-12-08T06:00:00.000Z",
      firstSeenAt: "2026-12-08T07:00:00.000Z", excerpt: publisherArticle.excerpt, publisher: "Mint", archived: true });
    expect(result.receivedAt).toBe("2026-12-08T07:58:00.000Z");
    expect(result.feeds?.[0].status).toBe("unavailable");
    expect(result.marketExcluded).toBe(2);
    expect(() => parseFeed({ ...payload, market: "US" }, now, true)).toThrow("invalid source provenance");
    const duplicates = parseFeed({ ...payload, articles: [{ ...publisherArticle, publishedAt: "invalid" }, publisherArticle] }, now, true);
    expect(duplicates.stories).toHaveLength(1);
    expect(duplicates.skipped).toBe(1);
    expect(() => parseFeed({ ...payload, dataStatus: "realtime" }, now, true)).toThrow("invalid source provenance");
    expect(() => parseFeed({ ...payload, articles: [{ ...publisherArticle, publishedAt: "invalid" }] }, now, true)).toThrow("No returned stories");
    expect(() => parseFeed({ ...payload, feeds: [{ ...payload.feeds[0], url: "https://example.com/rss" }] }, now, true)).toThrow("feed receipts");
  });
  it("uses neutral concept context for unknown vocabulary instead of an invented explanation", () => {
    expect(classify("Unmatched test headline")).toEqual({ topic: "Economy", conceptId: "economy", matchedTerms: [] });
    const { stories } = parseFeed({ articles: [article] }, now);
    expect(filterStories(stories, "  EARNINGS ")).toHaveLength(1);
    expect(filterStories(stories, "", "Markets")).toHaveLength(0);
  });
  it("accepts reviewed second-publisher provenance and cross-listed channels, but rejects mismatched publishers and memberships", () => {
    const source = RSS_SOURCES[3];
    const publisherArticle = { ...article, url: "https://www.thehindubusinessline.com/test",
      publishedAt: "2026-12-08T06:00:00Z", publisher: source.publisher, excerpt: "Isolated BusinessLine excerpt.",
      feedUrl: source.url, feedUrls: [source.url, RSS_SOURCES[4].url] };
    const payload = { articles: [publisherArticle], receivedAt: "2026-12-08T07:58:00Z", skipped: 0,
      source: "Mint + BusinessLine RSS", sourceUrl: RSS_CATALOG_URL,
      dataStatus: "publisher-rss-personal-use-not-realtime", market: "IN", marketExcluded: 0, feeds: [] };
    const result = parseFeed(payload, now, true);
    expect(result.stories[0]).toMatchObject({ publisher: "BusinessLine", feedUrls: [source.url, RSS_SOURCES[4].url] });
    for (const invalid of [
      { publisher: "Mint" },
      { url: "https://example.com/test" },
      { feedUrls: [source.url, RSS_SOURCES[0].url] },
      { feedUrls: [RSS_SOURCES[4].url] },
      { feedUrls: ["https://example.com/rss"] },
    ]) {
      expect(() => parseFeed({ ...payload, articles: [{ ...publisherArticle, ...invalid }] }, now, true)).toThrow("No returned stories");
    }
  });
  it.each(RSS_SOURCES.slice(6))("accepts $name provenance and preserves its cross-listed membership", source => {
    const publisherArticle = { ...article, url: "https://www.livemint.com/test-expanded-channel",
      publishedAt: "2026-12-08T06:00:00Z", publisher: source.publisher, excerpt: "Isolated expanded-channel regression.",
      feedUrl: source.url, feedUrls: [source.url, RSS_SOURCES[0].url] };
    const payload = { articles: [publisherArticle], receivedAt: "2026-12-08T07:58:00Z", skipped: 0,
      source: "Mint + BusinessLine RSS", sourceUrl: RSS_CATALOG_URL,
      dataStatus: "publisher-rss-personal-use-not-realtime", market: "IN", marketExcluded: 0, feeds: [] };
    expect(parseFeed(payload, now, true).stories[0]).toMatchObject({
      publisher: "Mint", feedUrls: [source.url, RSS_SOURCES[0].url],
    });
  });
  it("fails explicitly on rate limits and malformed JSON without success-shaped fallbacks", async () => {
    vi.stubEnv("NEXT_PUBLIC_API_ORIGIN", "http://127.0.0.1:5100");
    const mock = vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response("", { status: 429 }));
    try {
      await expect(fetchFeed(new AbortController().signal)).rejects.toThrow("rate-limiting");
      mock.mockResolvedValue(new Response("<html>error</html>", { status: 200 }));
      await expect(fetchFeed(new AbortController().signal)).rejects.toThrow("non-JSON");
      expect(mock).toHaveBeenCalledTimes(2);
      for (const [endpoint] of mock.mock.calls) expect(endpoint).toBe("http://127.0.0.1:5100/api/v1/stories");
    } finally { mock.mockRestore(); vi.unstubAllEnvs(); }
  });
});
