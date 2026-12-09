import { RSS_CATALOG_URL, RSS_SOURCES, rssRelayUrl, rssSource } from "./rss-sources";
import { parseRss, RSS_MAX_BYTES, type RssSnapshot } from "./rss-parser";
import type { NewsFeed, Story } from "./news";

const STORAGE_KEY = "market-tea.personal-rss.v1";
const STORAGE_LIMIT = 2_000_000;
const MAX_STORIES = 200;
const RELAY_TAB_CACHE_MS = 5 * 60_000;
export type BrowserRssSession = { feed: NewsFeed; snapshots: RssSnapshot[] };
class BrowserTransportError extends Error {}

export function browserRssFeed(snapshots: RssSnapshot[], receipts: NonNullable<NewsFeed["feeds"]>, now = Date.now(), stored: boolean | Set<string> = false): NewsFeed {
  const stories = new Map<string, Story>();
  let skipped = 0, marketExcluded = 0;
  for (const snapshot of snapshots) {
    const parsed = parseRss(snapshot, now, typeof stored === "boolean" ? stored : stored.has(snapshot.feedUrl));
    skipped += parsed.skipped; marketExcluded += parsed.marketExcluded;
    for (const story of parsed.stories) {
      const previous = stories.get(story.id);
      if (previous) previous.feedUrls = [...new Set([...(previous.feedUrls ?? []), snapshot.feedUrl])];
      else stories.set(story.id, story);
    }
  }
  return { stories: [...stories.values()].sort((a, b) => b.publishedAt!.localeCompare(a.publishedAt!)).slice(0, MAX_STORIES),
    receivedAt: new Date(now).toISOString(), source: "Browser-only publisher RSS", sourceUrl: RSS_CATALOG_URL,
    market: "IN", marketExcluded, skipped, feeds: receipts, mode: "browser-rss" };
}

export function snapshotReceipt(snapshot: RssSnapshot, stored = false): NonNullable<NewsFeed["feeds"]>[number] {
  return { name: rssSource(snapshot.feedUrl)!.name, url: snapshot.feedUrl, status: stored ? "stored" : "ok", error: null,
    input: snapshot.input, observedAt: snapshot.observedAt };
}

async function requestSnapshot(feedUrl: string, parent: AbortSignal, input: "direct" | "rss2json"): Promise<RssSnapshot> {
  const controller = new AbortController();
  const abort = () => controller.abort();
  parent.addEventListener("abort", abort, { once: true });
  if (parent.aborted) abort();
  const deadline = setTimeout(abort, input === "direct" ? 4_000 : 8_000);
  try {
    const transportFailure = (error: unknown): never => {
      if (error instanceof TypeError) throw new BrowserTransportError("browser request failed (CORS or network; the browser does not distinguish them).");
      throw error;
    };
    const response = await fetch(input === "direct" ? feedUrl : rssRelayUrl(feedUrl), { signal: controller.signal, mode: "cors", redirect: "error", cache: "no-store",
      credentials: "omit", referrerPolicy: "no-referrer" }).catch(transportFailure);
    if (!response.ok) throw new Error(`HTTP ${response.status}`);
    if (Number(response.headers.get("content-length")) > RSS_MAX_BYTES) throw new Error("RSS exceeds the 1 MB limit.");
    if (!response.body) throw new Error("Empty RSS response.");
    const reader = response.body.getReader(), decoder = new TextDecoder("utf-8", { fatal: true });
    let bytes = 0, xml = "";
    try {
      while (true) {
        const { done, value } = await reader.read().catch(transportFailure);
        if (done) break;
        bytes += value.byteLength;
        if (bytes > RSS_MAX_BYTES) throw new Error("RSS exceeds the 1 MB limit.");
        xml += decoder.decode(value, { stream: true });
      }
      xml += decoder.decode();
    } finally { await reader.cancel().catch(() => undefined); reader.releaseLock(); }
    const snapshot: RssSnapshot = { feedUrl, xml, input, observedAt: new Date().toISOString() };
    parseRss(snapshot);
    return snapshot;
  } finally { clearTimeout(deadline); parent.removeEventListener("abort", abort); }
}

function requestError(error: unknown) {
  return error instanceof Error && error.name === "AbortError" ? "request timed out or was cancelled." :
      error instanceof Error ? error.message : "RSS request failed.";
}

export async function fetchBrowserRss(signal: AbortSignal, personal: RssSnapshot[] = []): Promise<BrowserRssSession> {
  const snapshots: RssSnapshot[] = [], receipts: NonNullable<NewsFeed["feeds"]> = [];
  const stored = new Set<string>();
  let next = 0;
  await Promise.all(Array.from({ length: 4 }, async () => {
    while (next < RSS_SOURCES.length) {
      const source = RSS_SOURCES[next++];
      try {
        if (signal.aborted) throw new DOMException("Request cancelled.", "AbortError");
        const copy = personal.find(snapshot => snapshot.feedUrl === source.url && snapshot.input === "rss2json"
          && Date.now() >= Date.parse(snapshot.observedAt) && Date.now() - Date.parse(snapshot.observedAt) < RELAY_TAB_CACHE_MS);
        if (copy) {
          parseRss(copy);
          snapshots.push(copy); stored.add(copy.feedUrl); receipts.push(snapshotReceipt(copy, true));
          continue;
        }
        let snapshot: RssSnapshot, directError: string | undefined;
        try { snapshot = await requestSnapshot(source.url, signal, "direct"); }
        catch (error) {
          if (signal.aborted || !(error instanceof BrowserTransportError || (error instanceof Error && error.name === "AbortError"))) throw error;
          directError = requestError(error);
          try { snapshot = await requestSnapshot(source.url, signal, "rss2json"); }
          catch (relayError) { throw new Error(`${directError} rss2json conversion unavailable: ${requestError(relayError)}`); }
        }
        snapshots.push(snapshot); receipts.push({ ...snapshotReceipt(snapshot), ...(directError ? { directError } : {}) });
      } catch (error) {
        receipts.push({ name: source.name, url: source.url, status: "unavailable", error:
          `${source.name}: ${requestError(error)}`.slice(0, 500) });
      }
    }
  }));
  snapshots.sort((a, b) => RSS_SOURCES.findIndex(source => source.url === a.feedUrl) - RSS_SOURCES.findIndex(source => source.url === b.feedUrl));
  receipts.sort((a, b) => RSS_SOURCES.findIndex(source => source.url === a.url) - RSS_SOURCES.findIndex(source => source.url === b.url));
  return { feed: browserRssFeed(snapshots, receipts, Date.now(), stored), snapshots };
}

export function readPersonalRss(): RssSnapshot[] {
  const raw = sessionStorage.getItem(STORAGE_KEY);
  if (!raw) return [];
  if (new TextEncoder().encode(raw).byteLength > STORAGE_LIMIT) throw new Error("Stored RSS exceeds its limit.");
  const value: unknown = JSON.parse(raw);
  if (!Array.isArray(value) || value.length > RSS_SOURCES.length) throw new Error("Invalid personal RSS storage.");
  const seen = new Set<string>();
  return value.map((item: unknown) => {
    if (!item || typeof item !== "object" || !("feedUrl" in item) || typeof item.feedUrl !== "string"
      || !rssSource(item.feedUrl) || seen.has(item.feedUrl) || !("xml" in item) || typeof item.xml !== "string"
      || !("observedAt" in item) || typeof item.observedAt !== "string"
      || !("input" in item) || (item.input !== "direct" && item.input !== "xml-import" && item.input !== "rss2json")) throw new Error("Invalid personal RSS receipt.");
    seen.add(item.feedUrl);
    const snapshot: RssSnapshot = { feedUrl: item.feedUrl, xml: item.xml, observedAt: item.observedAt, input: item.input };
    parseRss(snapshot, Date.now(), true);
    return snapshot;
  });
}

export function writePersonalRss(snapshots: RssSnapshot[]) {
  const value = JSON.stringify(snapshots);
  if (new TextEncoder().encode(value).byteLength > STORAGE_LIMIT) throw new Error("Personal RSS exceeds the 2 MB tab-storage limit.");
  sessionStorage.setItem(STORAGE_KEY, value);
}
