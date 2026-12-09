import type { AiEditorial, EditorialState, NarrativeBeat } from "../../lib/ai-editorial";
import type { StockMention } from "../../lib/news";

// Synthetic narratives are isolated transport fixtures, never application news.
export function withPreparedEditorial<T extends { title: string; excerpt?: string; stockMentions?: StockMention[] }>(
  article: T, draft?: AiEditorial["draft"],
) {
  const stocks = article.stockMentions ?? [];
  const quote = article.excerpt ?? article.title;
  const unknown: NarrativeBeat = { text: "This isolated source does not establish that detail.", basis: "unknown", evidenceQuotes: [] };
  const editorial: EditorialState = {
    status: "ready", configured: true, stocks,
    editorial: { key: "a".repeat(64), model: "isolated-test-model", modelRevision: "test-revision", promptVersion: "grounded-tea-v6",
      generatedAt: new Date().toISOString(), draft: draft ?? {
        happened: { text: article.title, basis: "reported", evidenceQuotes: [quote] },
        why: unknown, shareholder: unknown, watchNext: unknown,
        impacts: stocks.map(stock => ({ symbol: stock.symbol, direction: "unclear",
          rationale: "The source does not establish a price direction.", condition: "Further evidence is needed.",
          evidenceQuote: quote, horizon: "unspecified", confidence: "low" })),
      } },
  };
  return { ...article, editorial };
}
