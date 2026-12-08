import { ArrowUpRight, BookOpen } from "lucide-react";
import { concepts } from "../../lib/news";

export default function LearnPage() {
  return <main id="main-content" className="reader-main"><div className="page-intro"><div><p className="eyebrow"><span className="little-line" />THE NO-STUPID-QUESTIONS CLUB</p><h1>A little less jargon.<br /><span className="serif-accent">A lot more clarity.</span></h1><p className="intro-description">Original educational notes, not current market observations. Start small. Follow the source. Keep asking why.</p></div><BookOpen className="intro-book" size={64} /></div><div className="concept-grid">{concepts.map((concept, index) => <article id={concept.id} key={concept.id} className="concept-card"><span className="concept-number">SIP {String(index + 1).padStart(2, "0")}</span><h2>{concept.name}</h2><p className="concept-simple">{concept.simple}</p><details><summary>Give me a little more context</summary><p>{concept.tea}</p><p>{concept.investor}</p></details><div className="concept-question">{concept.question}</div><a href={concept.source} target="_blank" rel="noreferrer">Primary reference <ArrowUpRight size={15} /></a></article>)}</div></main>;
}
