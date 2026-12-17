"use client";
/* eslint-disable react-hooks/set-state-in-effect -- Browser-only preference hydration and explicit persistence failures synchronize external storage after SSR. */

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from "react";
import { apiOrigin, fetchFeed, isStale, NewsFeed, safeSourceUrl, type Story, type Topic } from "../lib/news";
import { RSS_SOURCES } from "../lib/rss-sources";
import { browserRssFeed, fetchBrowserRss, readPersonalRss, snapshotReceipt, writePersonalRss } from "../lib/browser-rss";
import { parseRss, RSS_MAX_BYTES, type RssSnapshot } from "../lib/rss-parser";
import { isExpiredStory, mergeLibrary, readLibrary, retainStories } from "../lib/reading-library";
import { publicTeaFor } from "../lib/public-tea";

type TeaState = {
  feed: NewsFeed | null; loading: boolean; error: string | null; refresh: () => void;
  saved: string[]; toggleSave: (id: string) => void; saveForLater: (id: string) => boolean; storageError: string | null;
  theme: "dark" | "light"; toggleTheme: () => void; now: number; ready: boolean;
  saveWarning: string | null; canRefresh: boolean;
  market: "IN" | "US"; setMarket: (market: "IN" | "US") => void;
  selectedFeed: string; setSelectedFeed: (url: string) => void;
  readerQuery: string; setReaderQuery: (query: string) => void;
  readerTopic: Topic | undefined; setReaderTopic: (topic: Topic | undefined) => void;
  readyByFeed: Record<string, number>;
  depthView: boolean; setDepthView: (enabled: boolean) => void;
  browserOnly: boolean; importXml: (file: File, feedUrl: string) => Promise<void>;
  importError: string | null; importNotice: string | null;
  readStories: string[]; markRead: (id: string) => Promise<boolean>;
  glassOpacity: number; setGlassOpacity: (opacity: number) => void;
};
const TeaContext = createContext<TeaState | null>(null);
const STORAGE_KEY = "market-tea.reader.v1";
const CARD_OPACITY_DEFAULT = { dark: 60, light: 45 };

export function TeaProvider({ children }: { children: React.ReactNode }) {
  const [feed, setFeed] = useState<NewsFeed | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [market, setMarketState] = useState<"IN" | "US">("IN");
  const [selectedFeed, setSelectedFeed] = useState("all");
  const [readerQuery, setReaderQuery] = useState("");
  const [readerTopic, setReaderTopic] = useState<Topic | undefined>();
  const [depthView, setDepthView] = useState(false);
  const [opacityOverride, setGlassOpacity] = useState<number>();
  const glassOpacity = opacityOverride ?? CARD_OPACITY_DEFAULT[theme];
  const [library, setLibrary] = useState<Story[]>([]);
  const [readStories, setReadStories] = useState<string[]>([]);
  const [libraryReady, setLibraryReady] = useState(false);
  const [libraryError, setLibraryError] = useState<string | null>(null);
  const marketRef = useRef<"IN" | "US">("IN");
  const [storageError, setStorageError] = useState<string | null>(null);
  const [saveWarning, setSaveWarning] = useState<string | null>(null);
  const [nextRefreshAt, setNextRefreshAt] = useState(0);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(0);
  const controller = useRef<AbortController | null>(null);
  const lastAttempt = useRef(0);
  const lastQuietAttempt = useRef(0);
  const mounted = useRef(false);
  const browserOnly = !apiOrigin();
  const snapshots = useRef<RssSnapshot[]>([]);
  const storedFeeds = useRef(new Set<string>());
  const [importError, setImportError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [contentStorageError, setContentStorageError] = useState<string | null>(null);
  const persistContent = useCallback((values: RssSnapshot[]) => {
    try { writePersonalRss(values); }
    catch {
      // Remove a superseded copy instead of silently reopening it after a failed write.
      try { sessionStorage.removeItem("market-tea.personal-rss.v1"); } catch { /* Storage is blocked. */ }
      setContentStorageError("Personal RSS could not be stored in this tab (blocked storage or 2 MB limit). Reading works for this page; navigation/reload may lose content.");
    }
  }, []);

  const refresh = useCallback((quiet = false) => {
    if (marketRef.current !== "IN" || controller.current
      || Date.now() - (quiet ? lastQuietAttempt.current : lastAttempt.current) < (quiet ? 15_000 : 60_000)) return;
    if (quiet) lastQuietAttempt.current = Date.now();
    else {
      lastAttempt.current = Date.now();
      setNow(lastAttempt.current);
      setNextRefreshAt(lastAttempt.current + 60_000);
    }
    const active = new AbortController();
    controller.current = active;
    if (!quiet) { setLoading(true); setError(null); }
    // A previous response must never appear to be a newly refreshed feed.
    if (!browserOnly && !quiet) setFeed(null);
    const timer = setTimeout(() => active.abort(), browserOnly ? 45_000 : 20_000);
    const request = browserOnly ? fetchBrowserRss(active.signal, snapshots.current).then(async result => {
      if (!mounted.current || controller.current !== active) return result.feed;
      const current = new Set(result.snapshots.map(snapshot => snapshot.feedUrl));
      const copies = snapshots.current.filter(snapshot => !current.has(snapshot.feedUrl)).filter(snapshot => {
        try { parseRss(snapshot); return true; } catch { return false; }
      });
      snapshots.current = [...result.snapshots, ...copies];
      storedFeeds.current = new Set([...copies.map(snapshot => snapshot.feedUrl),
        ...(result.feed.feeds ?? []).filter(receipt => receipt.status === "stored").map(receipt => receipt.url)]);
      persistContent(snapshots.current);
      const received = Date.now();
      const publicFeed = browserRssFeed(snapshots.current, result.feed.feeds ?? [], received, storedFeeds.current);
      try {
        const overlays = await Promise.all(publicFeed.stories.map(story => publicTeaFor(story, received)));
        publicFeed.stories = publicFeed.stories.map((story, index) => overlays[index] ? { ...story, publicTea: overlays[index] } : story);
      } catch (failure) {
        console.warn("Published editorial could not be verified; showing publisher RSS.", failure);
        publicFeed.overlayUnavailable = true;
      }
      return publicFeed;
    }) : fetchFeed(active.signal);
    request.then(result => {
      if (mounted.current && controller.current === active) {
        setError(null);
        setFeed(previous => quiet && previous ? { ...previous, preparation: result.preparation,
          stories: previous.stories.map(story => {
            const updated = result.stories.find(item => item.id === story.id);
            return updated && updated.title === story.title && updated.excerpt === story.excerpt
              ? { ...story, editorial: updated.editorial, marketAnalysis: updated.marketAnalysis,
                image: updated.image, imageError: updated.imageError } : story;
          }) } : result);
      }
    }).catch((failure: unknown) => {
      if (mounted.current && controller.current === active) setError(quiet
        ? "Background preparation update failed. The displayed story and its original observation time are unchanged; use Refresh to retry."
        : active.signal.aborted
        ? "The news request timed out. No old or invented stories are being shown."
        : failure instanceof Error ? failure.message : "The news request failed.");
    }).finally(() => {
      clearTimeout(timer);
      if (controller.current === active) {
        controller.current = null;
        if (mounted.current) setLoading(false);
      }
    });
  }, [browserOnly, persistContent]);

  const expiredLibraryStory = library.some(story => isExpiredStory(story, now));
  useEffect(() => {
    mounted.current = true;
    setNow(Date.now());
    if (browserOnly) {
      try {
        snapshots.current = readPersonalRss();
        storedFeeds.current = new Set(snapshots.current.map(snapshot => snapshot.feedUrl));
        if (snapshots.current.length) setFeed(browserRssFeed(snapshots.current, snapshots.current.map(snapshot => snapshotReceipt(snapshot, true)), Date.now(), true));
      } catch {
        setContentStorageError("Personal RSS storage is unavailable, expired or invalid. No stored content was restored; import a current reviewed feed again.");
      }
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const value: unknown = JSON.parse(raw);
        if (typeof value !== "object" || value === null || !("saved" in value) || !("theme" in value)
          || !Array.isArray(value.saved) || value.saved.length > 200
          || !value.saved.every(id => typeof id === "string" && safeSourceUrl(id) === id)
          || (value.theme !== "dark" && value.theme !== "light")
          || ("market" in value && value.market !== "IN" && value.market !== "US")
          || ("depthView" in value && typeof value.depthView !== "boolean")
          || ("glassOpacity" in value && (typeof value.glassOpacity !== "number"
            || !Number.isInteger(value.glassOpacity) || value.glassOpacity < 0 || value.glassOpacity > 100))
          || ("selectedFeed" in value && value.selectedFeed !== "all"
            && !RSS_SOURCES.some(source => source.url === value.selectedFeed))) throw new Error("Invalid saved preferences");
        setSaved([...new Set<string>(value.saved)]);
        setTheme(value.theme);
        if ("depthView" in value && typeof value.depthView === "boolean") setDepthView(value.depthView);
        if ("glassOpacity" in value && typeof value.glassOpacity === "number"
          && "glassOpacityVersion" in value
          && (value.glassOpacityVersion === 3
            // Version 2 saved the 60% default even when the slider was untouched.
            || (value.glassOpacityVersion === 2 && value.glassOpacity !== CARD_OPACITY_DEFAULT.dark))) {
          setGlassOpacity(value.glassOpacity);
        }
        if ("selectedFeed" in value && typeof value.selectedFeed === "string") setSelectedFeed(value.selectedFeed);
        if ("market" in value && (value.market === "IN" || value.market === "US")) {
          marketRef.current = value.market;
          setMarketState(value.market);
        }
      }
    } catch {
      setStorageError("Browser storage is unavailable or invalid. Choices work for this visit but may not survive reload.");
    }
    setReady(true);
    refresh();
    if (marketRef.current === "US") setLoading(false);
    const clock = setInterval(() => setNow(Date.now()), 15_000);
    const resumeClock = () => setNow(Date.now());
    document.addEventListener("visibilitychange", resumeClock);
    return () => {
      mounted.current = false;
      clearInterval(clock);
      document.removeEventListener("visibilitychange", resumeClock);
      controller.current?.abort();
      controller.current = null;
      lastAttempt.current = 0;
      lastQuietAttempt.current = 0;
    };
  }, [refresh, browserOnly]);

  useEffect(() => {
    let active = true;
    readLibrary(browserOnly ? "browser" : "prepared").then(value => {
      if (!active) return;
      setLibrary(value.stories);
      setReadStories(value.read);
    }).catch((failure: unknown) => {
      if (active) setLibraryError(`The personal reading library could not be restored. Mark-as-read is disabled to protect existing history. ${failure instanceof Error ? failure.message : "Browser storage is unavailable."}`);
    }).finally(() => { if (active) setLibraryReady(true); });
    return () => { active = false; };
  }, [browserOnly, expiredLibraryStory]);

  useEffect(() => {
    if (!libraryReady || !feed || libraryError) return;
    const stories = feed.stories.filter(story => browserOnly ? Boolean(story.browserRss) : story.editorial?.status === "ready");
    setLibrary(previous => mergeLibrary(stories, previous));
    retainStories(stories, browserOnly ? "browser" : "prepared").catch((failure: unknown) =>
      setLibraryError(`Unread stories could not be retained; existing records were not evicted. Mark-as-read is disabled. ${failure instanceof Error ? failure.message : "Browser storage is unavailable."}`));
  }, [feed, libraryReady, browserOnly, libraryError]);

  const importXml = async (file: File, feedUrl: string) => {
    setImportError(null); setImportNotice(null);
    try {
      if (!browserOnly || marketRef.current !== "IN" || controller.current) throw new Error("Wait for the current feed request before importing.");
      if (file.size > RSS_MAX_BYTES) throw new Error("RSS XML exceeds the 1 MB limit.");
      const snapshot: RssSnapshot = { feedUrl, xml: await file.text(), input: "xml-import", observedAt: new Date().toISOString() };
      if (controller.current) throw new Error("A feed refresh started while reading this file. Wait, then import again.");
      const parsed = parseRss(snapshot);
      if (!mounted.current || marketRef.current !== "IN") return;
      snapshots.current = [...snapshots.current.filter(item => item.feedUrl !== feedUrl).filter(item => {
        try { parseRss(item); return true; } catch { return false; }
      }), snapshot];
      storedFeeds.current.delete(feedUrl);
      const receipts = (feed?.feeds ?? []).filter(item => item.url !== feedUrl);
      receipts.push(snapshotReceipt(snapshot));
      setFeed(browserRssFeed(snapshots.current, receipts, Date.now(), storedFeeds.current));
      persistContent(snapshots.current);
      setImportNotice(`Imported ${parsed.stories.length} admitted story record(s); ${parsed.skipped} invalid/old and ${parsed.marketExcluded} outside Indian-market scope. This file is user-supplied, not proof of a successful direct browser fetch or authenticated publisher origin.`);
    } catch (failure) { setImportError(failure instanceof Error ? failure.message : "The XML file could not be read."); }
  };

  useEffect(() => {
    if (market === "IN" && feed && now && !error && isStale(feed.receivedAt, now) && document.visibilityState === "visible") refresh();
  }, [feed, now, refresh, market, error]);

  useEffect(() => {
    if (market === "IN" && ready && !loading && now >= nextRefreshAt && document.visibilityState === "visible"
      && feed?.stories.length === 0 && (feed.preparation?.pending ?? 0) > 0) refresh();
  }, [market, ready, loading, now, nextRefreshAt, feed, refresh]);

  useEffect(() => {
    if (!browserOnly && market === "IN" && ready && !loading && !error && now && document.visibilityState === "visible"
      && feed?.stories.some(story => story.marketAnalysis?.status === "pending"
        || story.marketAnalysis?.status === "failed")) refresh(true);
  }, [browserOnly, market, ready, loading, error, now, feed, refresh]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.style.setProperty("--card-opacity", String(glassOpacity / 100));
    if (!ready || storageError) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ saved, theme, market, selectedFeed, depthView, glassOpacity: opacityOverride, glassOpacityVersion: 3 })); }
    catch { setStorageError("Browser storage could not save your choices. This visit still works; reload may lose them."); }
  }, [saved, theme, market, selectedFeed, depthView, glassOpacity, opacityOverride, ready, storageError]);

  const setMarket = (next: "IN" | "US") => {
    marketRef.current = next;
    setMarketState(next);
    if (next === "US") {
      if (controller.current) {
        lastAttempt.current = 0;
        setNextRefreshAt(0);
      }
      controller.current?.abort();
      controller.current = null;
      setLoading(false);
    } else refresh();
  };

  const toggleSave = (id: string) => {
    setSaveWarning(null);
    if (saved.includes(id)) setSaved(saved.filter(value => value !== id));
    else if (saved.length >= 200) setSaveWarning("The 200-link local library is full. Remove a saved link before adding another.");
    else setSaved([...saved, id]);
  };
  const saveForLater = (id: string): boolean => {
    setSaveWarning(null);
    if (!ready || storageError) {
      setSaveWarning("This story was not saved. Browser storage must be available before save-and-next can continue.");
      return false;
    }
    if (saved.includes(id)) return true;
    if (saved.length >= 200) {
      setSaveWarning("The 200-link local library is full. Remove a saved link before adding another.");
      return false;
    }
    const next = [...saved, id];
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ saved: next, theme, market, selectedFeed, depthView, glassOpacity: opacityOverride, glassOpacityVersion: 3 })); }
    catch {
      setStorageError("Browser storage could not save this story. Your reading position has not changed.");
      return false;
    }
    setSaved(next);
    return true;
  };
  const allStories = useMemo(() => mergeLibrary(feed?.stories ?? [], library, now), [feed, library, now]);
  const markRead = async (id: string): Promise<boolean> => {
    const story = allStories.find(item => item.id === id);
    if (!story || !libraryReady || libraryError) {
      setSaveWarning("This story was not marked read. A working personal reading library is required; your position is unchanged.");
      return false;
    }
    try {
      await retainStories([story], browserOnly ? "browser" : "prepared", id);
      setReadStories(previous => [...new Set([...previous, id])]);
      return true;
    } catch (failure) {
      setSaveWarning(`Could not persist the read marker. Your position is unchanged. ${failure instanceof Error ? failure.message : "Browser storage is unavailable."}`);
      return false;
    }
  };
  const readyByFeed = useMemo(() => Object.fromEntries((feed?.feeds ?? []).map(receipt => [receipt.url,
    allStories.filter(story => (browserOnly ? Boolean(story.browserRss) : story.editorial?.status === "ready")
      && (story.feedUrls ?? [story.feedUrl]).includes(receipt.url)).length])), [feed, allStories, browserOnly]);
  const visibleFeed = useMemo(() => (feed || library.length ? { ...(feed ?? {
    receivedAt: library.reduce((latest, story) => story.firstSeenAt > latest ? story.firstSeenAt : latest, library[0].firstSeenAt),
    source: "Personal reading library · retained observations", skipped: 0,
  }), stories: allStories.filter(story =>
    (browserOnly ? Boolean(story.browserRss) : story.editorial?.status === "ready") && (selectedFeed === "all" || (story.feedUrls ?? [story.feedUrl]).includes(selectedFeed))) }
  : null), [feed, library, allStories, selectedFeed, browserOnly]);
  return <TeaContext value={{ feed: visibleFeed, loading: loading || !libraryReady, error, refresh: () => refresh(), saved, toggleSave, saveForLater, storageError: [storageError, contentStorageError, libraryError].filter(Boolean).join(" ") || null, saveWarning,
    readStories, markRead, glassOpacity, setGlassOpacity,
    browserOnly, importXml, importError, importNotice,
    selectedFeed, setSelectedFeed, readerQuery, setReaderQuery, readerTopic, setReaderTopic, readyByFeed, depthView, setDepthView,
    canRefresh: market === "IN" && !loading && now >= nextRefreshAt, theme, market, setMarket,
    toggleTheme: () => setTheme(previous => previous === "dark" ? "light" : "dark"), now, ready }}>{children}</TeaContext>;
}

export function useTea() {
  const state = useContext(TeaContext);
  if (!state) throw new Error("Market Tea reader must be inside TeaProvider.");
  return state;
}
