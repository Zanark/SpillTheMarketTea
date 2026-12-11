import { ArrowUpRight } from "lucide-react";
import Link from "next/link";
import { buildEditorial, type EditorialBriefing } from "../lib/editorial";
import { concepts, formatTime, RULE_VERSION, SOURCE_URL, type NewsFeed, type Story } from "../lib/news";
import { rssSource } from "../lib/rss-sources";
import { SourceStatus } from "./reader-desk";
import { AiReceipt, TeaWriter } from "./editorial-session";

export function TeaNarrative({ story }: { story: Story }) {
  return <TeaWriter story={story} />;
}

export function RelatedConcept({ story }: { story: Story }) {
  const tea = buildEditorial(story);
  const concept = concepts.find(item => item.id === tea.conceptId)!;
  return <details className="related-concept">
    <summary>Related concept · {concept.name}</summary>
    <p className="reading-disclosure">A separate learning card, not an explanation of what happened in this article.</p>
    <p>{concept.simple}</p>
    <a href={concept.source} target="_blank" rel="noreferrer">Primary concept reference <ArrowUpRight size={14} /></a>
  </details>;
}

export function SimpleExplanation({ story }: { story: Story }) {
  const eli5 = story.publicTea?.eli5 ?? story.editorial?.editorial?.draft.eli5?.map(paragraph => paragraph.text);
  if (eli5) return <section className="story-explanation simple-explanation" aria-label="Explain Like I'm Five">
    <h3>Explain Like I&apos;m Five</h3>
    {eli5.map((paragraph, index) => <p key={index}>{paragraph}</p>)}
  </section>;
  const tea = buildEditorial(story);
  return <section className="story-explanation simple-explanation" aria-label="Explain Like I'm Five"><h3>Explain Like I&apos;m Five</h3>
    <p className="simple-play">{tea.simple.play}</p>
    <p>{tea.simple.meaning}</p>
  </section>;
}

export function InvestorContext({ story, feed }: { story: Story; feed?: NewsFeed | null }) {
  const tea = buildEditorial(story);
  const draft = story.editorial?.editorial?.draft;
  const concept = concepts.find(item => item.id === tea.conceptId)!;
  return <section className="story-explanation investor-context" aria-label="Investor Mode"><h3>Investor Mode</h3>
    <p className="reading-disclosure">Research context, not a signal to buy or sell.</p>
    <h4>What the source actually says</h4>
    <p className="reading-disclosure">{tea.kind === "limited" ? "Limited source material" : "Source-limited briefing"} · {story.publisher ? `${story.publisher} RSS` : "Headline metadata only"}. Not the full article or independently verified reporting.</p>
    {story.excerpt ? <figure className="publisher-excerpt"><figcaption>{story.publisher ?? "Publisher"} · original bounded excerpt</figcaption><blockquote cite={story.url}>{story.excerpt}</blockquote></figure> : <p>No excerpt was supplied. The headline alone does not establish a detailed account.</p>}
    <a className="original-report" href={story.url} target="_blank" rel="noreferrer">Read the original report <ArrowUpRight size={17} /></a>
    {story.publicTea && <><h4>Source-grounded investor notes</h4><dl>
      {["Reported event", "Reported cause", "Holder context", "Open question"].map((label, index) =>
        <div key={label}><dt>{label}</dt><dd>{story.publicTea?.investor[index]}</dd></div>)}
    </dl></>}
    {draft?.tea && <><h4>Source-grounded investor notes</h4><dl>
      {Object.entries({ "Reported event": draft.happened, "Reported cause": draft.why, "Holder context": draft.shareholder, "Open question": draft.watchNext })
        .map(([label, beat]) => <div key={label}><dt>{label}</dt><dd>{beat.text}</dd></div>)}
    </dl></>}
    <AiReceipt story={story} />
    <h4>Possible significance</h4>
    <p className="reading-disclosure">General context, not a measured effect of this news item.</p>
    <p>{tea.context}</p>
    <h4>Questions for a deeper read</h4>
    <dl><dt>Check the evidence</dt><dd>{tea.researchQuestion}</dd><dt>Before drawing conclusions</dt><dd>{concept.investor}</dd><dt>Still missing</dt><dd>{tea.missing ?? "The full article, primary documents and independent corroboration are not part of this RSS briefing."}</dd></dl>
    <h4>Original documents &amp; background</h4>
    <p><a href={concept.source} target="_blank" rel="noreferrer">{concept.name} · primary reference <ArrowUpRight size={14} /></a></p>
    <p className="reading-disclosure">A starting reference, not a claim that we retrieved the filing or statement for this particular story.</p>
    <RelatedConcept story={story} />
    <details className="reading-receipts"><summary>Show me the receipts</summary>
      <SourceStatus />
      <dl><dt>Source</dt><dd>{story.publisher ? <a href={story.feedUrl} target="_blank" rel="noreferrer">{story.publisher} publisher RSS feed</a> : "Original headline metadata via GDELT"}</dd>
        <dt>Story timestamps</dt><dd>Published: {story.publishedAt ? formatTime(story.publishedAt) : "not supplied"}. First observed: {formatTime(story.firstSeenAt)}. Publication time is publisher-supplied; an observation is not a publication time.</dd>
        {story.browserRss && <><dt>Browser input provenance</dt><dd>{story.browserRss.input === "xml-import" ? "User-supplied XML selected for an exact reviewed feed; matching URLs do not authenticate the file's publisher origin." :
          story.browserRss.input === "rss2json" ? "RSS converted and cached by rss2json, requested by this browser for the exact reviewed feed. The free service returns at most 10 entries; its copy may be hours old. Not a direct publisher fetch or authenticated original XML." :
            "Direct CORS browser fetch from the exact reviewed feed."} {story.browserRss.stored ? "Restored personal tab copy, not a new successful fetch." : "Observed during this page visit."} Publisher RSS is fetched by the browser; no local API is required.</dd></>}
        <dt>Current response</dt><dd>{feed ? `Received ${formatTime(feed.receivedAt)}; ${feed.skipped} invalid/old and ${feed.marketExcluded ?? 0} out-of-scope records excluded.` : "Receipt unavailable."} This response timestamp does not refresh an archived story. Indian-market rules are conservative, not complete coverage. Not a guaranteed real-time wire.</dd>
        {feed?.preparation && <><dt>Preparation before publication</dt><dd>{feed.preparation.pending} source record(s) pending; {feed.preparation.failed} withheld after a preparation failure. Only completed, contract-validated Tea is published.{feed.preparation.lastError && ` Preparation notice: ${feed.preparation.lastError.code}: ${feed.preparation.lastError.message}`}</dd></>}
        <dt>RSS use</dt><dd>Personal, noncommercial newsreader use; not public redistribution permission. <a href={rssSource(story.feedUrl)?.terms ?? feed?.sourceUrl ?? SOURCE_URL} target="_blank" rel="noreferrer">Provider terms</a></dd>
        <dt>Related concept</dt><dd>{concept.name}; {story.matchedTerms.length ? `headline terms: ${story.matchedTerms.join(", ")}` : "neutral reading context"}</dd>
        <dt>Headline rule version</dt><dd>{RULE_VERSION}</dd><EditorialReceipt tea={tea} />
        <dt>Not established</dt><dd>Full article content, independent verification, valuation and reported causes. No missing company financials, reactions or price movements have been invented.</dd>
      </dl><Link href="/about/">Sources &amp; limitations</Link>
    </details>
  </section>;
}

export function EditorialReceipt({ tea }: { tea: EditorialBriefing }) {
  return <><dt>Editorial basis</dt><dd>{tea.kind === "rss-briefing" ? "Publisher RSS evidence passed the bounded event rules." : "Insufficient event evidence; no confirmed event inferred."} Classification: {tea.classification.label}; {tea.classification.matchedTerms.join(", ") || "no event match"}. These deterministic rules support context and ELI5, not a substitute AI story. ELI5 uses illustrative analogies, not additional news observations.</dd>
    <dt>Editorial versions</dt><dd>{tea.provenance.templateVersion} / {tea.provenance.ruleVersion}</dd>
    <dt>Reproduction receipt</dt><dd className="editorial-fingerprint">Input {tea.provenance.inputFingerprint}; patterns {tea.provenance.patternIds.join(", ")}. Fingerprint is a deterministic identifier, not a cryptographic verification.</dd>
    {tea.facts.map(fact => <div className="editorial-evidence" key={fact.id}><dt>Supporting source field</dt><dd>{fact.field}[{fact.start}:{fact.end}], <a href={fact.sourceUrl} target="_blank" rel="noreferrer">original source</a>. Exact bounded excerpt retained, including qualifications.</dd></div>)}</>;
}
