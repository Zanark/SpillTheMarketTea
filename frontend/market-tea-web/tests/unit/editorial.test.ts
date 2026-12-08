import { describe, expect, it } from "vitest";
import { buildEditorial, classifyEvent } from "../../lib/editorial";
import { classify, type Story } from "../../lib/news";

// Synthetic event evidence is confined to this test suite, never served as app news.
const makeStory = (title: string, excerpt?: string): Story => ({
  id: "https://www.livemint.com/test-only", url: "https://www.livemint.com/test-only",
  title, excerpt, publisher: "Mint", feedUrl: "https://www.livemint.com/rss/companies",
  domain: "livemint.com", firstSeenAt: "2026-12-08T10:00:00Z", ...classify(title),
});

const fixtures = [
  { kind: "earnings", title: "TestCo quarterly profit rises", excerpt: "TestCo reported quarterly revenue of Rs 120 crore and profit of Rs 9 crore, compared with Rs 7 crore a year earlier." },
  { kind: "acquisition", title: "TestCo acquisition of SampleCo announced", excerpt: "TestCo agreed to acquire a 51% stake in SampleCo for Rs 300 crore, subject to regulatory approval. Closing is expected next year." },
  { kind: "layoffs", title: "TestCo layoffs announced", excerpt: "TestCo announced job cuts affecting 120 roles in its India division. The company said it would provide notice and employee support." },
  { kind: "rbi", title: "RBI holds repo rate", excerpt: "The RBI held the repo rate unchanged at 6.5% following its policy meeting. The committee retained its existing policy stance." },
  { kind: "fed", title: "Fed cuts rates; Indian investors watch", excerpt: "The Federal Reserve cut interest rates by 25 basis points at its meeting. The statement described the decision and policy outlook." },
  { kind: "ipo", title: "TestCo IPO opens this week", excerpt: "TestCo announced an IPO price band of Rs 100-110 per share. The issue includes a Rs 200 crore fresh issue and an offer for sale." },
  { kind: "markets", title: "Sensex ends lower", excerpt: "The Sensex closed 71 points lower in the reported session. The publisher attributed the decline to selling in banking shares." },
  { kind: "regulatory", title: "SEBI alleges disclosure breach", excerpt: "SEBI issued a notice alleging a disclosure breach by TestCo. The company contested the allegation and said it would respond." },
  { kind: "economy", title: "India GDP growth reported", excerpt: "India reported GDP growth of 6.1% for the period covered by the release. The comparison uses the same quarter of the previous year." },
];

describe("source-grounded editorial", () => {
  it.each(fixtures)("classifies $kind and preserves complete attributed source evidence", ({ kind, title, excerpt }) => {
    const story = makeStory(title, excerpt);
    const result = buildEditorial(story);
    expect(result.classification.kind).toBe(kind);
    expect(result.kind).toBe("rss-briefing");
    expect(result.facts).toHaveLength(1);
    for (const fact of result.facts) {
      expect(story.excerpt!.slice(fact.start, fact.end)).toBe(fact.quote);
      expect(fact.quote).toBe(excerpt);
      expect(fact.sourceUrl).toBe(story.url);
    }
    expect(result.sourceText).toBe(excerpt);
    expect(result.simple.play).toMatch(/Imagine/);
    expect(result.hook).not.toContain(title);
    expect(result.missing).toBeNull();
  });
  it("keeps Fed context ahead of index vocabulary without inventing the decision in the owner's example", () => {
    const story = makeStory("How US Fed rate hike decision will impact Sensex, Nifty? What recent FOMC outcomes suggest for Indian stock markets",
      "Indian investors are watching the Fed for clues about how long interest rates will stay high. Higher US rates could pressure the rupee and foreign flows.");
    expect(classify(story.title).conceptId).toBe("fed-india");
    const result = buildEditorial(story);
    expect(result.classification.kind).toBe("fed");
    expect(result.conceptId).toBe("fed-india");
    expect(result.kind).toBe("limited");
    expect(result.facts).toEqual([]);
    expect(result.sourceText).toBe(story.excerpt);
    expect(result.simple.play).toContain("game coins");
    expect(result.missing).toContain("No confirmed Fed rate decision");
  });
  it.each([
    "The Fed is expected to cut interest rates by 25 basis points next week. Analysts are awaiting the announcement.",
    "The Fed has not cut interest rates by 25 basis points. The report discusses how investors interpreted the announcement.",
    "The Fed raised concerns about interest rates during a meeting. Officials discussed a range of possible economic outcomes.",
    "The RBI survey shows inflation expectations rose to 10% for the next quarter. This is a household survey, not a policy announcement.",
  ])("does not promote a forecast, denial, concern or survey into a policy decision: %s", excerpt => {
    expect(buildEditorial(makeStory("Fed and RBI policy outlook", excerpt)).kind).toBe("limited");
  });
  it("does not invent a story from only a headline, a tiny excerpt or an unknown event", () => {
    for (const story of [makeStory("TestCo acquisition"), makeStory("TestCo IPO", "IPO soon."),
      makeStory("Unclassified business update", "This is a fairly long description with no supported business event or reported action to explain safely.")]) {
      expect(buildEditorial(story)).toMatchObject({ kind: "limited", facts: [] });
    }
  });
  it("requires reviewed publisher provenance, not caller-supplied article-like text", () => {
    const story = makeStory(fixtures[0].title, fixtures[0].excerpt);
    for (const patch of [{ feedUrl: undefined }, { publisher: "Another publisher" }, { url: "https://example.com/not-mint" }]) {
      expect(buildEditorial({ ...story, ...patch })).toMatchObject({ kind: "limited", sourceText: null });
    }
  });
  it("retains attribution, conditional timing, units and opposing statements instead of clipping the convenient claim", () => {
    const story = makeStory("TestCo acquisition", fixtures[1].excerpt + " The seller said terms could change.");
    expect(buildEditorial(story).facts[0].quote).toBe(story.excerpt);
    const regulatory = buildEditorial(makeStory(fixtures[7].title, fixtures[7].excerpt));
    expect(regulatory.facts[0].quote).toContain("contested the allegation");
    expect(regulatory.serious).toBe(true);
    expect(buildEditorial(makeStory(fixtures[2].title, fixtures[2].excerpt)).serious).toBe(true);
  });
  it("reproduces the same edition from source inputs and versions, without receipt-time tone jitter", () => {
    const story = makeStory(fixtures[0].title, fixtures[0].excerpt);
    expect(buildEditorial(story)).toEqual(buildEditorial({ ...story, firstSeenAt: "2026-12-08T11:00:00Z" }));
    const results = Array.from({ length: 32 }, (_, i) => buildEditorial({ ...story, url: story.url + i }));
    expect(new Set(results.map(r => r.hook)).size).toBe(2);
    expect(new Set(results.map(r => r.provenance.patternIds.join("|"))).size).toBeGreaterThan(2);
    expect(new Set(fixtures.map(f => buildEditorial(makeStory(f.title, f.excerpt)).hook)).size).toBe(fixtures.length);
  });
  it("does not let profit context override a layoffs headline", () => {
    expect(classifyEvent("TestCo job cuts", "Profit and revenue improved after quarterly earnings.").kind).toBe("layoffs");
  });
});
