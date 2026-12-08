"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useRef, useState } from "react";
import { ArrowLeft, ArrowUpRight, BookOpen, Info, ShieldCheck } from "lucide-react";
import { concepts, formatTime, RULE_VERSION } from "../lib/news";
import { useTea } from "./tea-provider";
import { SaveButton, SourceStatus } from "./reader-desk";

const modes = [
  { id: "tea", label: "Spill the Tea" },
  { id: "simple", label: "Explain Like I'm Five" },
  { id: "investor", label: "Investor Mode" },
] as const;

export function StoryReader() {
  const params = useSearchParams();
  const { feed, loading } = useTea();
  const story = feed?.stories.find(item => item.id === params.get("id"));
  const [mode, setMode] = useState(0);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  if (!story) return <main id="main-content" className="reader-main"><Link href="/" className="back-link"><ArrowLeft size={16} /> Back to The Brief</Link><SourceStatus /><div className="feed-placeholder"><BookOpen size={32} /><h1>{loading ? "Checking the current source response..." : "This story isn't in the current feed."}</h1><p>We do not reconstruct an old story from a URL or invent a summary. Return to The Brief for current results, or use your saved original source link.</p></div></main>;
  const concept = concepts.find(item => item.id === story.conceptId)!;
  const selected = modes[mode];
  return <main id="main-content" className="reader-main article-main">
    <Link href="/" className="back-link"><ArrowLeft size={16} /> Back to The Brief</Link>
    <SourceStatus />
    <article><header className="article-header"><span className={`topic-label topic-${story.topic.toLowerCase()}`}>{story.topic}</span><h1>{story.title}</h1><div className="article-meta"><span>{story.domain} <span className="muted">via GDELT</span><small>First indexed {formatTime(story.firstSeenAt)} · publication time not supplied</small></span><SaveButton story={story} /></div></header>
      <div className="evidence-notice"><Info size={20} /><p><strong>A headline is our starting point, not the full story.</strong> We have the source headline and index metadata, not the article body. The modes below explain a related concept; they are not generated summaries or verified claims about this report.</p></div>
      <a className="primary-link" href={story.url} target="_blank" rel="noreferrer">Read the original report <ArrowUpRight size={18} /></a>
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
      <section className="explanation-panel" key={selected.id} id={`panel-${selected.id}`} role="tabpanel" aria-labelledby={`mode-${selected.id}`} tabIndex={0}><span className="small-caps">CONCEPT CONTEXT · {concept.name}</span><h2>{mode === 0 ? concept.label : mode === 1 ? "The simple version." : "Questions before conclusions."}</h2><p>{concept[selected.id]}</p><div className="care-box"><h3>Why should I care?</h3><p>{mode === 2 ? "If you invest, this is a question to research, not a signal to buy or sell." : "A clearer concept can help you ask better questions about the news."} {concept.question}</p></div></section>
      <section className="article-provenance"><ShieldCheck size={23} /><div><h2>Show me the receipts.</h2><dl><div><dt>Headline</dt><dd>Original source metadata, via GDELT</dd></div><div><dt>Classification</dt><dd>{story.matchedTerms.length ? `Headline terms: ${story.matchedTerms.join(", ")}` : "No dictionary match; neutral reading context"}</dd></div><div><dt>Rule version</dt><dd>{RULE_VERSION}</dd></div><div><dt>What we don&apos;t know</dt><dd>The full article, its exact publication time, and whether the reported interpretation is correct.</dd></div></dl><a href={concept.source} target="_blank" rel="noreferrer">Explore the primary reference <ArrowUpRight size={14} /></a></div></section>
    </article>
  </main>;
}
