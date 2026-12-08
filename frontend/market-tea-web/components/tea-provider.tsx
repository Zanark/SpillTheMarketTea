"use client";
/* eslint-disable react-hooks/set-state-in-effect -- Browser-only preference hydration and explicit persistence failures synchronize external storage after SSR. */

import { createContext, useCallback, useContext, useEffect, useRef, useState } from "react";
import { fetchFeed, isStale, NewsFeed, safeSourceUrl } from "../lib/news";

type TeaState = {
  feed: NewsFeed | null; loading: boolean; error: string | null; refresh: () => void;
  saved: string[]; toggleSave: (id: string) => void; saveForLater: (id: string) => boolean; storageError: string | null;
  theme: "dark" | "light"; toggleTheme: () => void; now: number; ready: boolean;
  saveWarning: string | null; canRefresh: boolean;
};
const TeaContext = createContext<TeaState | null>(null);
const STORAGE_KEY = "market-tea.reader.v1";

export function TeaProvider({ children }: { children: React.ReactNode }) {
  const [feed, setFeed] = useState<NewsFeed | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string[]>([]);
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [storageError, setStorageError] = useState<string | null>(null);
  const [saveWarning, setSaveWarning] = useState<string | null>(null);
  const [nextRefreshAt, setNextRefreshAt] = useState(0);
  const [ready, setReady] = useState(false);
  const [now, setNow] = useState(0);
  const controller = useRef<AbortController | null>(null);
  const lastAttempt = useRef(0);
  const mounted = useRef(false);

  const refresh = useCallback(() => {
    if (controller.current || Date.now() - lastAttempt.current < 60_000) return;
    lastAttempt.current = Date.now();
    setNow(lastAttempt.current);
    setNextRefreshAt(lastAttempt.current + 60_000);
    const active = new AbortController();
    controller.current = active;
    setLoading(true);
    setError(null);
    // A previous response must never appear to be a newly refreshed feed.
    setFeed(null);
    const timer = setTimeout(() => active.abort(), 20_000);
    fetchFeed(active.signal).then(result => {
      if (mounted.current && controller.current === active) setFeed(result);
    }).catch((failure: unknown) => {
      if (mounted.current && controller.current === active) setError(active.signal.aborted
        ? "The news request timed out. No old or invented stories are being shown."
        : failure instanceof Error ? failure.message : "The news request failed.");
    }).finally(() => {
      clearTimeout(timer);
      if (controller.current === active) {
        controller.current = null;
        if (mounted.current) setLoading(false);
      }
    });
  }, []);

  useEffect(() => {
    mounted.current = true;
    setNow(Date.now());
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const value: unknown = JSON.parse(raw);
        if (typeof value !== "object" || value === null || !("saved" in value) || !("theme" in value)
          || !Array.isArray(value.saved) || value.saved.length > 200
          || !value.saved.every(id => typeof id === "string" && safeSourceUrl(id) === id)
          || (value.theme !== "dark" && value.theme !== "light")) throw new Error("Invalid saved preferences");
        setSaved([...new Set<string>(value.saved)]);
        setTheme(value.theme);
      }
    } catch {
      setStorageError("Browser storage is unavailable or invalid. Choices work for this visit but may not survive reload.");
    }
    setReady(true);
    refresh();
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
    };
  }, [refresh]);

  useEffect(() => {
    if (feed && now && isStale(feed.receivedAt, now) && document.visibilityState === "visible") refresh();
  }, [feed, now, refresh]);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    if (!ready || storageError) return;
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ saved, theme })); }
    catch { setStorageError("Browser storage could not save your choices. This visit still works; reload may lose them."); }
  }, [saved, theme, ready, storageError]);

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
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify({ saved: next, theme })); }
    catch {
      setStorageError("Browser storage could not save this story. Your reading position has not changed.");
      return false;
    }
    setSaved(next);
    return true;
  };
  return <TeaContext value={{ feed, loading, error, refresh, saved, toggleSave, saveForLater, storageError, saveWarning,
    canRefresh: !loading && now >= nextRefreshAt, theme,
    toggleTheme: () => setTheme(previous => previous === "dark" ? "light" : "dark"), now, ready }}>{children}</TeaContext>;
}

export function useTea() {
  const state = useContext(TeaContext);
  if (!state) throw new Error("Market Tea reader must be inside TeaProvider.");
  return state;
}
