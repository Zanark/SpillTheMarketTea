"use client";

import Link from "next/link";
import { ArrowLeft, ArrowRight, ArrowUpRight, Bookmark, Search, SlidersHorizontal, Undo2 } from "lucide-react";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type PointerEvent } from "react";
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
  const [transitioning, setTransitioning] = useState(false);
  const gesture = useRef<Gesture | null>(null);
  const locked = useRef(false);
  const moved = useRef(false);
  const direction = useRef(1);
  const focusHeading = useRef(true);
  const animation = useRef<Animation | null>(null);
  const navigation = useRef<HTMLDivElement>(null);
  const heading = useRef<HTMLHeadingElement>(null);
  const surface = useRef<HTMLElement>(null);
  const story = stories.find(item => item.id === order[position]);

  useLayoutEffect(() => {
    if (animation.current) {
      animation.current.onfinish = null;
      animation.current.cancel();
      animation.current = null;
    }
    if (!moved.current) return;
    if (focusHeading.current) heading.current?.focus({ preventScroll: true });
    navigation.current?.scrollIntoView({ block: "nearest", behavior: "instant" });
    const element = surface.current;
    if (!element || window.matchMedia("(prefers-reduced-motion: reduce)").matches || !element.animate) return;
    element.dataset.motion = "enter";
    const entering = element.animate([
      { transform: `translate3d(${-direction.current * Math.min(element.clientWidth * .4, 240)}px,0,0) rotate(${-direction.current}deg) scale(.985)`, opacity: 0 },
      { transform: "translate3d(0,0,0) rotate(0) scale(1)", opacity: 1 },
    ], { duration: 280, easing: "cubic-bezier(.16,1,.3,1)" });
    animation.current = entering;
    entering.onfinish = () => {
      delete element.dataset.motion;
      animation.current = null;
      locked.current = false;
      setTransitioning(false);
    };
  }, [position]);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    const finish = () => { if (media.matches) animation.current?.finish(); };
    media.addEventListener("change", finish);
    return () => {
      media.removeEventListener("change", finish);
      if (animation.current) {
        animation.current.onfinish = null;
        animation.current.cancel();
      }
    };
  }, []);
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
  const move = (target: number, toward: "left" | "right", message: string, focus = true) => {
    const element = surface.current;
    const start = element ? getComputedStyle(element).transform : "none";
    direction.current = toward === "right" ? 1 : -1;
    focusHeading.current = focus;
    if (element) {
      element.dataset.motion = "exit";
      cancel(element);
    }
    const commit = () => {
      moved.current = true;
      if (window.matchMedia("(prefers-reduced-motion: reduce)").matches || !element?.animate) {
        locked.current = false;
        setTransitioning(false);
      }
      setNotice(`${message} ${target < order.length ? `Story ${target + 1} of ${order.length}.` : `End of ${order.length} stories.`}`);
      setPosition(target);
    };
    if (!element?.animate || window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      commit();
      return;
    }
    setTransitioning(true);
    const leaving = element.animate([
      { transform: start, opacity: 1 },
      { transform: `translate3d(${direction.current * element.clientWidth}px,0,0) rotate(${direction.current * 2}deg) scale(.97)`, opacity: 0 },
    ], { duration: 190, easing: "cubic-bezier(.4,0,1,1)", fill: "forwards" });
    animation.current = leaving;
    leaving.onfinish = commit;
  };
  const act = (action: "save" | "next") => {
    if (!story || locked.current) return;
    locked.current = true;
    if (action === "save" && !saveForLater(story.id)) {
      if (surface.current) cancel(surface.current);
      setNotice("Could not save. Your reading position has not changed.");
      locked.current = false;
      return;
    }
    setPrevious(position);
    move(position + 1, action === "save" ? "left" : "right",
      action === "save" ? "Saved to this browser. Next story." : "Next story.");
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
    if (action) act(action);
    else cancel(event.currentTarget);
  };

  return <section className="reading-deck" aria-label="One-story reader" aria-roledescription="carousel" aria-busy={transitioning}>
    <div className="carousel-navigation" ref={navigation}>
      <button className="carousel-previous" disabled={position === 0} aria-disabled={transitioning || undefined} onClick={() => {
        if (position === 0 || locked.current) return;
        locked.current = true;
        setPrevious(null);
        move(position - 1, "left", "Previous story. Saved links are unchanged.", position === 1);
      }}><ArrowLeft size={17} /><span>Previous story</span></button>
      <p className="story-count"><strong>{Math.min(position + 1, order.length)} / {order.length}</strong> {order.length === 1 ? "story" : "stories"}</p>
    </div>
    <div className="sr-only">Left to save · right for next</div>
    <div className="swipe-stage">
      {story ? <article key={story.id} ref={surface} className="swipe-story" data-story-id={story.id}
        tabIndex={0} aria-label="Scrollable news story"
        onPointerDown={pointerDown} onPointerMove={pointerMove} onPointerUp={pointerUp}
        onPointerCancel={event => cancel(event.currentTarget)} onLostPointerCapture={event => cancel(event.currentTarget)}>
        <header className="story-opening"><StockBadges story={story} /><p className="topic-label">{story.topic}</p>
          <h2 ref={heading} tabIndex={-1}><Link href={`/stories/?id=${encodeURIComponent(story.id)}`}>{story.title}</Link></h2>
          <p className="reading-byline">{story.publisher ?? story.domain}<span>{storyTime(story)}</span></p>
        </header>
        <TeaNarrative story={story} />
        <details className="reading-extra"><summary>Explain Like I&apos;m Five</summary><SimpleExplanation story={story} /></details>
        <details className="reading-extra"><summary>Investor Mode</summary><InvestorContext story={story} feed={feed} /></details>
      </article> : <section ref={surface} className="deck-empty"><h2 ref={heading} tabIndex={-1}>That&apos;s this response.</h2><p>Use Previous story to revisit this response. No looping old headlines as new. Refresh when available, revisit a saved link, or explore another section.</p><Link href="/saved/">Open Saved <ArrowUpRight size={16} /></Link></section>}
    </div>
    <div className="reading-actions">
      <button onClick={() => act("save")} disabled={!story} aria-disabled={transitioning || undefined} aria-label={story ? `${saved.includes(story.id) ? "Keep saved and next" : "Save"} ${story.title}` : "Save story"}><ArrowLeft size={16} /><Bookmark size={18} /><span>{story && saved.includes(story.id) ? "Saved · next" : "Save & next"}</span></button>
      <button className="undo-action" disabled={previous === null} aria-disabled={transitioning || undefined} onClick={() => {
        if (previous === null || locked.current) return;
        locked.current = true;
        move(previous, "left", "Previous story. Saved links are unchanged.");
        setPrevious(null);
      }}><Undo2 size={17} /><span>Undo</span></button>
      <button onClick={() => act("next")} disabled={!story} aria-disabled={transitioning || undefined}><span>Next story</span><ArrowRight size={19} /></button>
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
    {loading ? <div className="deck-empty"><h2>Opening the reading desk.</h2><p>Loading completed stories and their source receipts.</p></div> : stories.length > 0 ? <StoryDeck key={`${feed!.receivedAt}:${selectedFeed}:${query}:${topic ?? ""}`} stories={stories} /> : <div className="deck-empty"><p className="story-count">0 stories shown</p><h2>{error ? "No news available right now." : "No matching prepared stories."}</h2><p>{error ? "The source request failed. We will not fill this space with fictional stories or old observations labelled live." : "Only stories with completed Tea appear here. Try another feed, search or topic; new stories are prepared before publication."}</p>{feed?.preparation?.lastError && <p role="alert">{feed.preparation.lastError.message}</p>}<Link href="/learn/">Read a concept in Learn <ArrowUpRight size={16} /></Link><Link href="/markets/">Market data status <ArrowUpRight size={16} /></Link></div>}
  </main>;
}
