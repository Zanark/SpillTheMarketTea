"use client";

import { useEffect, useId, useRef, useState } from "react";
import { type NewsFeed, type Story } from "../lib/news";
import { MarketImpactSummary } from "./editorial-session";
import { InvestorContext, SimpleExplanation, TeaNarrative } from "./story-content";

const modes = [
  { id: "tea", label: "Spill the Tea" },
  { id: "simple", label: "Explain Like I'm Five" },
  { id: "investor", label: "Investor Mode" },
] as const;

export function ExplanationModes({ story, feed }: { story: Story; feed: NewsFeed | null }) {
  const id = useId();
  const [mode, setMode] = useState(0);
  const [stuck, setStuck] = useState(false);
  const bar = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  useEffect(() => {
    const element = bar.current;
    const scroller = element?.closest(".swipe-story");
    if (!element || !scroller) return;
    const update = () => setStuck(scroller.scrollTop > 0 &&
      element.getBoundingClientRect().top <= scroller.getBoundingClientRect().top +
        parseFloat(getComputedStyle(scroller).paddingTop) + 1);
    scroller.addEventListener("scroll", update, { passive: true });
    return () => scroller.removeEventListener("scroll", update);
  }, []);
  return <div className="story-modes">
    <div ref={bar} className="reading-modes" data-stuck={stuck} role="tablist" aria-label="Explanation mode">
      {modes.map((item, index) => <button key={item.id} id={`${id}-${item.id}`} role="tab"
        ref={element => { tabs.current[index] = element; }} aria-selected={mode === index}
        aria-controls={`${id}-panel-${item.id}`} tabIndex={mode === index ? 0 : -1}
        onClick={() => setMode(index)} onKeyDown={event => {
          let next = index;
          if (event.key === "ArrowRight") next = (index + 1) % modes.length;
          else if (event.key === "ArrowLeft") next = (index - 1 + modes.length) % modes.length;
          else if (event.key === "Home") next = 0;
          else if (event.key === "End") next = modes.length - 1;
          else return;
          event.preventDefault();
          setMode(next);
          tabs.current[next]?.focus();
        }}>{item.label}</button>)}
    </div>
    {modes.map((item, index) => <section key={item.id} className="explanation-panel" id={`${id}-panel-${item.id}`}
      role="tabpanel" aria-labelledby={`${id}-${item.id}`} tabIndex={0} hidden={mode !== index}>
      {mode === index && (index === 0 ? <><TeaNarrative story={story} /><MarketImpactSummary story={story} /></>
        : index === 1 ? <SimpleExplanation story={story} /> : <InvestorContext story={story} feed={feed} />)}
    </section>)}
  </div>;
}
