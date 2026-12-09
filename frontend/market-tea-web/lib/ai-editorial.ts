import { apiOrigin, stockMentions, type StockMention, type Story } from "./news";

export type NarrativeBeat = { text: string; basis: "reported" | "inference" | "unknown"; evidenceQuotes: string[] };
export type TeaParagraph = { text: string; basis: "reported" | "interpretation" | "explanation"; evidenceQuotes: string[] };
export type Eli5Paragraph = { text: string; basis: "reported" | "explanation"; evidenceQuotes: string[] };
export type StockImpact = {
  symbol: string; direction: "potential-upside" | "potential-downside" | "unclear";
  rationale: string; condition: string; evidenceQuote: string;
  horizon: "near-term" | "longer-term" | "unspecified"; confidence: "low" | "moderate";
};
export type AiEditorial = {
  key: string; model: string; modelRevision: string; promptVersion: string; generatedAt: string;
  draft: { happened: NarrativeBeat; why: NarrativeBeat; shareholder: NarrativeBeat; watchNext: NarrativeBeat; impacts: StockImpact[]; tea?: TeaParagraph[]; eli5?: Eli5Paragraph[] };
};
export type EditorialState = {
  status: "not-configured" | "not-generated" | "ready";
  configured: boolean; stocks: StockMention[]; editorial: AiEditorial | null;
};

export function reportedMovement(story: Pick<Story, "title" | "excerpt">, stock: StockMention): { direction: "up" | "down"; quote: string } | null {
  const aliases = [...new Set([stock.name, stock.symbol, ...stock.aliases ?? []])];
  const up = "up|higher|rose|rises?|gained|gains?|rallied|rallies|surged|surges?|jumped|jumps?|climbed|climbs?";
  const down = "down|lower|fell|falls?|lost|loses?|dropped|drops?|slipped|slips?|declined|declines?|tumbled|tumbles?";
  const link = "(?:\\s+(?:shares?|stock|index|is|was|were|trades?|traded|trading|edged|moved|closed|ended|settled|modestly|slightly|sharply)){0,4}\\s+";
  const movements: { direction: "up" | "down"; quote: string }[] = [];
  for (const text of [story.title, story.excerpt ?? ""]) {
    for (const clause of text.split(/(?<=[;!?\n])|(?<!\d)\.(?!\d)/)) {
      if (clause.includes("?") || /\b(can|will|should|likely|not|never|denies?|denied|false|rumou?rs?|could|may|might|would|expected|expects?|forecasts?|projected|predicts?|potential|targets?|recommend(?:s|ed)?|outlook|if|unless)\b/i.test(clause)) continue;
      for (const alias of aliases) {
        const escaped = alias.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
        for (const match of clause.matchAll(new RegExp(`(?<![\\p{L}\\p{N}])${escaped}(?![\\p{L}\\p{N}])${link}(${up}|${down})\\b`, "giu"))) {
          if (stock.symbol === "NIFTY50" && /^nifty$/i.test(alias)
            && /\b(?:Bank|IT|Auto|Pharma|Metal|Realty|Energy|FMCG|Financial|Finserv|Midcap|Smallcap|Next|Private|PSU|Healthcare|Consumer|Alpha|Quality|Low|Total|Microcap|Infrastructure|MNC|CPSE|PSE|Services|100|200|500)\s+$/i.test(clause.slice(0, match.index))) continue;
          const direction = new RegExp(`^(?:${up})$`, "i").test(match[1]) ? "up" : "down";
          if (new RegExp(`\\b(?:${direction === "up" ? down : up})\\b`, "i").test(clause.slice(match.index + match[0].length).split(",")[0])) return null;
          movements.push({ direction, quote: match[0] });
        }
      }
    }
  }
  return movements.length && movements.every(move => move.direction === movements[0].direction) ? movements[0] : null;
}

function record(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}
function text(value: unknown, limit: number): value is string {
  return typeof value === "string" && value.trim().length > 0 && value.length <= limit;
}
export function parseEditorial(value: unknown, story: Story): EditorialState {
  const invalid = () => new Error("The writer returned an invalid evidence receipt. No generated story was substituted.");
  if (!record(value) || !["not-configured", "not-generated", "ready"].includes(String(value.status))
    || typeof value.configured !== "boolean") throw invalid();
  const stocks = stockMentions(value.stocks);
  if ((value.status === "not-configured") !== !value.configured) throw invalid();
  if (value.status !== "ready") {
    if (value.editorial !== null) throw invalid();
    return { status: value.status === "not-configured" ? "not-configured" : "not-generated", configured: value.configured, stocks, editorial: null };
  }
  const entry = value.editorial;
  if (!record(entry) || !text(entry.key, 64) || !/^[a-f0-9]{64}$/.test(entry.key)
    || !text(entry.model, 200) || !text(entry.modelRevision, 200) || !text(entry.promptVersion, 80)
    || !text(entry.generatedAt, 50) || !Number.isFinite(Date.parse(entry.generatedAt))
    || Date.parse(entry.generatedAt) > Date.now() + 60_000 || !record(entry.draft)) throw invalid();
  const source = `${story.title}\n${story.excerpt ?? ""}`;
  const quote = (item: unknown): item is string => text(item, 1200) && item.length >= 8 && source.includes(item);
  let tea: TeaParagraph[] | undefined;
  if (entry.draft.tea !== undefined) {
    if (!Array.isArray(entry.draft.tea) || entry.draft.tea.length < 3 || entry.draft.tea.length > 5) throw invalid();
    tea = entry.draft.tea.map((item: unknown): TeaParagraph => {
      if (!record(item) || !text(item.text, 1800) || /[\r\n<>]/.test(item.text)
        || !["reported", "interpretation", "explanation"].includes(String(item.basis))
        || !Array.isArray(item.evidenceQuotes) || item.evidenceQuotes.length < 1
        || item.evidenceQuotes.length > 3 || !item.evidenceQuotes.every(quote)) throw invalid();
      return { text: item.text, basis: item.basis === "interpretation" ? "interpretation" : item.basis === "explanation" ? "explanation" : "reported",
        evidenceQuotes: item.evidenceQuotes };
    });
    if (tea.reduce((words, paragraph) => words + paragraph.text.trim().split(/\s+/).length, 0) > 350) throw invalid();
  }
  function beat(item: unknown): NarrativeBeat {
    if (!record(item) || !text(item.text, 900) || !["reported", "inference", "unknown"].includes(String(item.basis))
      || !Array.isArray(item.evidenceQuotes) || item.evidenceQuotes.length > 3 || !item.evidenceQuotes.every(quote)
      || (item.basis === "unknown" ? item.evidenceQuotes.length !== 0 : item.evidenceQuotes.length === 0)) throw invalid();
    return { text: item.text, basis: item.basis === "reported" ? "reported" : item.basis === "inference" ? "inference" : "unknown", evidenceQuotes: item.evidenceQuotes };
  }
  let eli5: Eli5Paragraph[] | undefined;
  if (entry.draft.eli5 !== undefined) {
    if (!Array.isArray(entry.draft.eli5) || entry.draft.eli5.length < 2 || entry.draft.eli5.length > 3) throw invalid();
    eli5 = entry.draft.eli5.map((item: unknown): Eli5Paragraph => {
      if (!record(item) || !text(item.text, 1200) || /[\r\n<>]/.test(item.text)
        || !["reported", "explanation"].includes(String(item.basis)) || !Array.isArray(item.evidenceQuotes)
        || item.evidenceQuotes.length < 1 || item.evidenceQuotes.length > 3 || !item.evidenceQuotes.every(quote)) throw invalid();
      return { text: item.text, basis: item.basis === "explanation" ? "explanation" : "reported", evidenceQuotes: item.evidenceQuotes };
    });
    if (eli5.reduce((words, paragraph) => words + paragraph.text.trim().split(/\s+/).length, 0) > 180) throw invalid();
  }
  if (["grounded-tea-v9", "grounded-tea-v10"].includes(entry.promptVersion) && (!tea || !eli5)) throw invalid();
  const happened = beat(entry.draft.happened), why = beat(entry.draft.why);
  const shareholder = beat(entry.draft.shareholder), watchNext = beat(entry.draft.watchNext);
  if (happened.basis !== "reported" || why.basis === "inference"
    || !Array.isArray(entry.draft.impacts) || entry.draft.impacts.length !== stocks.length) throw invalid();
  const seen = new Set<string>();
  const impacts = entry.draft.impacts.map((item: unknown): StockImpact => {
    if (!record(item) || !text(item.symbol, 30) || !stocks.some(stock => stock.symbol === item.symbol) || seen.has(item.symbol)
      || !["potential-upside", "potential-downside", "unclear"].includes(String(item.direction))
      || !text(item.rationale, 600) || !text(item.condition, 400) || !quote(item.evidenceQuote)
      || !["near-term", "longer-term", "unspecified"].includes(String(item.horizon))
      || !["low", "moderate"].includes(String(item.confidence))) throw invalid();
    seen.add(item.symbol);
    return { symbol: item.symbol,
      direction: item.direction === "potential-upside" ? "potential-upside" : item.direction === "potential-downside" ? "potential-downside" : "unclear",
      rationale: item.rationale, condition: item.condition, evidenceQuote: item.evidenceQuote,
      horizon: item.horizon === "near-term" ? "near-term" : item.horizon === "longer-term" ? "longer-term" : "unspecified",
      confidence: item.confidence === "moderate" ? "moderate" : "low" };
  });
  return { status: "ready", configured: true, stocks, editorial: {
    key: entry.key, model: entry.model, modelRevision: entry.modelRevision, promptVersion: entry.promptVersion,
    generatedAt: entry.generatedAt, draft: { happened, why, shareholder, watchNext, impacts, ...(tea ? { tea } : {}), ...(eli5 ? { eli5 } : {}) },
  } };
}

export async function requestEditorial(story: Story, generate: boolean, signal: AbortSignal): Promise<EditorialState> {
  const origin = apiOrigin();
  if (!origin) throw new Error("The story writer needs the local backend. This static edition cannot run a model.");
  const response = await fetch(`${origin.replace(/\/$/, "")}/api/v1/editorial?${new URLSearchParams({ url: story.url })}`, {
    method: generate ? "POST" : "GET", signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer",
    headers: generate ? { "X-Market-Tea-Editorial": "1" } : undefined,
  });
  if (!response.body) throw new Error("The writer returned an empty response.");
  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 64_000) { await reader.cancel(); throw new Error("The writer response exceeded its size limit."); }
      chunks.push(value);
    }
  } finally { reader.releaseLock(); }
  const content = new Uint8Array(bytes);
  let offset = 0;
  for (const chunk of chunks) { content.set(chunk, offset); offset += chunk.byteLength; }
  let payload: unknown;
  try { payload = JSON.parse(new TextDecoder().decode(content)); }
  catch { throw new Error(`The story writer returned a non-JSON response (HTTP ${response.status}).`); }
  if (!response.ok) throw new Error(record(payload) && text(payload.detail, 600) ? payload.detail
    : `The story writer is unavailable (HTTP ${response.status}). No generated story was substituted.`);
  return parseEditorial(payload, story);
}
