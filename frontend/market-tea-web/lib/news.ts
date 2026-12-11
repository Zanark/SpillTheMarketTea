import { RSS_CATALOG_URL, RSS_SOURCES, rssSource, type RssInput } from "./rss-sources";
import { classifyEvent } from "./editorial";
import { parseEditorial, type EditorialState } from "./ai-editorial";
import { MarketAnalysisParseError, parseMarketAnalysis, type MarketAnalysisState } from "./market-analysis";
import type { PublicTea } from "./public-tea";

export type Topic = "Economy" | "Companies" | "Markets";
export type StockMention = { symbol: string; name: string; aliases?: string[]; kind?: "equity" | "index"; exchange?: "NSE" | "BSE" };
function stockAliases(value: unknown): value is string[] {
  return Array.isArray(value) && value.length <= 12
    && value.every(alias => typeof alias === "string" && alias.trim().length > 0 && alias.length <= 100);
}
export function stockMentions(value: unknown): StockMention[] {
  if (!Array.isArray(value) || value.length > 32) throw new Error("Invalid reviewed stock identities.");
  const seen = new Set<string>();
  return value.map(item => {
    if (!isRecord(item) || typeof item.symbol !== "string" || !/^[A-Z0-9&-]{1,30}$/.test(item.symbol)
      || typeof item.name !== "string" || !item.name.trim() || item.name.length > 100 || seen.has(item.symbol)
      || (item.kind !== undefined && item.kind !== "equity" && item.kind !== "index")
      || (item.exchange !== undefined && item.exchange !== "NSE" && item.exchange !== "BSE")
      || (item.aliases !== undefined && !stockAliases(item.aliases)))
      throw new Error("Invalid reviewed stock identities.");
    seen.add(item.symbol);
    return { symbol: item.symbol, name: item.name,
      ...(item.kind === "equity" || item.kind === "index" ? { kind: item.kind } : {}),
      ...(item.exchange === "NSE" || item.exchange === "BSE" ? { exchange: item.exchange } : {}),
      ...(stockAliases(item.aliases) ? { aliases: item.aliases } : {}) };
  });
}
export type Story = {
  id: string;
  title: string;
  url: string;
  domain: string;
  firstSeenAt: string;
  publishedAt?: string;
  publisher?: string;
  excerpt?: string;
  image?: { url: string; caption?: string; credit?: string };
  imageError?: string;
  feedUrl?: string;
  feedUrls?: string[];
  archived?: boolean;
  retained?: boolean;
  browserRss?: { input: RssInput; stored: boolean };
  stockMentions?: StockMention[];
  editorial?: EditorialState;
  marketAnalysis?: MarketAnalysisState;
  publicTea?: PublicTea;
  topic: Topic;
  conceptId: string;
  matchedTerms: string[];
};
export type NewsFeed = {
  stories: Story[];
  receivedAt: string;
  source: string;
  sourceUrl?: string;
  market?: "IN";
  marketExcluded?: number;
  mode?: "browser-rss";
  overlayUnavailable?: boolean;
  feeds?: { name: string; url: string; status: "ok" | "unavailable" | "stored"; error: string | null;
    input?: RssInput; observedAt?: string; directError?: string }[];
  skipped: number;
  preparation?: { pending: number; failed: number; lastError: { code: string; message: string } | null };
};

export const SOURCE_URL = "https://www.gdeltproject.org/";
export const QUERY = "(India OR NSE OR RBI) (economy OR stocks OR inflation OR earnings) sourcelang:english";
export const FEED_URL = "https://api.gdeltproject.org/api/v2/doc/doc?" + new URLSearchParams({
  query: QUERY, mode: "artlist", format: "json", maxrecords: "60", timespan: "24h", sort: "datedesc",
});
export const RULE_VERSION = "headline-context-v2";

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
  { id: "fed-india", name: "Why US interest rates matter to India", label: "Different country, connected money", topic: "Economy" as Topic,
    pattern: /\b(fed|fomc|federal reserve)\b/gi,
    simple: "Think of investors comparing places to park money. US interest rates help set the return on dollar assets. If those returns rise, Indian assets may need to compete harder for attention. Exchange rates and risk matter too. This does not mean investors necessarily moved their money.",
    tea: "Washington doesn't operate a remote control for Indian stocks. It can change one of the alternatives global investors compare.",
    investor: "Read the actual FOMC statement, target range and guidance. Compare reported foreign flows, US yields, the rupee and Indian domestic flows separately. Higher discount rates can pressure valuations, but earnings, risk and domestic demand also matter; do not infer a realised outflow or a guaranteed index move.",
    question: "Was there an actual rate decision, a change in guidance or only a forecast?",
    source: "https://www.federalreserve.gov/monetarypolicy/fomc.htm" },
  { id: "acquisitions", name: "How an acquisition works", label: "A deal is not a done deal", topic: "Companies" as Topic,
    pattern: /\b(acquisition|takeover|merger|open offer)\b/gi,
    simple: "Buying a company is like buying a shop: the buyer needs to know what is included and how to pay. Announcing the purchase is not the same as finishing it. An open offer lets eligible shareholders decide whether to sell on stated terms.",
    tea: "The headline gets the wedding announcement. The agreement contains the conditions.",
    investor: "Check the stake, consideration, financing, approvals, conditions and closing timetable. A deal announcement alone cannot establish value creation or an investment return.",
    question: "What stage is the deal at, and which conditions remain?",
    source: "https://www.sebi.gov.in/" },
  { id: "employment", name: "Jobs and restructuring", label: "People behind the cost line", topic: "Companies" as Topic,
    pattern: /\b(layoffs?|job cuts|restructuring)\b/gi,
    simple: "Restructuring means a business is changing how it works. It may affect jobs, but the exact impact depends on the announcement. Employees are people affected by that decision, not just numbers on a budget.",
    tea: "A cost line cannot tell the whole human story.",
    investor: "Separate confirmed job changes from estimates. Check locations, timing, employee support, restructuring charges and management's explanation without assuming that job losses improve the business.",
    question: "What is confirmed about affected employees and support?",
    source: "https://www.ilo.org/" },
  { id: "ipos", name: "What an IPO offers", label: "The offer behind the attention", topic: "Companies" as Topic,
    pattern: /\b(ipo|initial public offering)\b/gi,
    simple: "An IPO is a company's first offer of shares to the public. New shares can raise money for the business; existing owners may also sell their shares. The offer document explains who receives the money and the risks.",
    tea: "A new invitation to own shares is not a promise of easy money.",
    investor: "Read the offer document, price band, fresh-issue/OFS split, use of proceeds, dilution, financials and risks. Subscription or listing gains do not establish fundamental value.",
    question: "Who receives the proceeds, and what are the business risks?",
    source: "https://www.sebi.gov.in/filings/public-issues.html" },
  { id: "regulation", name: "Allegation, notice or final order?", label: "Read the legal stage", topic: "Companies" as Topic,
    pattern: /\b(regulator|sebi|allegation|penalty|investigation)\b/gi,
    simple: "A regulator checks whether rules are followed. A question or investigation is not proof of wrongdoing. A final decision is another stage, and there may still be a right to appeal.",
    tea: "An allegation isn't a verdict, however dramatic the headline.",
    investor: "Read the original order, legal stage, scope, conditions, response and appeal rights. Preserve attributed allegations and distinguish an estimated exposure from an imposed penalty.",
    question: "What has actually been decided, and what remains contested?",
    source: "https://www.sebi.gov.in/" },
];

export function classify(title: string) {
  const fed = concepts.find(concept => concept.id === "fed-india")!;
  const fedTerms = title.match(fed.pattern);
  if (fedTerms && classifyEvent(title).kind === "fed") return { topic: fed.topic, conceptId: fed.id, matchedTerms: [...new Set(fedTerms.map(term => term.toLowerCase()))] };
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

function isStringArray(value: unknown): value is string[] {
  return Array.isArray(value) && value.every(item => typeof item === "string");
}

export function publisherImage(value: unknown, feedUrl?: string): Pick<Story, "image" | "imageError"> {
  if (value === undefined || value === null) return {};
  const url = isRecord(value) ? safeSourceUrl(value.url) : null;
  const source = rssSource(feedUrl);
  const parsed = url ? new URL(url) : null;
  if (!isRecord(value) || !parsed || !source
    || !(source.publisher === "Mint" && parsed.hostname === "www.livemint.com" && parsed.pathname.startsWith("/lm-img/")
      || source.publisher === "BusinessLine" && parsed.hostname === "bl-i.thgim.com" && parsed.pathname.startsWith("/public/"))
    || !/\.(jpe?g|png|webp|avif)$/i.test(parsed.pathname)
    || (value.caption != null && (typeof value.caption !== "string" || value.caption.length > 300))
    || (value.credit != null && (typeof value.credit !== "string" || value.credit.length > 160)))
    return { imageError: "The feed image was withheld because its publisher URL, image format or caption was not approved." };
  return { image: { url: parsed.href, ...(value.caption ? { caption: String(value.caption) } : {}),
    ...(value.credit ? { credit: String(value.credit) } : {}) } };
}

export function parseFeed(payload: unknown, now = Date.now(), fromApi = false): NewsFeed {
  if (!isRecord(payload) || !Array.isArray(payload.articles) || payload.articles.length > 250) {
    throw new Error("The news source returned an unexpected response. No stories were substituted.");
  }
  let receivedAt = new Date(now).toISOString();
  let upstreamSkipped = 0;
  const publisherFeed = fromApi && (payload.source === "Mint RSS" || payload.source === "Mint + BusinessLine RSS");
  let source = "GDELT DOC 2.0";
  let sourceUrl = SOURCE_URL;
  const feeds: NonNullable<NewsFeed["feeds"]> = [];
  let preparation: NewsFeed["preparation"];
  if (fromApi) {
    if ((!publisherFeed && (payload.source !== "GDELT DOC 2.0" || payload.dataStatus !== "indexed-news-not-guaranteed-realtime"))
      || (publisherFeed && (payload.dataStatus !== "publisher-rss-personal-use-not-realtime"
        || payload.sourceUrl !== (payload.source === "Mint RSS" ? "https://www.livemint.com/rss" : RSS_CATALOG_URL) || payload.market !== "IN"
        || typeof payload.marketExcluded !== "number" || !Number.isSafeInteger(payload.marketExcluded)
        || payload.marketExcluded < 0 || payload.marketExcluded > RSS_SOURCES.length * 250))
      || typeof payload.receivedAt !== "string" || !Number.isFinite(Date.parse(payload.receivedAt))
      || Date.parse(payload.receivedAt) > now + 60_000 || typeof payload.skipped !== "number"
      || !Number.isSafeInteger(payload.skipped) || payload.skipped < 0 || payload.skipped > (publisherFeed ? RSS_SOURCES.length * 250 : 250)) {
      throw new Error("The local API returned invalid source provenance. No stories were substituted.");
    }
    receivedAt = new Date(payload.receivedAt).toISOString();
    upstreamSkipped = payload.skipped;
    if (payload.preparation !== undefined && payload.preparation !== null) {
      const value = payload.preparation;
      if (!isRecord(value) || typeof value.pending !== "number" || !Number.isSafeInteger(value.pending)
        || value.pending < 0 || value.pending > 250 || typeof value.failed !== "number" || !Number.isSafeInteger(value.failed)
        || value.failed < 0 || value.failed > 250
        || (value.lastError !== null && (!isRecord(value.lastError) || typeof value.lastError.code !== "string"
          || !/^[A-Z0-9_]{1,80}$/.test(value.lastError.code) || typeof value.lastError.message !== "string"
          || !value.lastError.message.trim() || value.lastError.message.length > 600))) {
        throw new Error("The local reader returned an invalid preparation receipt.");
      }
      preparation = { pending: value.pending, failed: value.failed,
        lastError: isRecord(value.lastError) ? { code: String(value.lastError.code), message: String(value.lastError.message) } : null };
    }
    if (publisherFeed) {
      source = payload.source === "Mint RSS" ? "Mint RSS" : "Mint + BusinessLine RSS";
      sourceUrl = payload.source === "Mint RSS" ? "https://www.livemint.com/rss" : RSS_CATALOG_URL;
      if (!Array.isArray(payload.feeds) || payload.feeds.length > RSS_SOURCES.length) throw new Error("Invalid publisher feed receipts.");
      for (const receipt of payload.feeds) {
        if (!isRecord(receipt) || typeof receipt.name !== "string" || receipt.name.length > 100
          || typeof receipt.url !== "string" || !rssSource(receipt.url)
          || (receipt.status !== "ok" && receipt.status !== "unavailable")
          || (receipt.error !== null && (typeof receipt.error !== "string" || receipt.error.length > 500))) {
          throw new Error("Invalid publisher feed receipts.");
        }
        feeds.push({ name: receipt.name, url: receipt.url, status: receipt.status, error: receipt.error });
      }
    }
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
    const title = article.title.trim();
    const story: Story = { id: url, url, title, firstSeenAt, domain: new URL(url).hostname.replace(/^www\./, ""), ...classify(title) };
    if (publisherFeed) {
      const sourceFeed = rssSource(article.feedUrl);
      if (typeof article.publishedAt !== "string" || !Number.isFinite(Date.parse(article.publishedAt))
        || Date.parse(article.publishedAt) > now + 60_000 || !sourceFeed || article.publisher !== sourceFeed.publisher
        || ![sourceFeed.host, sourceFeed.host.replace(/^www\./, "")].includes(new URL(url).hostname)
        || typeof article.feedUrl !== "string"
        || (article.excerpt !== null && (typeof article.excerpt !== "string" || article.excerpt.length > 1200))) {
        skipped++; continue;
      }
      const memberships: unknown = article.feedUrls;
      if (memberships !== undefined && (!isStringArray(memberships) || memberships.length > RSS_SOURCES.length
        || !memberships.every(value => rssSource(value)?.publisher === sourceFeed.publisher)
        || (memberships.length > 0 && !memberships.includes(article.feedUrl)))) {
        skipped++; continue;
      }
      story.publishedAt = new Date(article.publishedAt).toISOString();
      story.publisher = sourceFeed.publisher;
      story.feedUrl = article.feedUrl;
      story.feedUrls = memberships?.length ? memberships : [article.feedUrl];
      if (article.excerpt) story.excerpt = article.excerpt;
    }
    if (fromApi) {
      Object.assign(story, publisherImage(article.image, story.feedUrl));
      if (!story.image && !story.imageError && article.imageError != null)
        story.imageError = "The publisher image was withheld by the local source adapter. Open the original report to view its media.";
    }
    story.archived = fromApi && payload.archived === true;
    if (fromApi && article.stockMentions !== undefined) story.stockMentions = stockMentions(article.stockMentions);
    if (fromApi && article.editorial !== undefined && article.editorial !== null) {
      story.editorial = parseEditorial(article.editorial, story);
      if (story.editorial.status !== "ready") throw new Error("The reader returned an unfinished story. No incomplete story was shown.");
    }
    if (preparation && !story.editorial) throw new Error("The reader returned an unfinished story. No incomplete story was shown.");
    if (fromApi && article.marketAnalysis !== undefined && article.marketAnalysis !== null) {
      try { story.marketAnalysis = parseMarketAnalysis(article.marketAnalysis, story); }
      catch (error) {
        if (!(error instanceof MarketAnalysisParseError)) throw error;
        story.marketAnalysis = { status: "failed", analysis: null, error: { code: "MARKET_INVALID_RESPONSE", message: error.message } };
      }
    }
    seen.add(url);
    stories.push(story);
  }
  if (payload.articles.length > 0 && stories.length === 0) {
    throw new Error("No returned stories passed source, language and timestamp validation.");
  }
  return { stories: stories.sort((a, b) => (b.publishedAt ?? b.firstSeenAt).localeCompare(a.publishedAt ?? a.firstSeenAt)),
    receivedAt, source, sourceUrl, feeds, preparation, market: publisherFeed ? "IN" : undefined,
    marketExcluded: publisherFeed && typeof payload.marketExcluded === "number" ? payload.marketExcluded : undefined,
    skipped: skipped + upstreamSkipped };
}

export function apiOrigin(): string | undefined {
  return process.env.NEXT_PUBLIC_API_ORIGIN || (process.env.NODE_ENV === "development" ? "http://127.0.0.1:5100" : undefined);
}

export async function fetchFeed(signal: AbortSignal): Promise<NewsFeed> {
  const origin = apiOrigin();
  if (!origin) return (await (await import("./browser-rss")).fetchBrowserRss(signal)).feed;
  return requestFeed(`${origin.replace(/\/$/, "")}/api/v1/stories`, signal, true);
}

export async function fetchArchivedStory(url: string, signal: AbortSignal): Promise<Story> {
  const origin = apiOrigin();
  if (!origin) throw new Error("This version has no local archive. Open the saved original source link.");
  const result = await requestFeed(`${origin.replace(/\/$/, "")}/api/v1/stories/lookup?${new URLSearchParams({ url })}`, signal, true);
  const story = result.stories[0];
  if (result.stories.length !== 1 || story.id !== url || !story.archived) throw new Error("The archive returned an invalid story receipt.");
  if (!story.editorial) throw new Error("No completed Tea is stored for this source. Your saved original report remains available.");
  return story;
}

async function requestFeed(endpoint: string, signal: AbortSignal, fromApi: boolean): Promise<NewsFeed> {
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
      if (bytes > (fromApi ? 8_000_000 : 1_000_000)) {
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
  return parseFeed(payload, Date.now(), fromApi);
}

export function storyTime(story: Story): string {
  return story.publishedAt ? `Published ${formatTime(story.publishedAt)}`
    : `First indexed ${formatTime(story.firstSeenAt)} · publication time not supplied`;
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
