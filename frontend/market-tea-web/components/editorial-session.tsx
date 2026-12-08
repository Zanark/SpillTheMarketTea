"use client";

import { createContext, useCallback, useContext, useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from "react";
import { requestEditorial, type EditorialState } from "../lib/ai-editorial";
import { type Story } from "../lib/news";

type Snapshot = { state?: EditorialState; busy?: boolean; error?: string };
const snapshots = new Map<string, Snapshot>();
const listeners = new Set<() => void>();
const empty: Snapshot = {};
const Actions = createContext<null | { request: (generate: boolean) => void }>(null);
function identity(story: Story) {
  return JSON.stringify([story.url, story.title, story.excerpt, story.publishedAt, story.publisher, story.feedUrl]);
}
function publish(key: string, value: Snapshot) {
  snapshots.delete(key);
  snapshots.set(key, value);
  if (snapshots.size > 256) snapshots.delete(snapshots.keys().next().value!);
  for (const listener of listeners) listener();
}
function subscribe(listener: () => void) { listeners.add(listener); return () => { listeners.delete(listener); }; }

export function useEditorial(story: Story) {
  const key = identity(story);
  return useSyncExternalStore(subscribe, () => snapshots.get(key) ?? empty, () => empty);
}

export function EditorialSession({ story, children }: { story: Story; children: ReactNode }) {
  const key = identity(story);
  const active = useRef<AbortController | null>(null);
  const request = useCallback((generate: boolean) => {
    if (active.current) return;
    const controller = new AbortController();
    active.current = controller;
    let timer = setTimeout(() => controller.abort(), generate ? 125_000 : 20_000);
    publish(key, { state: snapshots.get(key)?.state, busy: true });
    const load = async () => {
      let state = await requestEditorial(story, generate, controller.signal);
      if (!generate && state.status === "not-generated" && !controller.signal.aborted) {
        publish(key, { state, busy: true });
        clearTimeout(timer);
        timer = setTimeout(() => controller.abort(), 125_000);
        state = await requestEditorial(story, true, controller.signal);
      }
      return state;
    };
    load().then(state => {
      if (!controller.signal.aborted) publish(key, { state });
    }).catch((error: unknown) => {
      if (active.current === controller) publish(key, { state: snapshots.get(key)?.state,
        error: controller.signal.aborted ? "The writer request timed out. No partial story was shown."
          : error instanceof Error ? error.message : "The writer request failed." });
    }).finally(() => {
      clearTimeout(timer);
      if (active.current === controller) active.current = null;
    });
  }, [key, story]);
  useEffect(() => {
    if (!snapshots.get(key)?.state?.editorial) request(false);
    return () => {
      const controller = active.current;
      active.current = null;
      controller?.abort();
      const snapshot = snapshots.get(key);
      if (snapshot?.busy) publish(key, { state: snapshot.state });
    };
  }, [key, request]);
  return <Actions.Provider value={{ request }}>{children}</Actions.Provider>;
}

export function TeaWriter({ story }: { story: Story }) {
  const { state, busy, error } = useEditorial(story);
  const actions = useContext(Actions);
  const draft = state?.editorial?.draft;
  return <section className="story-explanation tea-narrative" aria-label="Spill the Tea">
    <h3>Spill the Tea</h3>
    {draft ? <>{[draft.happened, draft.why, draft.shareholder, draft.watchNext].map((beat, index) =>
      <p className={index === 0 ? "tea-hook" : "tea-story"} key={index}>{beat.text}</p>)}</>
      : <p className="reading-disclosure">{busy ? "Brewing the story..." : state?.status === "not-configured"
        ? "The story writer isn't connected yet. The original report and source brief are in Investor Mode."
        : state?.status === "not-generated" ? "This story hasn't been written yet."
          : "The story writer hasn't returned a narrative."}</p>}
    {error && <p className="source-error-detail" role="alert">{error}</p>}
    {!draft && !busy && actions && state?.configured && <button className="text-button" onClick={() => actions.request(true)}>Brew this story</button>}
    {!draft && !busy && actions && error && !state?.configured && <button className="text-button" onClick={() => actions.request(false)}>Retry writer connection</button>}
  </section>;
}

export function StockBadges({ story }: { story: Story }) {
  const { state } = useEditorial(story);
  const [expanded, setExpanded] = useState(false);
  const stocks = state?.stocks ?? story.stockMentions ?? [];
  const impacts = state?.editorial?.draft.impacts ?? [];
  if (!stocks.length) return null;
  return <div className="stock-impacts" aria-label="Conditional stock impact">
    <div className="stock-badges">{stocks.map(stock => {
      const impact = impacts.find(item => item.symbol === stock.symbol);
      const direction = impact?.direction ?? "unassessed";
      const label = direction === "potential-upside" ? "Possible upside" : direction === "potential-downside" ? "Possible downside" : direction === "unclear" ? "Unclear" : "Not assessed";
      return <button key={stock.symbol} className={`stock-badge impact-${direction}`} onClick={() => setExpanded(!expanded)}
        aria-expanded={expanded} aria-label={`${stock.name}: ${label}. Show impact limitations.`}>
        <span aria-hidden="true">{direction === "potential-upside" ? "↗" : direction === "potential-downside" ? "↘" : "?"}</span>
        {stock.name}
      </button>;
    })}</div>{expanded && <div className="impact-explanation"><p>Conditional AI interpretation, not a price forecast. Grey means unclear or not assessed, never unaffected.</p>
      {stocks.map(stock => {
        const impact = impacts.find(item => item.symbol === stock.symbol);
        return <p key={stock.symbol}><strong>{stock.name} · NSE {stock.symbol}</strong> — {impact
          ? `${impact.rationale} Condition: ${impact.condition} Horizon: ${impact.horizon}; confidence: ${impact.confidence}.`
          : "Named in the source; no stock-specific assessment is available."}</p>;
      })}</div>}
  </div>;
}

export function AiReceipt({ story }: { story: Story }) {
  const { state, error } = useEditorial(story);
  const entry = state?.editorial;
  return <section className="ai-receipt">
    <h4>Story writer &amp; stock impact</h4>
    <p className="reading-disclosure">AI-assisted interpretation is not independently verified reporting. Exact quote anchors do not prove a cause or a future price movement.</p>
    <StockBadges story={story} />
    <p>{entry ? `Model ${entry.model}; revision ${entry.modelRevision}; prompt ${entry.promptVersion}. Generated ${new Date(entry.generatedAt).toLocaleString("en-IN")}.`
      : state?.configured ? "The writer is connected; this story has not been generated." : "No model is connected. No AI narrative or directional stock assessment is being claimed."}</p>
    {error && <p role="alert">{error}</p>}
    {entry && <details><summary>AI evidence anchors</summary><dl>
      {Object.entries({ Happened: entry.draft.happened, Cause: entry.draft.why, Shareholder: entry.draft.shareholder, Watch: entry.draft.watchNext }).map(([label, beat]) =>
        <div key={label}><dt>{label} · {beat.basis}</dt><dd>{beat.evidenceQuotes.length ? beat.evidenceQuotes.map(quote => <blockquote key={quote}>{quote}</blockquote>) : "Not established by the supplied source."}</dd></div>)}
      {entry.draft.impacts.map(impact => <div key={impact.symbol}><dt>{impact.symbol} · impact evidence anchor</dt><dd><blockquote>{impact.evidenceQuote}</blockquote></dd></div>)}
      <dt>Input/model cache identity</dt><dd className="editorial-fingerprint">{entry.key}</dd>
    </dl></details>}
    <p className="reading-disclosure">Only ten reviewed NSE identities are recognized. An absent badge does not mean no exposure. A company mention is not a measured market effect. Source material is limited to the headline and bounded RSS excerpt, not the full article or current company filings.</p>
  </section>;
}
