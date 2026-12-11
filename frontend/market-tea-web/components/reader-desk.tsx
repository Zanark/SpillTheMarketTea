"use client";

import Link from "next/link";
import { ArrowDown, ArrowRight, ArrowUpRight, Bookmark, Check, ChevronDown, CircleAlert, Coffee, ExternalLink, RefreshCw, Search, ShieldCheck, Sparkles } from "lucide-react";
import { useState } from "react";
import { filterStories, formatTime, isStale, SOURCE_URL, storyTime, Story, Topic } from "../lib/news";
import { useTea } from "./tea-provider";
import { buildEditorial } from "../lib/editorial";
import { StockBadges } from "./editorial-session";
import { BrowserRssControls } from "./browser-rss-controls";
import { RSS_SOURCES } from "../lib/rss-sources";

type Section = "brief" | "markets" | "companies" | "economy" | "saved";
const headings: Record<Section, { eyebrow: string; title: string; accent: string; description: string }> = {
  brief: { eyebrow: "YOUR DAILY DOSE OF CONTEXT", title: "Big money moves.", accent: "Small words.", description: "Business, markets and the economy. The actual headlines, with a little less head-scratching." },
  markets: { eyebrow: "THE MARKET PULSE", title: "Beyond the", accent: "green and red.", description: "Understand the market conversation. Prices only appear when an authorized real-time feed is connected." },
  companies: { eyebrow: "BEHIND THE BUSINESS", title: "Big companies.", accent: "Bigger questions.", description: "Look past the headline. Revenue, profit and what a company actually reported are different things." },
  economy: { eyebrow: "THE BIG PICTURE, UNPACKED", title: "The economy.", accent: "Your everyday.", description: "Rates, prices and policy without the jargon avalanche. Start with what the source actually says." },
  saved: { eyebrow: "YOUR READING SHELF", title: "Good context.", accent: "Keep it close.", description: "Your source links, saved only in this browser. Current matches are fetched again; old observations are not passed off as live." },
};

export function BriefFilters() {
  const { feed, selectedFeed, setSelectedFeed, readyByFeed, browserOnly,
    readerQuery, setReaderQuery, readerTopic, setReaderTopic } = useTea();
  return <section className="section-menu-group section-menu-filters" aria-label="Search and filter news">
    <p className="section-menu-heading">News filters</p>
    <div className="reader-search">
      <label className="feed-picker">RSS feed<select value={selectedFeed} onChange={event => setSelectedFeed(event.target.value)}>
        <option value="all">All feeds</option>{RSS_SOURCES.map(source => {
          const receipt = feed?.feeds?.find(item => item.url === source.url);
          return <option key={source.url} value={source.url}>{source.name}{receipt?.status === "unavailable"
            ? ` · unavailable${readyByFeed[source.url] ? " · personal copy" : ""}`
            : receipt ? ` · ${readyByFeed[source.url]} ${browserOnly ? "RSS records" : "ready"}` : " · not checked"}</option>;
        })}
      </select></label>
      <label className="search-field"><Search size={17} /><span className="sr-only">Search current headlines</span>
        <input type="search" value={readerQuery} onChange={event => setReaderQuery(event.target.value)} placeholder="Search your reading library" />
      </label>
      <div className="topic-filters" aria-label="Filter current headlines">
        {([undefined, "Markets", "Companies", "Economy"] as const).map(item =>
          <button key={item ?? "all"} className={readerTopic === item ? "chip selected" : "chip"} aria-pressed={readerTopic === item}
            onClick={() => setReaderTopic(item)}>{item ?? "All"}</button>)}
      </div>
    </div>
  </section>;
}

export function SourceStatus({ compact = false }: { compact?: boolean }) {
  const { feed, loading, error, now, refresh, canRefresh, browserOnly } = useTea();
  const stale = feed && now ? isStale(feed.receivedAt, now) : false;
  const preparation = feed?.preparation?.lastError && <details className="feed-preparation-status">
    <summary><CircleAlert size={17} /><span>{feed.preparation.lastError.code === "EDITORIAL_RUN_LIMIT" ? "Preparation paused" : "Preparation issue"}</span><ChevronDown size={15} /></summary>
    <div><p>{feed.preparation.lastError.message}</p><p>{feed.preparation.pending} pending and {feed.preparation.failed} failed in the current source window across all feeds. A successful RSS fetch does not mean a completed story is ready.</p></div>
  </details>;
  if (compact) return <div className="brief-refresh">
    <button className="text-button" onClick={refresh} disabled={!canRefresh} title={loading ? "Refreshing news" : canRefresh ? "Refresh news" : "Refresh is available once per minute"} aria-busy={loading}><RefreshCw size={17} className={loading ? "spin" : ""} />Refresh</button>
    {preparation}
    <BrowserRssControls />
    {error && <p className="source-error-detail" role="alert">{error}</p>}
    {!browserOnly && feed?.feeds?.filter(item => item.status === "unavailable").map(item => <p key={item.url} className="source-error-detail" role="alert">{item.error} Choose another feed in filters if needed.</p>)}
  </div>;
  return <section className={`source-status ${error ? "source-error" : ""}`} aria-label="News source status">
    <div className="source-status-copy"><span className={`status-dot ${loading ? "pulse" : ""}`} /><span>{loading ? "Requesting current news metadata" : error ? "News feed unavailable" : stale ? "News response is stale" : "Current source request"}<small>{feed ? `Received ${formatTime(feed.receivedAt)} · ${feed.source} · not a guaranteed real-time wire` : "No preloaded stories. No fictional fallback. No real-time guarantee."}</small></span></div>
    <button className="text-button" onClick={refresh} disabled={!canRefresh} title="Requests are limited to once per minute"><RefreshCw size={14} className={loading ? "spin" : ""} />{loading ? "Refreshing" : canRefresh ? "Refresh" : "Refresh in <1m"}</button>
    {feed?.preparation?.lastError && <p className="source-error-detail">{feed.preparation.lastError.message} {feed.preparation.pending} pending and {feed.preparation.failed} failed across all feeds in the current source window.</p>}
    {error && <p className="source-error-detail" role="alert">{error} Refresh requests are limited to once per minute.</p>}
    <BrowserRssControls />
    {feed && feed.skipped > 0 && <p className="source-error-detail">{feed.skipped} metadata record(s) were excluded by source, language, timestamp or freshness validation. None were repaired.</p>}
    {!browserOnly && feed?.feeds?.filter(item => item.status === "unavailable").map(item => <p key={item.url} className="source-error-detail" role="alert">{item.error} Other available publisher feeds are shown.</p>)}
    {!!feed?.marketExcluded && <p className="source-error-detail">Indian-market scope: {feed.marketExcluded} feed record(s) without a recognized Indian-market reference were excluded. Headline/excerpt rules are conservative, not complete coverage.</p>}
  </section>;
}

export function SaveButton({ story, compact = false }: { story: Story; compact?: boolean }) {
  const { saved, toggleSave } = useTea();
  const selected = saved.includes(story.id);
  return <button className={`save-button ${selected ? "selected" : ""}`} onClick={() => toggleSave(story.id)} aria-pressed={selected} aria-label={`${selected ? "Unsave" : "Save"} ${story.title}`}>
    {selected ? <Check size={17} /> : <Bookmark size={17} />}{!compact && <span>{selected ? "Saved" : "Save story"}</span>}
  </button>;
}

export function StoryCard({ story, lead = false, number }: { story: Story; lead?: boolean; number?: number }) {
  const editorial = buildEditorial(story);
  return <article className={lead ? "story-card lead-story" : "story-card"}>
    <StockBadges story={story} />
    <div className="story-card-top"><span className={`topic-label topic-${story.topic.toLowerCase()}`}>{story.topic}</span>{number !== undefined && <span className="story-number">/{String(number).padStart(2, "0")}</span>}<SaveButton story={story} compact /></div>
    <Link href={`/stories/?id=${encodeURIComponent(story.id)}`} className="story-title"><h2>{story.title}</h2></Link>
    <p className="story-context">{editorial.hook}</p>
    <div className="story-card-bottom"><span className="source-meta">{story.publisher ?? story.domain}<small>{storyTime(story)}</small></span><Link href={`/stories/?id=${encodeURIComponent(story.id)}`} className="round-link" aria-label={`Read context for ${story.title}`}><ArrowUpRight size={20} /></Link></div>
  </article>;
}

function MarketPanel() {
  return <section className="market-panel"><div className="section-caption"><span>THE MARKET PULSE</span><span className="neutral-badge">Not connected</span></div><h2>Numbers need<br /><span className="italic">receipts, too.</span></h2><p>No authorized real-time price feed is connected. We won&apos;t invent a Nifty, Sensex or stock quote to fill this space.</p><div className="market-instruments">{["NIFTY 50", "SENSEX", "INDIA VIX"].map(name => <div key={name}><span>{name}</span><span className="unavailable-value">Unavailable</span></div>)}</div><Link href="/about/#market-data">Why no prices yet? <ArrowRight size={15} /></Link></section>;
}

export function ReaderDesk({ section = "brief" }: { section?: Section }) {
  const { feed, loading, error, saved, toggleSave } = useTea();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic | undefined>();
  const heading = headings[section];
  const fixedTopic: Topic | undefined = section === "economy" ? "Economy" : section === "companies" ? "Companies" : section === "markets" ? "Markets" : undefined;
  const stories = filterStories((feed?.stories ?? []).filter(story => section !== "saved" || saved.includes(story.id)), query, fixedTopic ?? topic);
  const unmatched = section === "saved" ? saved.filter(id => !(feed?.stories ?? []).some(story => story.id === id)) : [];
  return <main id="main-content" className="reader-main">
    <div className="page-intro"><div><p className="eyebrow"><span className="little-line" />{heading.eyebrow}</p><h1>{heading.title}<br /><span className="serif-accent">{heading.accent}</span></h1><p className="intro-description">{heading.description}</p></div><div className="intro-stamp" aria-hidden="true"><Coffee size={41} /><span>FRESH PERSPECTIVE<br />NO EXTRA JARGON</span></div></div>
    <SourceStatus />
    <div className="desk-grid"><div className="news-column">
      <div className="feed-controls"><div className="section-title"><span className="little-line" /><h2>{section === "saved" ? "Your saved reads" : section === "brief" ? "What's brewing" : `The ${section} conversation`}</h2><ArrowDown size={16} /></div><label className="search-field"><Search size={16} /><span className="sr-only">Search current headlines</span><input value={query} onChange={event => setQuery(event.target.value)} placeholder="Find your cup of tea..." type="search" /></label></div>
      {section === "brief" && <div className="topic-filters" aria-label="Filter current headlines">{[undefined, "Markets", "Companies", "Economy"].map(item => <button key={item ?? "all"} aria-pressed={topic === item} className={topic === item ? "chip selected" : "chip"} onClick={() => setTopic(item as Topic | undefined)}>{item ?? "All the tea"}</button>)}</div>}
      <div role="status" className="sr-only">{loading ? "Loading headlines" : `${stories.length} matching current headlines`}</div>
      {loading ? <div className="feed-placeholder"><Coffee size={32} /><h3>Good context starts at the source.</h3><p>Requesting actual headlines. No staged news is waiting behind this loading screen.</p></div> : stories.length > 0 ? <div className="story-grid">{stories.map((story, index) => <StoryCard key={story.id} story={story} lead={index === 0 && !query} number={index + 1} />)}</div> : <div className="feed-placeholder"><CircleAlert size={30} /><h3>{error ? "The source is taking a breather." : query ? "No current headlines match." : section === "saved" ? "A little space for your next good read." : "Nothing in this cup just yet."}</h3><p>{error ? "The request failed, so we're leaving the news desk empty. Real sources sometimes go quiet. Fictional stories aren't the fix." : query ? "Try a different word or category. Search covers only this current provider response, not the whole web." : section === "saved" ? "Use the bookmark on a source headline. Your library stores links, not a pretend live news archive." : "No matching source metadata was returned. We don't fabricate stories to fill a category."}</p><Link href="/learn/" className="inline-link">Learn a concept while you wait <ArrowRight size={15} /></Link></div>}
      {unmatched.length > 0 && <section className="unmatched-saves"><h3>Saved source links</h3><p>Not in the current response. Reopen the local archive or visit the original; old content is not labelled current.</p>{unmatched.map(id => <div key={id}><Link href={`/stories/?id=${encodeURIComponent(id)}`}>{new URL(id).hostname} · Reopen saved story</Link><a href={id} target="_blank" rel="noreferrer" aria-label={`Open original ${new URL(id).hostname}`}><ExternalLink size={14} /></a><button className="text-button" onClick={() => toggleSave(id)}>Remove saved link</button></div>)}</section>}
      <div className="source-footnote"><ShieldCheck size={16} /><p>Actual source headlines via <a href={feed?.sourceUrl ?? SOURCE_URL} target="_blank" rel="noreferrer">{feed?.source ?? "the configured news source"}</a>. Publisher RSS is for personal, noncommercial reading, not public redistribution. Context labels are rule-based, not verified article summaries.</p></div>
    </div><aside className="right-rail" aria-label="Market status and learning"><MarketPanel /><section className="learning-promo"><div className="section-caption"><span>ONE SMALL SIP OF KNOWLEDGE</span><Sparkles size={16} /></div><h2>Wait, what&apos;s<br /><span className="italic">a repo rate?</span></h2><p>A little understanding goes a long way. Start with the price of borrowing.</p><Link href="/learn/#interest-rates">Make it make sense <ArrowUpRight size={18} /></Link></section><div className="reader-promise"><ShieldCheck size={18} /><div><strong>Context, not a hot tip.</strong><p>No buy calls. No crystal balls.<br />Just a clearer starting point.</p></div></div></aside></div>
  </main>;
}
