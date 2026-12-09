"use client";

import { useState } from "react";
import { type Story } from "../lib/news";
import { reportedMovement } from "../lib/ai-editorial";

export function TeaWriter({ story }: { story: Story }) {
  const draft = story.editorial?.editorial?.draft;
  if (!draft) return <p role="alert">This story has no published Tea. Your saved original report remains available.</p>;
  return <section className="story-explanation tea-narrative" aria-label="Spill the Tea">
    <h3>Spill the Tea</h3>
    {(draft.tea ?? [draft.happened, draft.why, draft.shareholder, draft.watchNext]).map((beat, index) =>
      <p className={index === 0 ? "tea-hook" : "tea-story"} key={index}>{beat.text}</p>)}
  </section>;
}

export function StockBadges({ story }: { story: Story }) {
  const state = story.editorial;
  const [expanded, setExpanded] = useState(false);
  const stocks = state?.stocks ?? story.stockMentions ?? [];
  const impacts = state?.editorial?.draft.impacts ?? [];
  if (!stocks.length) return null;
  return <div className="stock-impacts" aria-label="Named market instruments">
    <div className="stock-badges">{stocks.map(stock => {
      const impact = impacts.find(item => item.symbol === stock.symbol);
      const move = reportedMovement(story, stock);
      const direction = move ? `reported-${move.direction}` : impact?.direction ?? "unassessed";
      const arrow = direction === "reported-up" || direction === "potential-upside" ? "up" : direction === "reported-down" || direction === "potential-downside" ? "down" : "unclear";
      const label = move ? `Reported ${move.direction === "up" ? "rise" : "fall"} in this story` : direction === "potential-upside" ? "Possible upside" : direction === "potential-downside" ? "Possible downside" : direction === "unclear" ? "Unclear" : "Not assessed";
      return <button key={stock.symbol} className={`stock-badge impact-${direction}`} onClick={() => setExpanded(!expanded)}
        data-direction={arrow} data-basis={move ? "reported" : "interpretation"}
        aria-expanded={expanded} aria-label={`${stock.name}: ${label}. Show impact limitations.`}>
        <span>{stock.name}</span>
        <svg className="stock-direction" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
          <path fill="currentColor" d={arrow === "up" ? "M6 2 11 10H1Z" : arrow === "down" ? "M1 2H11L6 10Z" : "M2 1 10 6 2 11Z"} />
        </svg>
      </button>;
    })}</div>{expanded && <div className="impact-explanation"><p>Arrows show a move reported in this story when explicit; otherwise they show conditional AI interpretation. Neither is a live quote or a promise of the next price move. Grey means unclear or not assessed, never unaffected.</p>
      {stocks.map(stock => {
        const impact = impacts.find(item => item.symbol === stock.symbol);
        const move = reportedMovement(story, stock);
        return <p key={stock.symbol}><strong>{stock.name} · {stock.exchange ?? "NSE"} {stock.kind === "index" ? "index " : ""}{stock.symbol}</strong>
          {move && <> — Reported {move.direction === "up" ? "rise" : "fall"}: <q>{move.quote}</q>. This is a dated source observation, not a live quote or forecast.</>} — {impact
          ? `${impact.rationale} Condition: ${impact.condition} Horizon: ${impact.horizon}; confidence: ${impact.confidence}.`
          : "Named in the source; no stock-specific assessment is available."}</p>;
      })}</div>}
  </div>;
}

export function AiReceipt({ story }: { story: Story }) {
  const state = story.editorial;
  const entry = state?.editorial;
  return <section className="ai-receipt">
    <h4>Story writer &amp; stock impact</h4>
    <p className="reading-disclosure">AI-assisted interpretation is not independently verified reporting. Exact quote anchors do not prove a cause or a future price movement.</p>
    <StockBadges story={story} />
    <p>{entry ? `Model ${entry.model}; revision ${entry.modelRevision}; prompt ${entry.promptVersion}. Generated ${new Date(entry.generatedAt).toLocaleString("en-IN")}.`
      : "No prepared narrative is stored for this source. No AI narrative or directional stock assessment is being claimed."}</p>
    {entry?.model.startsWith("github-copilot/") && <p className="reading-disclosure">Copilot runs remotely through the local CLI and uses your account quota. This receipt identifies the requested model or Auto routing alias and CLI revision, not immutable hosted model weights.</p>}
    {entry && <details><summary>AI evidence anchors</summary><dl>
      {entry.draft.tea?.map((paragraph, index) => <div key={`tea-${index}`}><dt>Tea paragraph {index + 1} · {paragraph.basis}</dt>
        <dd>{paragraph.evidenceQuotes.map(quote => <blockquote key={quote}>{quote}</blockquote>)}</dd></div>)}
      {Object.entries({ Happened: entry.draft.happened, Cause: entry.draft.why, Shareholder: entry.draft.shareholder, Watch: entry.draft.watchNext }).map(([label, beat]) =>
        <div key={label}><dt>{label} · {beat.basis}</dt><dd>{beat.evidenceQuotes.length ? beat.evidenceQuotes.map(quote => <blockquote key={quote}>{quote}</blockquote>) : "Not established by the supplied source."}</dd></div>)}
      {entry.draft.impacts.map(impact => <div key={impact.symbol}><dt>{impact.symbol} · impact evidence anchor</dt><dd><blockquote>{impact.evidenceQuote}</blockquote></dd></div>)}
      <dt>Input/model cache identity</dt><dd className="editorial-fingerprint">{entry.key}</dd>
    </dl></details>}
    <p className="reading-disclosure">Company and index matching uses a reviewed subset, not a complete market directory or exposure model. An absent badge does not mean no exposure. A mention is not a measured market effect. Source material is limited to the headline and bounded RSS excerpt, not the full article or current company filings.</p>
  </section>;
}
