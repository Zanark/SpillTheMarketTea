"use client";

import { useState } from "react";
import { ArrowUpRight } from "lucide-react";
import { type Story } from "../lib/news";
import { reportedMovement } from "../lib/ai-editorial";

export function TeaWriter({ story }: { story: Story }) {
  const draft = story.editorial?.editorial?.draft;
  if (story.browserRss) {
    return <section className="story-explanation tea-narrative" aria-label="Spill the Tea">
      <h3>Spill the Tea</h3>
      <p className="editorial-context-label">{story.publisher ?? story.domain} · Original feed</p>
      {story.excerpt && <p className="tea-story publisher-feed-text">{story.excerpt}</p>}
      <a className="original-report" href={story.url} target="_blank" rel="noreferrer">Read the original report <ArrowUpRight size={17} /></a>
      <details className="reading-receipts">
        <summary>Source &amp; freshness</summary>
        <p>{story.browserRss.input === "xml-import" ? "User-supplied XML; publisher origin not authenticated." :
          story.browserRss.input === "rss2json" ? "RSS via rss2json: cached upstream conversion, not a direct publisher fetch or real-time news." : "Direct browser RSS observation."}
          {story.browserRss.stored && " Personal tab copy; not fetched again. The original observation time is unchanged."}</p>
        <p>Publisher feed text, not an AI summary or the full article. Longer excerpts are limited to 75 words and 1,200 characters; the original report remains at its source.</p>
      </details>
    </section>;
  }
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
  const analysis = story.marketAnalysis?.analysis;
  const candidates = analysis?.stocks ?? [];
  const displayedStocks = [...new Map([...candidates.map(item => item.stock), ...stocks].map(stock => [stock.symbol, stock])).values()];
  if (!displayedStocks.length) return null;
  return <div className="stock-impacts" aria-label="News-related market instruments">
    <div className="stock-badges">{displayedStocks.map(stock => {
      const candidate = candidates.find(item => item.stock.symbol === stock.symbol)?.analysis;
      const impact = candidate ?? impacts.find(item => item.symbol === stock.symbol);
      const move = candidate?.relationship === "indirect" && !stocks.some(item => item.symbol === stock.symbol) ? null : reportedMovement(story, stock);
      const direction = move ? `reported-${move.direction}` : impact?.direction ?? "unassessed";
      const arrow = direction === "reported-up" || direction === "potential-upside" ? "up" : direction === "reported-down" || direction === "potential-downside" ? "down" : "unclear";
      const label = move ? `Reported ${move.direction === "up" ? "rise" : "fall"} in this story` : `${candidate ? `${candidate.relationship} ` : ""}${direction === "potential-upside" ? "Possible upside" : direction === "potential-downside" ? "Possible downside" : direction === "unclear" ? "Unclear" : "Not assessed"}`;
      return <button key={stock.symbol} className={`stock-badge impact-${direction}`} onClick={() => setExpanded(!expanded)}
        data-direction={arrow} data-basis={move ? "reported" : "interpretation"}
        aria-expanded={expanded} aria-label={`${stock.name}: ${label}. Show impact limitations.`}>
        <span>{candidate ? stock.symbol : stock.name}</span>
        <svg className="stock-direction" viewBox="0 0 12 12" aria-hidden="true" focusable="false">
          <path fill="currentColor" d={arrow === "up" ? "M6 2 11 10H1Z" : arrow === "down" ? "M1 2H11L6 10Z" : "M2 1 10 6 2 11Z"} />
        </svg>
      </button>;
    })}</div>{expanded && <div className="impact-explanation"><p>Arrows show a move reported in this story when explicit; otherwise they show conditional AI interpretation. Neither is a live quote or a promise of the next price move. Grey means unclear or not assessed, never unaffected.</p>
      {displayedStocks.map(stock => {
        const candidate = candidates.find(item => item.stock.symbol === stock.symbol)?.analysis;
        const impact = candidate ?? impacts.find(item => item.symbol === stock.symbol);
        const move = candidate?.relationship === "indirect" && !stocks.some(item => item.symbol === stock.symbol) ? null : reportedMovement(story, stock);
        return <p key={stock.symbol}><strong>{stock.name} · {stock.exchange ?? "NSE"} {stock.kind === "index" ? "index " : ""}{stock.symbol}</strong>
          {move && <> — Reported {move.direction === "up" ? "rise" : "fall"}: <q>{move.quote}</q>. This is a dated source observation, not a live quote or forecast.</>} — {impact
          ? `${impact.rationale} Condition: ${impact.condition} Horizon: ${impact.horizon}; confidence: ${impact.confidence}.`
          : "Named in the source; no stock-specific assessment is available."}
          {candidate && <> {candidate.relationship} · {candidate.channel}. Countercase: {candidate.counterCase} Business context is AI background, not separately verified; no supplier/partner relationship is implied.</>}</p>;
      })}</div>}
  </div>;
}

export function MarketImpactSummary({ story }: { story: Story }) {
  if (story.browserRss) return null;
  const state = story.marketAnalysis, entry = state?.analysis;
  return <section className="story-explanation market-impact-summary" aria-label="Possible stock impacts">
    <h3>What could this mean for stocks?</h3>
    {!entry ? <p className="reading-disclosure">{state?.error
      ? `Analysis unavailable — ${state.error.code}: ${state.error.message}`
      : state?.status === "pending"
        ? "Stock analysis is pending. Tea being ready does not mean stocks are unaffected; this card updates when analysis becomes available."
        : "This backend has not supplied a stock assessment. Missing badges do not mean no exposure."}</p>
      : <>
        <p>{entry.summary}</p>
        <p className="reading-disclosure">Conditional AI hypotheses, not price predictions or recommendations. Company business context is unverified AI background; NSE checks identity only.</p>
        {entry.stocks.map(({ stock, analysis }) => <details className="reading-extra" key={stock.symbol}>
          <summary>{stock.symbol} · {analysis.direction === "potential-upside" ? "Possible upside" : analysis.direction === "potential-downside" ? "Possible downside" : "Unclear / two-sided"} · {analysis.relationship}</summary>
          <p><strong>{stock.name}</strong> — {analysis.rationale}</p>
          <p><strong>What must happen:</strong> {analysis.condition}</p>
          <p><strong>What could break the link:</strong> {analysis.counterCase}</p>
          <p className="reading-disclosure">{analysis.horizon}; {analysis.confidence} confidence. Full business context, source anchors and model receipts are in Investor Mode.</p>
        </details>)}
        {!entry.stocks.length && <p>No defensible listed-company candidate was identified from the limited input. This does not establish that no stocks could be affected.</p>}
      </>}
  </section>;
}

export function AiReceipt({ story }: { story: Story }) {
  const state = story.editorial;
  const entry = state?.editorial;
  if (story.browserRss) return <section className="ai-receipt">
    <h4>Browser RSS context, not prepared AI</h4>
    <p>No AI writer or market-impact service is requested in this static mode. Tea displays the supplied publisher RSS excerpt without a generated opening; ELI5 uses original illustrative analogies. These are not verified article summaries or stock assessments.</p>
  </section>;
  return <section className="ai-receipt">
    <MarketAnalysisReceipt story={story} />
    <h4>Story writer &amp; stock impact</h4>
    <p className="reading-disclosure">AI-assisted interpretation is not independently verified reporting. Exact quote anchors do not prove a cause or a future price movement.</p>
    <StockBadges story={story} />
    <p>{entry ? `Model ${entry.model}; revision ${entry.modelRevision}; prompt ${entry.promptVersion}. Generated ${new Date(entry.generatedAt).toLocaleString("en-IN")}.`
      : "No prepared narrative is stored for this source. No AI narrative or directional stock assessment is being claimed."}</p>
    {entry?.model.startsWith("github-copilot/") && <p className="reading-disclosure">Copilot runs remotely through the local CLI and uses your account quota. This receipt identifies the requested model or Auto routing alias and CLI revision, not immutable hosted model weights.</p>}
    {entry && <details><summary>AI evidence anchors</summary><dl>
      {entry.draft.tea?.map((paragraph, index) => <div key={`tea-${index}`}><dt>Tea paragraph {index + 1} · {paragraph.basis}</dt>
        <dd>{paragraph.evidenceQuotes.map(quote => <blockquote key={quote}>{quote}</blockquote>)}</dd></div>)}
      {entry.draft.eli5?.map((paragraph, index) => <div key={`eli5-${index}`}><dt>ELI5 paragraph {index + 1} · {paragraph.basis}</dt>
        <dd>{paragraph.evidenceQuotes.map(quote => <blockquote key={quote}>{quote}</blockquote>)}</dd></div>)}
      {Object.entries({ Happened: entry.draft.happened, Cause: entry.draft.why, Shareholder: entry.draft.shareholder, Watch: entry.draft.watchNext }).map(([label, beat]) =>
        <div key={label}><dt>{label} · {beat.basis}</dt><dd>{beat.evidenceQuotes.length ? beat.evidenceQuotes.map(quote => <blockquote key={quote}>{quote}</blockquote>) : "Not established by the supplied source."}</dd></div>)}
      {entry.draft.impacts.map(impact => <div key={impact.symbol}><dt>{impact.symbol} · impact evidence anchor</dt><dd><blockquote>{impact.evidenceQuote}</blockquote></dd></div>)}
      <dt>Input/model cache identity</dt><dd className="editorial-fingerprint">{entry.key}</dd>
    </dl></details>}
    <p className="reading-disclosure">Source-name matching uses a small reviewed company/index subset. The separate AI analysis can propose other NSE equities and verifies their identities against the NSE directory; it does not verify economic exposure. An absent badge does not mean no exposure. Source material is limited to the headline and bounded RSS excerpt, not the full article or current company filings.</p>
  </section>;
}

function MarketAnalysisReceipt({ story }: { story: Story }) {
  const state = story.marketAnalysis, entry = state?.analysis;
  return <section className="market-analysis-receipt" aria-label="AI market-impact analysis">
    <h4>AI market-impact analysis</h4>
    {!entry ? <p className="reading-disclosure">{state?.error
      ? `${state.error.code}: ${state.error.message}`
      : "Market analysis is pending or was not supplied by this backend. An empty badge row does not mean no stocks could be affected."}</p>
      : <>
        <p>{entry.summary}</p>
        <p className="reading-disclosure">Direct and indirect effects are AI hypotheses, not observed prices, confirmed contracts or recommendations. Company business context is AI background knowledge, not separately verified research. NSE verifies the listed identity only, not the economic linkage. Coverage is NSE equities, not all exchanges.</p>
        <dl>{entry.stocks.map(({ stock, analysis }) => <div key={stock.symbol}>
          <dt>{stock.name} · NSE {stock.symbol} · {analysis.relationship} · {analysis.channel}</dt>
          <dd>{analysis.rationale}</dd>
          <dt>Company context · unverified AI background</dt><dd>{analysis.businessContext}</dd>
          <dt>Necessary condition</dt><dd>{analysis.condition}</dd>
          <dt>Countercase / materiality limits</dt><dd>{analysis.counterCase}</dd>
          <dt>Horizon / confidence</dt><dd>{analysis.horizon} / {analysis.confidence}</dd>
          <dt>Triggering source evidence</dt><dd><blockquote>{analysis.evidenceQuote}</blockquote></dd>
        </div>)}</dl>
        {!entry.stocks.length && <p>No defensible listed-company candidate was identified from these inputs. That is not a finding of no market impact.</p>}
        <p className="reading-disclosure">Model {entry.model}; revision {entry.modelRevision}; prompt {entry.promptVersion}. Generated {new Date(entry.generatedAt).toLocaleString("en-IN")}. <a href={entry.listing.sourceUrl} target="_blank" rel="noreferrer">NSE identity directory</a> observed {new Date(entry.listing.observedAt).toLocaleString("en-IN")}. Snapshot {entry.listing.fingerprint}.</p>
      </>}
  </section>;
}
