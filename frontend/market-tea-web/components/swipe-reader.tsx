"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Search, SlidersHorizontal, Undo2 } from "lucide-react";
import { useCallback, useEffect, useRef, useState, type PointerEvent } from "react";
import { filterStories, storyTime, type Story, type Topic } from "../lib/news";
import { swipeAction, swipeIntent, type SwipeIntent } from "../lib/swipe";
import { RSS_SOURCES } from "../lib/rss-sources";
import { SourceStatus } from "./reader-desk";
import { useTea } from "./tea-provider";
import { InvestorContext, SimpleExplanation, TeaNarrative } from "./story-content";
import { StockBadges } from "./editorial-session";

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
      || (event.target instanceof Element && event.target.closest("a,button,input,summary,details,.stock-impacts,[contenteditable]"))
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
      {story ? <article key={story.id} ref={surface} className="swipe-story" data-story-id={story.id}
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
        onPointerCancel={event => cancel(event.currentTarget)} onLostPointerCapture={event => cancel(event.currentTarget)}>
        <header className="story-opening"><StockBadges story={story} /><p className="topic-label">{story.topic}</p>
          <h2 ref={heading} tabIndex={-1}><Link href={`/stories/?id=${encodeURIComponent(story.id)}`}>{story.title}</Link></h2>
          <p className="reading-byline">{story.publisher ?? story.domain}<span>{storyTime(story)}</span></p>
        </header>
        <TeaNarrative story={story} />
        <details className="reading-extra"><summary>Explain Like I&apos;m Five</summary><SimpleExplanation story={story} /></details>
        <details className="reading-extra"><summary>Investor Mode</summary><InvestorContext story={story} feed={feed} /></details>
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
    {loading ? <div className="deck-empty"><h2>Opening the reading desk.</h2><p>Loading completed stories and their source receipts.</p></div> : stories.length > 0 ? <StoryDeck key={`${feed!.receivedAt}:${selectedFeed}:${query}:${topic ?? ""}`} stories={stories} /> : <div className="deck-empty"><h2>{error ? "No news available right now." : "No matching prepared stories."}</h2><p>{error ? "The source request failed. We will not fill this space with fictional stories or old observations labelled live." : "Only stories with completed Tea appear here. Try another feed, search or topic; new stories are prepared before publication."}</p>{feed?.preparation?.lastError && <p role="alert">{feed.preparation.lastError.message}</p>}<Link href="/learn/">Read a concept in Learn <ArrowUpRight size={16} /></Link><Link href="/markets/">Market data status <ArrowUpRight size={16} /></Link></div>}
  </main>;
}
