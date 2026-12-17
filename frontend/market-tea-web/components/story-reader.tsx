"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useEffect, useState } from "react";
import { ArrowLeft, BookOpen } from "lucide-react";
import { apiOrigin, fetchArchivedStory, formatTime, storyTime, type Story } from "../lib/news";
import { isExpiredStory } from "../lib/reading-library";
import { useTea } from "./tea-provider";
import { SaveButton, SourceStatus } from "./reader-desk";
import { StockBadges } from "./editorial-session";
import { ExplanationModes } from "./explanation-modes";
import { StoryBackdrop } from "./story-image";
import { ShareStory } from "./share-story";

export function StoryReader() {
  const params = useSearchParams();
  const { feed, loading, now } = useTea();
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
  const archivedStory = stored?.id === id ? stored.story : undefined;
  const story = currentStory ?? (archivedStory && !isExpiredStory(archivedStory, now) ? archivedStory : undefined);
  const archiveError = stored?.id === id ? stored.error : undefined;
  const archiveLoading = Boolean(id && apiOrigin() && !currentStory && stored?.id !== id);
  if (!story) return <main id="main-content" className="reader-main"><Link href="/" className="back-link"><ArrowLeft size={16} /> Back to The Brief</Link><SourceStatus /><div className="feed-placeholder"><BookOpen size={32} /><h1>{loading || archiveLoading ? "Checking the current response and local archive..." : "This story isn't available in the local reader."}</h1>{archiveError && <p role="alert">{archiveError}</p>}<p>We do not reconstruct an old story from a URL or invent a summary. Return to The Brief for current results, or use your saved original source link.</p></div></main>;
  return <main id="main-content" className="reader-main article-main">
    <Link href="/" className="back-link"><ArrowLeft size={16} /> Back to The Brief</Link>
    <SourceStatus compact />
    <StoryBackdrop story={story}>{imageCredit => <article key={story.id}>
      <header className="article-header">
        <StockBadges story={story} />
        <span className={`topic-label topic-${story.topic.toLowerCase()}`}>{story.topic}</span>
        <h1>{story.title}</h1>
        <div className="article-meta">
          <span>{story.publisher ?? story.domain}<small>{storyTime(story)}</small></span>
          <div className="article-actions"><SaveButton story={story} /><ShareStory story={story} /></div>
        </div>
      </header>
      {imageCredit}
      {story.archived && <p className="evidence-notice">Local archive copy, not current news. Source last observed {formatTime(story.firstSeenAt)}. Reopening does not refresh its source receipt.</p>}
      {story.retained && !story.archived && <p className="evidence-notice">Earlier personal copy, not current news. Source last observed {formatTime(story.firstSeenAt)}.</p>}
      <ExplanationModes key={story.id} story={story} feed={feed} />
    </article>}</StoryBackdrop>
  </main>;
}
