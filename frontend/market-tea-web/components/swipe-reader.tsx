"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Search, SlidersHorizontal, Undo2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { concepts, filterStories, formatTime, RULE_VERSION, SOURCE_URL, storyTime, type Story, type Topic } from "../lib/news";
import { swipeAction, swipeIntent, type SwipeIntent } from "../lib/swipe";
import { RSS_SOURCES, rssSource } from "../lib/rss-sources";
import { SourceStatus } from "./reader-desk";
import { useTea } from "./tea-provider";

type Gesture = { id: number; x: number; y: number; intent: SwipeIntent };

function StoryDeck({ stories }: { stories: Story[] }) {
  const { saved, saveForLater, feed } = useTea();
  const [order] = useState(() => stories.map(story => story.id));
  const [position, setPosition] = useState(0);
  const [previous, setPrevious] = useState<number | null>(null);
  const [notice, setNotice] = useState("");
  const gesture = useRef<Gesture | null>(null);
  const locked = useRef(false);
  const moved = useRef(false);
  const heading = useRef<HTMLHeadingElement>(null);
  const surface = useRef<HTMLElement>(null);
  const story = stories.find(item => item.id === order[position]);
  const concept = concepts.find(item => item.id === story?.conceptId);

  useEffect(() => {
    locked.current = false;
    if (moved.current) {
      heading.current?.focus({ preventScroll: true });
      heading.current?.scrollIntoView({ block: "start" });
    }
  }, [position]);

  const cancel = useCallback((element: HTMLElement) => {
    const current = gesture.current;
    gesture.current = null;
    element.style.removeProperty("--swipe-x");
    element.removeAttribute("data-direction");
    if (current && element.hasPointerCapture(current.id)) element.releasePointerCapture(current.id);
  }, []);
  useEffect(() => {
    const stop = () => { if (surface.current) cancel(surface.current); };
    window.addEventListener("blur", stop);
    return () => window.removeEventListener("blur", stop);
  }, [cancel]);
  const act = (action: "save" | "next") => {
    if (!story || locked.current) return;
    if (surface.current) cancel(surface.current);
    locked.current = true;
    if (action === "save" && !saveForLater(story.id)) {
      setNotice("Could not save. Your reading position has not changed.");
      locked.current = false;
      return;
    }
    setNotice(action === "save" ? "Saved to this browser. Next story." : "Next story.");
    setPrevious(position);
    moved.current = true;
    setPosition(position + 1);
  };
  const pointerDown = (event: PointerEvent<HTMLElement>) => {
    if (!event.isPrimary) { cancel(event.currentTarget); return; }
    if (locked.current || event.button !== 0 || window.getSelection()?.toString()
      || (event.target instanceof Element && event.target.closest("a,button,input,summary,details,[contenteditable]"))
      || event.clientX < 24 || event.clientX > window.innerWidth - 24) return;
    gesture.current = { id: event.pointerId, x: event.clientX, y: event.clientY, intent: "pending" };
  };
  const pointerMove = (event: PointerEvent<HTMLElement>) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId || current.intent === "vertical") return;
    const x = event.clientX - current.x;
    const y = event.clientY - current.y;
    if (current.intent === "pending") current.intent = swipeIntent(x, y);
    if (current.intent !== "horizontal") return;
    if (window.getSelection()?.toString()) { cancel(event.currentTarget); return; }
    event.currentTarget.setPointerCapture(event.pointerId);
    event.currentTarget.style.setProperty("--swipe-x", `${Math.max(-180, Math.min(180, x))}px`);
    event.currentTarget.dataset.direction = x < 0 ? "save" : "next";
  };
  const pointerUp = (event: PointerEvent<HTMLElement>) => {
    const current = gesture.current;
    if (!current || current.id !== event.pointerId) return;
    const action = current.intent === "horizontal"
      ? swipeAction(event.clientX - current.x, event.clientY - current.y, event.currentTarget.clientWidth) : null;
    cancel(event.currentTarget);
    if (action) act(action);
  };

  return <section className="reading-deck" aria-label="One-story reader">
    <div className="sr-only"><span>{story ? `${position + 1} / ${order.length} in this response` : "End of this response"}</span><span>Left to save · right for next</span></div>
    <div className="swipe-stage">
      {story && concept ? <article ref={surface} key={story.id} className="swipe-story" data-story-id={story.id}
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
        onPointerCancel={event => cancel(event.currentTarget)} onLostPointerCapture={event => cancel(event.currentTarget)}>
        <header className="story-opening"><p className="topic-label">{story.topic}</p>
          <h2 ref={heading} tabIndex={-1}><Link href={`/stories/?id=${encodeURIComponent(story.id)}`}>{story.title}</Link></h2>
          <p className="reading-byline">{story.publisher ?? story.domain}<span>{storyTime(story)}</span></p>
        </header>
        <section className="story-explanation"><h3>Spill the Tea</h3>{story.excerpt && <><p>{story.excerpt}</p><p className="reading-disclosure">Publisher-provided RSS excerpt from {story.publisher}; not an AI-generated summary. Read the original for the complete report.</p></>}<p className="concept-deck">{concept.label}.</p><p>{concept.tea}</p></section>
        <p className="reading-disclosure"><strong>A headline is our starting point, not the full story.</strong> These are prewritten explanations of a related concept, not verified summaries of this article.</p>
        <a className="original-report" href={story.url} target="_blank" rel="noreferrer">Read the original report <ArrowUpRight size={17} /></a>
        <section className="story-explanation"><h3>Explain Like I&apos;m Five</h3><p>{concept.simple}</p></section>
        <section className="story-explanation"><h3>Investor Mode</h3><p>{concept.investor}</p><p className="reading-disclosure">Questions to research, not a signal to buy or sell. {concept.question}</p></section>
        <details className="reading-receipts"><summary>Show me the receipts</summary><dl><dt>Source</dt><dd>{story.publisher ? <a href={story.feedUrl} target="_blank" rel="noreferrer">{story.publisher} publisher RSS feed</a> : "Original headline metadata via GDELT"}</dd><dt>Response</dt><dd>{feed ? `Received ${formatTime(feed.receivedAt)}; ${feed.skipped} invalid/old and ${feed.marketExcluded ?? 0} out-of-scope feed records excluded.` : "Receipt unavailable."} Indian-market keyword rules are conservative, not complete coverage. Not a guaranteed real-time wire.</dd><dt>RSS use</dt><dd>Personal, noncommercial newsreader use; not public redistribution permission. <a href={rssSource(story.feedUrl)?.terms ?? feed?.sourceUrl ?? SOURCE_URL} target="_blank" rel="noreferrer">Provider terms</a></dd><dt>Related concept</dt><dd>{concept.name}; {story.matchedTerms.length ? `headline terms: ${story.matchedTerms.join(", ")}` : "neutral reading context"}</dd><dt>Rule version</dt><dd>{RULE_VERSION}</dd><dt>Not established</dt><dd>Full article content, independent verification and reported causes. {story.publishedAt ? "Publication time is publisher-supplied." : "Exact publication time is not supplied."}</dd></dl><a href={concept.source} target="_blank" rel="noreferrer">Primary concept reference <ArrowUpRight size={14} /></a><Link href="/about/">Sources &amp; limitations</Link></details>
      </article> : <div className="deck-empty"><h2 ref={heading} tabIndex={-1}>That&apos;s this response.</h2><p>No looping old headlines as new. Refresh when available, revisit a saved link, or explore another section.</p><Link href="/saved/">Open Saved <ArrowUpRight size={16} /></Link></div>}
    </div>
    <div className="reading-actions">
      <button onClick={() => act("save")} disabled={!story} aria-label={story ? `${saved.includes(story.id) ? "Keep saved and next" : "Save"} ${story.title}` : "Save story"}><ArrowLeft size={16} /><Bookmark size={18} /><span>{story && saved.includes(story.id) ? "Saved · next" : "Save & next"}</span></button>
      <button className="undo-action" disabled={previous === null} onClick={() => {
        if (previous === null || locked.current) return;
        if (surface.current) cancel(surface.current);
        locked.current = true; moved.current = true; setPosition(previous); setPrevious(null);
        setNotice("Previous story. Saved links are unchanged.");
      }}><Undo2 size={17} /><span>Undo</span></button>
      <button onClick={() => act("next")} disabled={!story}><span>Next story</span><ArrowRight size={19} /></button>
    </div>
    <p className="sr-only" role="status">{notice}</p>
  </section>;
}

export function SwipeReader() {
  const { feed, loading, error, selectedFeed, setSelectedFeed } = useTea();
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState<Topic | undefined>();
  const stories = filterStories(feed?.stories ?? [], query, topic);
  return <main id="main-content" className="reader-main swipe-main">
    <h1 className="sr-only">The Brief</h1>
    <div className="brief-tools"><SourceStatus compact /><details className="reader-options"><summary aria-label="Search and filter news"><SlidersHorizontal size={18} /></summary><div className="reader-search"><label className="feed-picker">RSS feed<select value={selectedFeed} onChange={event => setSelectedFeed(event.target.value)}><option value="all">All feeds</option>{RSS_SOURCES.map(source => <option key={source.url} value={source.url}>{source.name}{feed?.feeds?.find(receipt => receipt.url === source.url)?.status === "unavailable" ? " · unavailable" : ""}</option>)}</select></label><label className="search-field"><Search size={17} /><span className="sr-only">Search current headlines</span><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search this response" /></label><div className="topic-filters" aria-label="Filter current headlines">{([undefined, "Markets", "Companies", "Economy"] as const).map(item => <button key={item ?? "all"} className={topic === item ? "chip selected" : "chip"} aria-pressed={topic === item} onClick={() => setTopic(item)}>{item ?? "All"}</button>)}</div></div></details></div>
    <h2 className="sr-only">What&apos;s brewing</h2>
    {loading ? <div className="deck-empty"><h2>Checking the source.</h2><p>Requesting actual headlines. Nothing is preloaded or invented.</p></div> : stories.length > 0 ? <StoryDeck key={`${feed!.receivedAt}:${selectedFeed}:${query}:${topic ?? ""}`} stories={stories} /> : <div className="deck-empty"><h2>{error ? "No news available right now." : "No matching current headlines."}</h2><p>{error ? "The source request failed. We will not fill this space with fictional stories or old observations labelled live." : "Try another feed, search or topic. This view only covers the current source response."}</p><Link href="/learn/">Read a concept in Learn <ArrowUpRight size={16} /></Link><Link href="/markets/">Market data status <ArrowUpRight size={16} /></Link></div>}
  </main>;
}
