import { describe, expect, it } from "vitest";
import { parseEditorial, type TeaParagraph } from "../../lib/ai-editorial";
import { stockMentions, type Story } from "../../lib/news";

// Synthetic source and generated text are isolated contract tests, not app records.
const story: Story = { id: "https://www.livemint.com/isolated-test", url: "https://www.livemint.com/isolated-test",
  title: "TCS earnings in India", excerpt: "TCS reported quarterly revenue growth.", domain: "livemint.com",
  firstSeenAt: new Date().toISOString(), topic: "Companies", conceptId: "earnings", matchedTerms: [] };
function ready() {
  const known = { text: "TCS reported quarterly revenue growth.", basis: "reported", evidenceQuotes: [story.excerpt!] };
  const unknown: { text: string; basis: string; evidenceQuotes: string[] } = {
    text: "The underlying cause was not supplied.", basis: "unknown", evidenceQuotes: [],
  };
  return { status: "ready", configured: true, stocks: [{ symbol: "TCS", name: "Tata Consultancy Services" }],
    editorial: { key: "a".repeat(64), model: "test-model", modelRevision: "test-revision", promptVersion: "grounded-tea-v1",
      generatedAt: new Date().toISOString(), draft: { happened: known, why: unknown, shareholder: unknown, watchNext: unknown,
        impacts: [{ symbol: "TCS", direction: "unclear", rationale: "One revenue observation is not a forecast.",
          condition: "Read the fuller results.", evidenceQuote: story.excerpt!, horizon: "unspecified", confidence: "low" }] } } };
}
describe("AI editorial receipts", () => {
  it("accepts explicitly missing inference without fabricating a narrative", () => {
    expect(parseEditorial({ status: "not-configured", configured: false, stocks: [], editorial: null }, story).editorial).toBeNull();
    expect(parseEditorial(ready(), story).editorial?.draft.why.basis).toBe("unknown");
  });
  it("rejects invented quotes, tickers and guaranteed/neutral direction labels", () => {
    for (const change of ["quote", "symbol", "guarantee", "neutral"]) {
      const payload = ready();
      const impact = payload.editorial.draft.impacts[0];
      if (change === "quote") payload.editorial.draft.happened.evidenceQuotes = ["No such reporting exists."];
      if (change === "symbol") impact.symbol = "INFY";
      if (change === "guarantee") impact.direction = "will-rise";
      if (change === "neutral") impact.direction = "unaffected";
      expect(() => parseEditorial(payload, story)).toThrow(/invalid evidence/);
    }
  });
  it("rejects contradictory state, duplicates and inferred causes", () => {
    const payload = ready();
    expect(() => parseEditorial({ ...payload, configured: false }, story)).toThrow();
    payload.editorial.draft.why = { text: "An inferred cause.", basis: "inference", evidenceQuotes: [story.excerpt!] };
    expect(() => parseEditorial(payload, story)).toThrow();
    expect(() => stockMentions([{ symbol: "TCS", name: "TCS" }, { symbol: "TCS", name: "TCS" }])).toThrow();
  });
  it("preserves prompt revisions as provenance without pinning the wire contract to v1", () => {
    const payload = ready();
    payload.editorial.promptVersion = "grounded-tea-v4-reviewed";
    expect(parseEditorial(payload, story).editorial?.promptVersion).toBe("grounded-tea-v4-reviewed");
    payload.editorial.promptVersion = "";
    expect(() => parseEditorial(payload, story)).toThrow(/invalid evidence/);
  });
  it("preserves distinct gossip paragraphs, emojis and explanation evidence alongside investor notes", () => {
    const payload = ready();
    const tea: TeaParagraph[] = [
      { text: "The isolated test update has entered the chat. 👀", basis: "interpretation", evidenceQuotes: [story.excerpt!] },
      { text: "Think of this test-only revenue as incoming sales, not automatically profit.", basis: "explanation", evidenceQuotes: [story.excerpt!] },
      { text: "A reported increase, not a fictional victory lap. ☕", basis: "reported", evidenceQuotes: [story.excerpt!] },
    ];
    const value = { ...payload, editorial: { ...payload.editorial, draft: { ...payload.editorial.draft, tea } } };
    const parsed = parseEditorial(value, story).editorial!.draft;
    expect(parsed.tea).toEqual(tea);
    expect(parsed.shareholder.text).toBe(payload.editorial.draft.shareholder.text);
    for (const invalid of [tea.slice(0, 2), [...tea, ...tea],
      [{ ...tea[0], evidenceQuotes: ["An invented quotation."] }, ...tea.slice(1)],
      [{ ...tea[0], basis: "confirmed-outside-context" }, ...tea.slice(1)],
      [{ ...tea[0], text: "One paragraph.\nA hidden second paragraph." }, ...tea.slice(1)],
      [{ ...tea[0], text: Array(180).fill("padding").join(" ") }, { ...tea[1], text: Array(180).fill("padding").join(" ") }, tea[2]]]) {
      expect(() => parseEditorial({ ...value, editorial: { ...value.editorial, draft: { ...value.editorial.draft, tea: invalid } } }, story)).toThrow(/invalid evidence/);
    }
  });
  it("requires independently grounded ELI5 for new publications and rejects a missing explanation", () => {
    const payload = ready();
    const tea: TeaParagraph[] = [
      { text: "The isolated test results have entered the chat.", basis: "interpretation", evidenceQuotes: [story.excerpt!] },
      { text: "A test-only sales update, not a made-up victory.", basis: "reported", evidenceQuotes: [story.excerpt!] },
      { text: "The test-only big tea is the reported growth.", basis: "reported", evidenceQuotes: [story.excerpt!] },
    ];
    const eli5 = [
      { text: "TCS reported that its sales money grew.", basis: "reported", evidenceQuotes: [story.excerpt!] },
      { text: "Think of a shop collecting more money from customers. That explains sales, not profit.", basis: "explanation", evidenceQuotes: [story.excerpt!] },
    ];
    const entry = { ...payload.editorial, promptVersion: "grounded-tea-v9", draft: { ...payload.editorial.draft, tea, eli5 } };
    expect(parseEditorial({ ...payload, editorial: entry }, story).editorial!.draft.eli5).toEqual(eli5);
    for (const invalid of [undefined, [], eli5.slice(0, 1),
      [{ ...eli5[0], evidenceQuotes: ["An invented event."] }, eli5[1]],
      [{ ...eli5[0], basis: "inference" }, eli5[1]],
      [{ ...eli5[0], text: Array(181).fill("padding").join(" ") }, eli5[1]]]) {
      expect(() => parseEditorial({ ...payload, editorial: { ...entry, draft: { ...entry.draft, eli5: invalid } } }, story)).toThrow();
    }
  });
});
