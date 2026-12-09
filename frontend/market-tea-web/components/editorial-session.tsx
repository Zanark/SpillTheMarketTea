"use client";

import { useState } from "react";
import { type Story } from "../lib/news";

export function TeaWriter({ story }: { story: Story }) {
  const draft = story.editorial?.editorial?.draft;
  if (!draft) return <p role="alert">This story has no published Tea. Your saved original report remains available.</p>;
  return <section className="story-explanation tea-narrative" aria-label="Spill the Tea">
    <h3>Spill the Tea</h3>
    {[draft.happened, draft.why, draft.shareholder, draft.watchNext].map((beat, index) =>
      <p className={index === 0 ? "tea-hook" : "tea-story"} key={index}>{beat.text}</p>)}
  </section>;
}

export function StockBadges({ story }: { story: Story }) {
  const state = story.editorial;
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
      {Object.entries({ Happened: entry.draft.happened, Cause: entry.draft.why, Shareholder: entry.draft.shareholder, Watch: entry.draft.watchNext }).map(([label, beat]) =>
        <div key={label}><dt>{label} · {beat.basis}</dt><dd>{beat.evidenceQuotes.length ? beat.evidenceQuotes.map(quote => <blockquote key={quote}>{quote}</blockquote>) : "Not established by the supplied source."}</dd></div>)}
      {entry.draft.impacts.map(impact => <div key={impact.symbol}><dt>{impact.symbol} · impact evidence anchor</dt><dd><blockquote>{impact.evidenceQuote}</blockquote></dd></div>)}
      <dt>Input/model cache identity</dt><dd className="editorial-fingerprint">{entry.key}</dd>
    </dl></details>}
    <p className="reading-disclosure">Only ten reviewed NSE identities are recognized. An absent badge does not mean no exposure. A company mention is not a measured market effect. Source material is limited to the headline and bounded RSS excerpt, not the full article or current company filings.</p>
  </section>;
}
