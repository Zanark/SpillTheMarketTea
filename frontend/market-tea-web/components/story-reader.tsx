"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { apiOrigin, fetchArchivedStory, formatTime, storyTime, type Story } from "../lib/news";
import { useTea } from "./tea-provider";
import { SaveButton, SourceStatus } from "./reader-desk";
import { InvestorContext, SimpleExplanation, TeaNarrative } from "./story-content";
import { EditorialSession, StockBadges } from "./editorial-session";

const modes = [
  { id: "tea", label: "Spill the Tea" },
  { id: "simple", label: "Explain Like I'm Five" },
  { id: "investor", label: "Investor Mode" },
] as const;

export function StoryReader() {
  const params = useSearchParams();
  const { feed, loading } = useTea();
  const id = params.get("id");
  const currentStory = feed?.stories.find(item => item.id === id);
  const [stored, setStored] = useState<{ id: string; story?: Story; error?: string } | null>(null);
  useEffect(() => {
    if (!id || currentStory || !apiOrigin()) return;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 20_000);
    let active = true;
    fetchArchivedStory(id, controller.signal).then(story => {
      if (active) setStored({ id, story });
    }).catch((error: unknown) => {
      if (active) setStored({ id, error: error instanceof Error ? error.message : "The local archive request failed." });
    }).finally(() => clearTimeout(timer));
    return () => { active = false; clearTimeout(timer); controller.abort(); };
  }, [id, currentStory]);
  const story = currentStory ?? (stored?.id === id ? stored.story : undefined);
  const archiveError = stored?.id === id ? stored.error : undefined;
  const archiveLoading = Boolean(id && apiOrigin() && !currentStory && stored?.id !== id);
  const [mode, setMode] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  if (!story) return <main id="main-content" className="reader-main"><Link href="/" className="back-link"><ArrowLeft size={16} /> Back to The Brief</Link><SourceStatus /><div className="feed-placeholder"><BookOpen size={32} /><h1>{loading || archiveLoading ? "Checking the current response and local archive..." : "This story isn't available in the local reader."}</h1>{archiveError && <p role="alert">{archiveError}</p>}<p>We do not reconstruct an old story from a URL or invent a summary. Return to The Brief for current results, or use your saved original source link.</p></div></main>;
  const selected = modes[mode];
  return <main id="main-content" className="reader-main article-main">
    <Link href="/" className="back-link"><ArrowLeft size={16} /> Back to The Brief</Link>
    <SourceStatus compact />
    <EditorialSession key={story.id} story={story}><article><header className="article-header"><StockBadges story={story} /><span className={`topic-label topic-${story.topic.toLowerCase()}`}>{story.topic}</span><h1>{story.title}</h1><div className="article-meta"><span>{story.publisher ?? story.domain}<small>{storyTime(story)}</small></span><SaveButton story={story} /></div></header>
      {story.archived && <p className="evidence-notice">Local archive copy, not current news. Source last observed {formatTime(story.firstSeenAt)}. Reopening does not refresh its source receipt.</p>}
      <div className="reading-modes" role="tablist" aria-label="Explanation mode">
        {modes.map((item, index) => <button key={item.id} id={`mode-${item.id}`} role="tab" ref={element => { tabs.current[index] = element; }} aria-selected={mode === index} aria-controls={`panel-${item.id}`} tabIndex={mode === index ? 0 : -1} onClick={() => setMode(index)} onKeyDown={event => {
          let next = index;
          if (event.key === "ArrowRight") next = (index + 1) % modes.length;
          else if (event.key === "ArrowLeft") next = (index - 1 + modes.length) % modes.length;
          else if (event.key === "Home") next = 0;
          else if (event.key === "End") next = modes.length - 1;
          else return;
          event.preventDefault(); setMode(next); tabs.current[next]?.focus();
        }}>{item.label}</button>)}
      </div>
      <section className="explanation-panel" key={selected.id} id={`panel-${selected.id}`} role="tabpanel" aria-labelledby={`mode-${selected.id}`} tabIndex={0}>
        {mode === 0 ? <TeaNarrative story={story} /> : mode === 1 ? <SimpleExplanation story={story} /> : <InvestorContext story={story} feed={feed} />}
      </section>
    </article></EditorialSession>
  </main>;
}
