import { parseFeed, type Story } from "./news";
import { RSS_CATALOG_URL, rssSource } from "./rss-sources";

type Mode = "browser" | "prepared";
type Record = { mode: Mode; story: Story; readAt: string | null };
export type ReadingLibrary = { stories: Story[]; read: string[] };

const retentionMs = 14 * 24 * 60 * 60_000;

export function isExpiredStory(story: Pick<Story, "publishedAt" | "firstSeenAt">, now: number): boolean {
  return Date.parse(story.publishedAt ?? story.firstSeenAt) < now - retentionMs;
}

function restore(value: unknown, mode: Mode): Record {
  if (!value || typeof value !== "object" || !("mode" in value) || value.mode !== mode
    || !("story" in value) || !value.story || typeof value.story !== "object"
    || !("readAt" in value) || (value.readAt !== null && (typeof value.readAt !== "string"
      || !Number.isFinite(Date.parse(value.readAt)) || Date.parse(value.readAt) > Date.now() + 60_000)))
    throw new Error("Invalid personal reading-library record.");
  const raw = value.story;
  if (!("id" in raw) || !("url" in raw) || raw.id !== raw.url
    || !("firstSeenAt" in raw) || typeof raw.firstSeenAt !== "string" || !Number.isFinite(Date.parse(raw.firstSeenAt)))
    throw new Error("Invalid personal story identity or observation time.");
  const browser = "browserRss" in raw ? raw.browserRss : undefined;
  if (mode === "browser" && (!browser || typeof browser !== "object" || !("input" in browser)
    || !["direct", "xml-import", "rss2json"].includes(String(browser.input)) || "editorial" in raw)
    || mode === "prepared" && browser !== undefined)
    throw new Error("Personal story does not match this reader's source mode.");
  const publisher = "feedUrl" in raw && typeof raw.feedUrl === "string" ? rssSource(raw.feedUrl) : undefined;
  const story = parseFeed({
    articles: [{ ...raw, excerpt: "excerpt" in raw ? raw.excerpt : null,
      language: "English", seendate: new Date(raw.firstSeenAt).toISOString().replace(/[-:]|\.\d{3}/g, "") }],
    receivedAt: raw.firstSeenAt, skipped: 0, feeds: [], market: "IN", marketExcluded: 0,
    source: publisher ? "Mint + BusinessLine RSS" : "GDELT DOC 2.0",
    sourceUrl: publisher ? RSS_CATALOG_URL : undefined,
    dataStatus: publisher ? "publisher-rss-personal-use-not-realtime" : "indexed-news-not-guaranteed-realtime",
  }, Date.now(), true).stories[0];
  if (!story || mode === "prepared" && story.editorial?.status !== "ready")
    throw new Error("Personal story no longer passes reader validation.");
  if (mode === "browser" && browser && typeof browser === "object" && "input" in browser
    && (browser.input === "direct" || browser.input === "xml-import" || browser.input === "rss2json"))
    story.browserRss = { input: browser.input, stored: true };
  return { mode, story: { ...story, firstSeenAt: raw.firstSeenAt, retained: true }, readAt: value.readAt };
}

async function open(): Promise<IDBDatabase> {
  return new Promise((resolve, reject) => {
    const request = indexedDB.open("market-tea.reading-library.v1", 1);
    request.onupgradeneeded = () => request.result.createObjectStore("stories", { keyPath: ["mode", "story.id"] });
    request.onerror = () => reject(request.error ?? new Error("Reading-library storage unavailable."));
    request.onblocked = () => reject(new Error("Reading-library upgrade is blocked by another tab. Close that tab and reload."));
    request.onsuccess = () => {
      request.result.onversionchange = () => request.result.close();
      resolve(request.result);
    };
  });
}

export async function readLibrary(mode: Mode): Promise<ReadingLibrary> {
  const db = await open();
  try {
    const records = await new Promise<Record[]>((resolve, reject) => {
      const tx = db.transaction("stories", "readwrite");
      const store = tx.objectStore("stories");
      const request = store.getAll(IDBKeyRange.bound([mode, ""], [mode, "\uffff"]));
      const now = Date.now();
      let failure: unknown;
      let kept: Record[] = [];
      request.onsuccess = () => {
        try {
          kept = request.result.map(value => restore(value, mode)).filter(record => {
            if (!isExpiredStory(record.story, now)) return true;
            store.delete([mode, record.story.id]);
            return false;
          });
        } catch (error) { failure = error; tx.abort(); }
      };
      tx.oncomplete = () => resolve(kept);
      tx.onabort = () => reject(failure ?? tx.error ?? new Error("Reading-library retention check failed."));
      tx.onerror = () => reject(tx.error ?? new Error("Reading-library read failed."));
    });
    return { stories: records.map(value => value.story), read: records.filter(value => value.readAt).map(value => value.story.id) };
  } finally { db.close(); }
}

export async function retainStories(stories: Story[], mode: Mode, markRead?: string): Promise<void> {
  const now = Date.now();
  if (markRead && stories.some(story => story.id === markRead && isExpiredStory(story, now)))
    throw new Error("This story is past the 14-day retention limit.");
  const db = await open();
  try {
    await new Promise<void>((resolve, reject) => {
      const tx = db.transaction("stories", "readwrite");
      const store = tx.objectStore("stories");
      let failure: unknown;
      for (const story of stories) {
        if (isExpiredStory(story, now)) continue;
        const request = store.get([mode, story.id]);
        request.onsuccess = () => {
          try {
            const previous: unknown = request.result;
            const readAt = story.id === markRead ? new Date().toISOString()
              : previous === undefined ? null : restore(previous, mode).readAt;
            store.put({ mode, story, readAt } satisfies Record);
          } catch (error) { failure = error; tx.abort(); }
        };
      }
      tx.oncomplete = () => resolve();
      tx.onabort = () => reject(failure ?? tx.error ?? new Error("Reading-library write failed. No stories were evicted."));
      tx.onerror = () => reject(tx.error ?? new Error("Reading-library write failed. No stories were evicted."));
    });
  } finally { db.close(); }
}

export function mergeLibrary(current: Story[], retained: Story[], now = Date.now()): Story[] {
  const liveIds = new Set(current.map(story => story.id));
  return [...current, ...retained.filter(story => !liveIds.has(story.id)).map(story => ({ ...story, retained: true }))]
    .filter(story => !isExpiredStory(story, now))
    .sort((a, b) => (b.publishedAt ?? b.firstSeenAt).localeCompare(a.publishedAt ?? a.firstSeenAt));
}
