export type Topic = "Economy" | "Companies" | "Markets";
export type Story = {
  id: string;
  title: string;
  url: string;
  domain: string;
  firstSeenAt: string;
  topic: Topic;
  conceptId: string;
  matchedTerms: string[];
};
export type NewsFeed = {
  stories: Story[];
  receivedAt: string;
  source: string;
  skipped: number;
};

export const SOURCE_URL = "https://www.gdeltproject.org/";
export const QUERY = "(India OR NSE OR RBI) (economy OR stocks OR inflation OR earnings) sourcelang:english";
export const FEED_URL = "https://api.gdeltproject.org/api/v2/doc/doc?" + new URLSearchParams({
  query: QUERY, mode: "artlist", format: "json", maxrecords: "60", timespan: "24h", sort: "datedesc",
});
export const RULE_VERSION = "headline-context-v1";

export const concepts = [
  { id: "inflation", name: "Inflation", label: "The cost-of-living bit", topic: "Economy" as Topic,
    pattern: /\b(inflation|cpi|prices)\b/gi,
    simple: "Inflation means prices, taken together, are rising. The same amount of money can buy less.",
    tea: "Your shopping basket can get pricier without getting any fuller. That is the inflation story in everyday life.",
    investor: "Read which price measure, period and comparison base the source uses. One headline does not establish a trend or a portfolio decision.",
    question: "Which price measure changed, and over what period?",
    source: "https://www.rbi.org.in/" },
  { id: "interest-rates", name: "Interest rates", label: "The price of borrowing", topic: "Economy" as Topic,
    pattern: /\b(rbi|repo|rates?|monetary)\b/gi,
    simple: "Interest is what borrowing money costs. A policy rate is one tool a central bank uses; your bank's actual loan rate can differ.",
    tea: "Borrowing comes with a price tag. A central-bank decision is one part of that tag, not a promise about your next loan bill.",
    investor: "Check the actual decision, effective date and stated policy stance. Effects on borrowers, savers and companies differ; do not infer a guaranteed market direction.",
    question: "What did the policy statement actually decide?",
    source: "https://www.rbi.org.in/" },
  { id: "earnings", name: "Company earnings", label: "Beyond the big profit number", topic: "Companies" as Topic,
    pattern: /\b(earnings|profit|revenue|quarter|results|company|companies)\b/gi,
    simple: "Revenue is money a company earns from sales. Profit is what remains after the relevant costs. They are not the same number.",
    tea: "A big sales number is the opening line, not the whole plot. Costs and the comparison period matter too.",
    investor: "Read the filing, reporting period, standalone/consolidated basis, cash flow and one-off items. A headline alone cannot establish valuation or earnings quality.",
    question: "Are the numbers comparable, and are one-off items involved?",
    source: "https://www.nseindia.com/companies-listing/corporate-filings-financial-results" },
  { id: "markets", name: "Market indices", label: "A scoreboard, not every stock", topic: "Markets" as Topic,
    pattern: /\b(stocks?|shares?|nse|bse|sensex|nifty|markets?|ipo)\b/gi,
    simple: "An index tracks a selected group of securities using stated rules. Its movement does not mean every company moved the same way.",
    tea: "The scoreboard can move even while individual players have very different days. An index is a group measure, not your whole financial story.",
    investor: "Check the index, currency, observation time, price versus total-return basis and data delay. A movement does not establish its cause or future direction.",
    question: "Which market measure, timestamp and comparison does the source report?",
    source: "https://www.niftyindices.com/" },
  { id: "economy", name: "Reading economic news", label: "First, check the comparison", topic: "Economy" as Topic,
    pattern: /\b(economy|economic|gdp|growth|trade|exports?|imports?|budget)\b/gi,
    simple: "Economic measures describe a part of how money, goods and services move. Check what is measured and when before comparing numbers.",
    tea: "Big economic numbers need small-print questions: measured how, compared with what, and covering which period?",
    investor: "Distinguish a reported observation, a forecast and an opinion. Revisions, seasonal adjustments and comparison periods can change the interpretation.",
    question: "Is this an observed result, a forecast or someone's opinion?",
    source: "https://www.mospi.gov.in/" },
];

export function classify(title: string) {
  const scored = concepts.map((concept, order) => ({
    concept, order, terms: [...new Set((title.match(concept.pattern) ?? []).map(term => term.toLowerCase()))],
  })).sort((a, b) => b.terms.length - a.terms.length || a.order - b.order);
  const best = scored[0].terms.length ? scored[0] : scored.find(item => item.concept.id === "economy")!;
  return { topic: best.concept.topic, conceptId: best.concept.id, matchedTerms: best.terms };
}

export function safeSourceUrl(value: unknown): string | null {
  if (typeof value !== "string" || value.length > 2048) return null;
  try {
    const url = new URL(value);
    if (url.protocol !== "https:" || url.username || url.password || !url.hostname.includes(".")
      || url.hostname === "localhost" || url.hostname.endsWith(".local") || url.port
      || /^\d+\.\d+\.\d+\.\d+$/.test(url.hostname)) return null;
    url.hash = "";
    return url.href;
  } catch { return null; }
}

export function parseSeenAt(value: unknown, now: number): string | null {
  if (typeof value !== "string") return null;
  const match = /^(\d{4})(\d{2})(\d{2})T(\d{2})(\d{2})(\d{2})Z$/.exec(value);
  if (!match) return null;
  const iso = `${match[1]}-${match[2]}-${match[3]}T${match[4]}:${match[5]}:${match[6]}Z`;
  const timestamp = Date.parse(iso);
  if (!Number.isFinite(timestamp) || timestamp > now + 60_000
    || new Date(timestamp).toISOString().replace(/[-:]|\.\d{3}/g, "") !== value) return null;
  return new Date(timestamp).toISOString();
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseFeed(payload: unknown, now = Date.now(), fromApi = false): NewsFeed {
  if (!isRecord(payload) || !Array.isArray(payload.articles) || payload.articles.length > 250) {
    throw new Error("The news source returned an unexpected response. No stories were substituted.");
  }
  let receivedAt = new Date(now).toISOString();
  let upstreamSkipped = 0;
  if (fromApi) {
    if (payload.source !== "GDELT DOC 2.0" || payload.dataStatus !== "indexed-news-not-guaranteed-realtime"
      || typeof payload.receivedAt !== "string" || !Number.isFinite(Date.parse(payload.receivedAt))
      || Date.parse(payload.receivedAt) > now + 60_000 || typeof payload.skipped !== "number"
      || !Number.isSafeInteger(payload.skipped) || payload.skipped < 0 || payload.skipped > 250) {
      throw new Error("The local API returned invalid source provenance. No stories were substituted.");
    }
    receivedAt = new Date(payload.receivedAt).toISOString();
    upstreamSkipped = payload.skipped;
  }
  const seen = new Set<string>();
  const stories: Story[] = [];
  let skipped = 0;
  for (const article of payload.articles) {
    if (!isRecord(article)) { skipped++; continue; }
    const url = safeSourceUrl(article.url);
    const firstSeenAt = parseSeenAt(article.seendate, now);
    if (!url || !firstSeenAt || typeof article.title !== "string" || !article.title.trim()
      || article.title.length > 600 || article.language !== "English") {
      skipped++; continue;
    }
    if (seen.has(url)) continue;
    seen.add(url);
    const title = article.title.trim();
    stories.push({ id: url, url, title, firstSeenAt, domain: new URL(url).hostname.replace(/^www\./, ""), ...classify(title) });
  }
  if (payload.articles.length > 0 && stories.length === 0) {
    throw new Error("No returned stories passed source, language and timestamp validation.");
  }
  return { stories: stories.sort((a, b) => b.firstSeenAt.localeCompare(a.firstSeenAt)), receivedAt, source: "GDELT DOC 2.0", skipped: skipped + upstreamSkipped };
}

export async function fetchFeed(signal: AbortSignal): Promise<NewsFeed> {
  const origin = process.env.NEXT_PUBLIC_API_ORIGIN;
  const endpoint = origin ? `${origin.replace(/\/$/, "")}/api/v1/stories` : FEED_URL;
  const response = await fetch(endpoint, { signal, cache: "no-store", credentials: "omit", referrerPolicy: "no-referrer" });
  if (response.status === 429) throw new Error("The news provider is rate-limiting requests. Please wait before refreshing. No replacement stories are shown.");
  if (!response.ok) throw new Error(`News provider unavailable (HTTP ${response.status}). No replacement stories are shown.`);
  if (!response.body) throw new Error("The news source returned an empty response.");
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let content = "";
  let bytes = 0;
  try {
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      bytes += value.byteLength;
      if (bytes > 1_000_000) {
        await reader.cancel();
        throw new Error("News response exceeded the allowed size.");
      }
      content += decoder.decode(value, { stream: true });
    }
    content += decoder.decode();
  } finally { reader.releaseLock(); }
  let payload: unknown;
  try { payload = JSON.parse(content); }
  catch { throw new Error("The news provider returned a non-JSON response. No stories were substituted."); }
  return parseFeed(payload, Date.now(), Boolean(origin));
}

export function formatTime(iso: string): string {
  return new Intl.DateTimeFormat("en-IN", {
    day: "numeric", month: "short", hour: "2-digit", minute: "2-digit", timeZone: "Asia/Kolkata",
  }).format(new Date(iso)) + " IST";
}

export function isStale(receivedAt: string, now: number): boolean {
  return now - Date.parse(receivedAt) >= 5 * 60_000;
}

export function filterStories(stories: Story[], query: string, topic?: Topic): Story[] {
  const needle = query.trim().toLowerCase();
  return stories.filter(story => (!topic || story.topic === topic)
    && (!needle || `${story.title} ${story.domain} ${story.matchedTerms.join(" ")}`.toLowerCase().includes(needle)));
}
