# 7. Three reading depths, one source boundary

## Current browser-only contract - December 10

The owner rejected the static reader's repeated headline, deterministic hook
and implementation disclaimer as substitutes for news. `TeaWriter` now puts
the supplied publisher RSS excerpt directly into Tea, attributed as original
feed text. It neither rewrites that excerpt nor adds an imagined opening.
This explicitly supersedes browser-only hook/framing decisions below; prepared
local Tea, ELI5 and Investor Mode retain their separate contracts.

The existing parser still strips unsafe markup and bounds excerpts to 75
words/1,200 characters. "Original feed" therefore means the offered bounded
text, not a scraped or complete article. A headline without an excerpt keeps
its real original-report link, without a repeated headline or invented body.
Transport, upstream-cache and personal-copy disclosures remain available in
the collapsed **Source & freshness** control; source errors remain explicit
in the existing feed controls. Disclosure is not the story's opening paragraph.

```mermaid
flowchart TD
    A[Reviewed publisher feed] --> B[Existing source/date/plain-text guards]
    B --> C[Original bounded RSS excerpt in Tea]
    B --> D[Optional same-story publisher image]
    D --> E[Shared photo background and frosted card]
    C --> F[Original-report link]
    C --> G[Collapsed source and freshness receipt]
```

**Worked check:** direct RSS and converted Atom both retain the same admitted
source text; the rendered paragraph must equal that value exactly. Switching
to a headline-only record changes the answer: no paragraph can be invented,
but the actual source remains reachable. Publisher HTML must not become live
markup. The API-free browser suite checks all three paths plus shared glass,
image/source identity, retained modes, saves and reload provenance.

**Prediction:** should restoring a personal tab copy refresh the story's
observation time? No. A presentation change cannot manufacture a new source
request; the existing receipt and collapsed disclosure preserve the original.

**Delivery evidence:** source `f947a4d`, successful run `48563483641` and Pages
deployment `8443201967`; chapter 4 records exact identities and limits. Actual
anonymous desktop/phone-emulated browsers compare the visible excerpt against
their own admitted feed input, retain source/image identity and restore the
same text after save/detail/reload. Both actual renders were inspected.

**Dated supersession, December8:** this chapter preserves the deterministic
engine and the first depth-separation milestone. The owner later rejected
hook-plus-excerpt Tea as a summary rather than storytelling and permitted an
AI writer. Chapter8 is the current Tea contract; the classifier, ELI5 and
Investor evidence described here remain. No connected model or accepted
narrative quality is implied by that architectural change.

## 7.1 The defect and the owner's correction

Both readers originally put `concept.tea` into Spill the Tea. A Fed headline
could select generic index education because Sensex, Nifty and stocks won a
keyword score. The supplied editorial revision explicitly rejected that.

The first replacement separated events and evidence, but still put publisher
quote blocks, RSS disclaimers, research questions and general effects into the
default Tea. The owner corrected the product hierarchy again: Tea should be a
short story or gossip; ELI5 should explain through toys, friends and games;
Investor Mode should be the detailed destination for original reports,
effects, evidence and all RSS information. Merely renaming headings would not
implement that distinction.

The backend supplies headlines, bounded excerpts and timestamps, not article
bodies or an independent verification service. No screenshot binary accompanied
the supplied prompt; the comparison uses its quoted example and actual renders.

## 7.2 The three contracts

| Mode | Content | Deliberately absent |
|---|---|---|
| Spill the Tea | Short conversational opening and actual-source news body | RSS diagnostics, source quote chrome, research checklist and generic effects |
| ELI5 | An explicit imaginary toy/friend/game situation, then a plain mapping to the idea | Financial research jargon, source receipts and claims that the analogy happened |
| Investor Mode | Original report, exact excerpt, possible significance, research questions, missing evidence, references and reproducibility receipts | Invented financials, verified-article claims and buy/sell instructions |

On home, Tea is the normal read. ELI5 and Investor Mode are native collapsed
disclosures lower down the same card. Detail retains keyboard-operable tabs.
Original-report links and story receipts now live inside Investor Mode rather
than appearing in every mode. This supersedes the earlier permanent-link
placement, following the owner's explicit correction; access is retained.
Publisher byline/publication time remain ordinary story metadata.

```mermaid
flowchart TD
    A[Reviewed publisher metadata and bounded excerpt] --> B[Versioned event classification]
    B --> C[Tea: conversational opening and short source text]
    B --> D[ELI5: explicit illustrative play and plain meaning]
    B --> E[Investor: source evidence and bounded-event assessment]
    E --> F[Possible significance and research questions]
    E --> G[Original report and primary-reference starting points]
    E --> H[RSS receipt, rights, timestamps and reproduction record]
```

## 7.3 Facts are not generated

Tea's factual body retains the complete bounded excerpt from a reviewed
publisher/feed/URL-host combination. The adapter limits this to75words and
1200characters. It is not a novel paraphrase or a full-article narrative.
The source-specific development comes from the publisher; the opening is
original event-specific framing. Investor Mode explicitly explains that basis
and repeats the field as an attributed quotation.

No string rewrite strips out a denial, condition, date, unit or attribution.
A thin preview may still be read as supplied, but is not converted into a
confirmed event. Without approved text, Tea says only the headline is available;
it does not invent the rest. No scraper, paywall bypass or generative AI was
added. Richer independently authored story narratives remain a further content
capability, not something inferred from passing these implementation checks.

## 7.4 Bounded evidence rules

`lib/editorial.ts` classifies jobs, regulatory actions, acquisitions, Fed,
RBI, earnings, IPOs, observed market moves and economic news. Headline subject
wins before supporting excerpt vocabulary. Leading observed-market headlines
remain market stories even when an upcoming Fed meeting is mentioned.

The stronger event-evidence gate requires reviewed provenance,70-1200characters,
a supported event signal and no question in the excerpt. Policy additionally
requires a constrained named-central-bank rate-action phrase; modal, forecast
and negative wording fails that gate. This is conservative English rule
matching, not general semantic verification or independently established truth.
Its `limited` status and specific missing evidence are visible in Investor Mode.

Accepted evidence records preserve source URL, field, UTF-16 offsets and the
entire bounded quotation. Forecasts, denials, concerns and surveys cannot pass
the covered policy-action fixtures. Unknown events remain unconfirmed.
Do not confuse approved excerpt display with passing the stronger event gate.

## 7.5 Voice, play and reproducibility

Event-specific openings replace the old concept substitution. Serious jobs,
regulatory and distress stories avoid playful hooks. No fabricated corporate
motive, investor reaction or market consequence is supplied to make gossip.

ELI5 is a separate authored library: lemonade for earnings, toy shops for deals,
game coins for Fed comparisons, marbles for borrowing, a referee for regulation,
ownership pieces for IPOs and a school fair for economic measurement. The
analogy begins with "Imagine"; it is not inserted into the actual news feed.
Jobs explain the human limit of the game comparison explicitly.

`tea-editorial-v2` / `rss-evidence-v1` select independent hook/context/question
patterns using different bytes of a stable32bit fingerprint. Inputs include
source URL, headline, excerpt, publisher/feed, publication time and versions.
Receipt/observation time is excluded, preventing refresh-time voice jitter.
ELI5 pattern identity is recorded too. A fingerprint is not cryptographic
verification. A finite library can repeat or misclassify; human tone acceptance
and full coverage are not automated-test outcomes.

## 7.6 Shared components and retained access

`components/story-content.tsx` provides Tea, ELI5, Investor, related concepts and
receipts for both readers. Investor owns the exact excerpt, original-report
link, general perspective label, detailed checks, original-document starting
reference, missing evidence and expandable technical receipts. A reference
landing page is labelled as a starting point, not the actual filing for a story.

Story timestamps stay distinct from the current response receipt, especially
when reopening the archive. Full source failures remain visible through the
compact Refresh area; moving diagnostics is not permission to hide failures.
Native vertical reading, right-next/left-save, Undo, archive/saves, India/US,
RSS selection, search/topics, menu destinations and navbar theme are retained.

## 7.7 Evidence and qualification

Final lint/types and43unit cases pass. The20-case browser attempt passed16,
skipped the production-only export/base-path case and exposed three failures:
an excerpt locator matched Tea plus hidden Investor text; a quiet-view test
counted hidden diagnostics; and a seven-destination cold-development navigation
exceeded the whole test's30-second limit. The snapshot still showed US selected.

Scoped the excerpt to Tea, asserted visible clutter rather than hidden DOM
absence, and gave the multi-route test a bounded60-second budget without
weakening scope/network assertions. All three targeted cases then passed.
Thus all19 development cases are covered by the final suite attempt plus the
three-case correction run, not a claimed single green integrated rerun.

Separate unintercepted Edge used an actual BusinessLine open offer, not an
injected fixture. Tea retained the exact actual source field without RSS chrome;
ELI5 showed toy shops; Investor showed the original excerpt/link and v2 receipts.
No page errors or320px overflow occurred. Actual desktop/dark Tea and ELI5 and
mobile/light Tea captures were inspected privately.

Earlier actual Mint Fed preview and Sensex movement checks established the
limited-policy/observed-market routing. Test fixtures cover nine categories,
qualifications, thin/unknown/unapproved sources, attribution and stable outputs.
Fixtures never enter the application archive or runtime bundle.

No backend change, new public deployment, article-body rights, independent
reporting, production export, physical-device/Safari/screen-reader qualification
or owner tone approval is claimed.
