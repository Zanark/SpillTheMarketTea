# 3. Algorithms and design principles

## Validate before interpreting

```mermaid
flowchart TD
  A[Bounded untrusted JSON] --> B{Envelope valid?}
  B -->|No| X[Explicit source failure]
  B -->|Yes| C[Validate each original record]
  C --> D{HTTPS source, English, exact valid UTC time?}
  D -->|No| E[Increment excluded count]
  D -->|Yes| F[Canonicalize URL fragment only]
  F --> G{Already in URL hash set?}
  G -->|Yes| H[Discard exact duplicate]
  G -->|No| I[Retain original headline and metadata]
  I --> J[Associate related concept by transparent word rules]
  J --> K[Sort by first-indexed time]
```

The domain/browser boundary permits credential-free public-looking HTTPS links,
rejects local hosts and IP literals, bounds URL/title length, requires English,
parses the exact upstream UTC date format and rejects invalid calendar dates or
times more than one minute ahead. A public-looking URL is not DNS qualification
or a promise its destination is safe/available. The app does not fetch arbitrary
publisher URLs or render upstream HTML; React escapes headline text.

## URL deduplication and channel-membership union

Remove the fragment, use the URL as the stable identifier, and retain the first
exact match for the legacy index. Hash-set membership is average O(1); scanning n records is O(n)
average time and O(n) retained URLs. Sorting is O(n log n). The source boundary
caps the input, so memory and CPU remain small. This intentionally does not
deduplicate by title or merge articles that might be different reports.

The current RSS adapter instead groups fully validated records by that URL and
unions their originating `FeedUrls`, retaining the first representative title,
excerpt and publisher record. Otherwise a Companies story first observed in
Markets would disappear when Companies is selected. With eleven bounded channels,
membership union has bounded work per record; the grouped response is sorted and
capped at200. Selection is a projection over the retained snapshot, not another
network call or permission to mix publisher evidence. Chapter6 records actual
overlapping membership counts and tests.

## Stable, explainable concept association

### A reported move is not a prediction

Instrument identity is resolved before badge color. The bounded reviewed
directory matches whole names/aliases and rejects known Nifty sub-index
qualifiers. It does not infer unnamed suppliers, sector peers or portfolio
exposure. A matching index is labelled as an index, not as a company.

The browser's `reportedMovement` scans the original title and excerpt, not
generated Tea. It requires the instrument name immediately followed by a small
allowlist of share/index/trading connectors and an explicit up/down verb.
For example, "Eternal shares up" is a reported movement; "Eternal revenue up"
does not pass the connector rule. Conditional/forecast clauses are excluded.
Conflicting observations return unknown instead of guessing which timestamp
was intended. A different instrument after a comma does not reverse the first
instrument's direction. Repeated mentions are checked, rather than accepting
only the first occurrence.

The result includes the exact matched source phrase. The badge disclosure
keeps that observation separate from the model's conditional rationale and
limitations. If the narrow extractor cannot bind a move, the existing reviewed
AI interpretation remains available; grey still does not mean unaffected.
This intentionally misses some natural-language formulations. It is not a
general financial-language parser, a live quote service or a forecast engine.
Work is bounded by the validated source lengths and small alias/instrument lists.

**Changed-condition retry:** replace "shares up" with "revenue up", add "may",
then introduce opposing moves for the same instrument. None should acquire a
reported-up arrow. With one instrument up and another down, each keeps its
own direction. These cases are executable in `tests/unit/news.test.ts`.

### Discover, then validate: economic exposure is not a name match

The mention matcher above is intentionally narrow. After the owner's AKSI
correction, a separate `IMarketAnalyzer` discovers possible direct/indirect
NSE-equity effects. An empty mention set is not its stopping condition.
Its inputs are the archived source, model/revision and analysis-prompt identity.
The output is either an explicit unavailable/failure/pause state or a completed
candidate set, which may genuinely be empty.

First compute a SHA-256 key and reuse a compatible persisted analysis. Otherwise
serialize generation with a120-second deadline and the shared Copilot allowance.
For each of at most eight unique candidates, validate the symbol/legal-name
pair against the fixed official NSE directory snapshot, exact source anchors,
bounded fields, relationship/channel/direction/horizon and the explicit
condition/countercase. Direct requires a source mention; indirect confidence
must be low. Reject invalid candidates/output rather than repairing guessed
names or silently losing the failed analysis.

The invariant is **verified identity plus a labelled conditional mechanism,
not verified exposure**. A quoted ₹100crore proposal does not verify its
hypothetical supplier; a listing directory does not establish a contract.
Store the accepted receipt separately from Tea so an analysis failure cannot
withdraw a readable story. The browser independently checks its bounded wire
contract and preserves valid Tea even if that receipt is malformed.

For n bounded directory rows and c<=8candidates, snapshot parsing is O(n) time
and space, then symbol dictionary lookup is average O(c), with bounded name
normalization and source checks. Model latency is separate and not claimed
as O(n). The CSV is capped at1MB/10,000identities; the daily in-memory snapshot
and at-most256entry/four-MB result cache bound retained data.

**Changed-condition retry:** a proposed supplier matches the directory but
the facility makes everything in-house. The company identity stays valid,
but the outsourced-demand condition does not. Do not retain an asserted
beneficiary merely because the ticker exists. Chapter8.2a works through the
actual AKSI proposal and explains this distinction with a linked answer.

### Indian-market scope before concept association

The current RSS adapter first validates the publisher record, then matches its
headline and bounded excerpt against an explicit Indian-market dictionary.
India, NSE/BSE, RBI/SEBI, rupee/INR, local financial infrastructure and selected
Indian issuers are indicators. Generic US technology news without an Indian
reference is excluded. This is a conservative relevance rule, not entity
resolution, exhaustive issuer coverage or a claim that foreign events cannot
affect India. Excluded-scope counts remain separate from malformed/old records.
Regex input and execution are bounded; partial feed failures remain visible.

Deduplication happens only after full record validation, so an invalid earlier
duplicate cannot mask a later valid observation. Sorting uses publisher time for
RSS and first-indexed time for the legacy index. Neither becomes real-time proof.

### Related concepts

Each of ten concept entries has an explicit bounded word pattern, three
editorial variants, a research question and primary-reference link. For each
headline, count distinct matched terms. Highest count wins; authored order
breaks ties deterministically. No match uses neutral reading-economic-news
context, with a visible no-match disclosure.

With k fixed concepts and h headline length, association is approximately
O(kh), with k=10 and h<=600. Sorting ten scores is a tiny fixed overhead.
The output includes matched terms and `headline-context-v2`. A headline
whose subject is the Fed explicitly selects Fed/India context rather than
losing to multiple index words; an observed market move remains a market story.
This is a label
association, **not article understanding**. For example, a question or denial
containing "rates" does not establish a policy decision. The concept text never
claims that it does.

Article presentation no longer uses this concept selection as a substitute
for story evidence. Chapter7's separate event classifier gates RSS briefings,
retains the complete bounded source quotation and selects independent versioned
hook/context/question patterns and an explicit ELI5 analogy. A small deterministic noncryptographic
fingerprint makes selection repeatable; observation time cannot jitter the
voice on refresh. Neither the fingerprint nor keyword matches verify truth.

Search is a case-insensitive substring filter over the current response's
headline, source domain and matched terms. Topic filtering applies the selected
or route-fixed topic. It is not full-text web search or persisted history.

## Time, backpressure and ownership

### A reversible cursor, not a disappearing queue

`StoryDeck` freezes the selected response's source-URL order once per mount.
For n prepared stories, its zero-based cursor stays in [0,n]. Positions below n
identify one active story; n is the explicit end screen. Next increments the
cursor, Save increments only after the existing idempotent storage command
succeeds, and Previous decrements it. Previous never wraps below zero, and Next
never wraps from the end. Keeping IDs rather than removing cards makes every
passed story revisitable without copying publisher content into another store.
The order occupies O(n) space; each cursor update is O(1), with the existing
active-story lookup O(n) over the bounded response.

The visible counter is min(cursor+1,n) / n. For three stories, advancing from
the third shows the end screen with 3 / 3, not an imaginary fourth card.
Previous then returns to the third, still 3 / 3. No matching stories renders
zero outside the deck; loading does not assert a known total. RSS selection,
search, topic or a replacement response remounts this cursor. This is bounded
response-local revisiting, not a persisted history or permission to retain stale
cards after refresh.

One-step Undo remains a separate recovery pointer. Previous clears it so an
old forward action cannot jump unexpectedly after browsing backward. Neither
command removes bookmarks. For example, save story A, advance past B, then use
Previous twice: A is visible and remains saved. Removing it still requires the
explicit Saved action.

Animation is subordinate to this cursor. A lock spans the outgoing and incoming
phases, while the visible count changes when the new story is committed.
The outgoing frame starts from the actual drag transform before pointer cleanup.
Reduced motion takes the same semantic path without animation; changing that
preference mid-flight finishes the owned animation. Selection replacement
cancels its callbacks instead of letting an old card move the new response.

**Changed-condition retry:** replace the response while B is sliding out.
The replacement starts at its first matching story and count, not the old
cursor's target. The browser regression pauses the actual animation, changes
the search, and observes cancellation and the new 1 / 1 state.

<a id="carousel-q1"></a>
**Predict:** after reaching the end of three stories, can Previous display
4 / 3 or delete the last saved item? [Explanation](#carousel-a1).

<a id="carousel-a1"></a>
**Explanation:** no. The end sentinel is cursor3; decrementing selects index2,
and min(2+1,3) remains3. Bookmark state belongs to TeaProvider and is not changed
by navigation. [Return to question](#carousel-q1).

Source time and receipt time are different fields. Five-minute staleness has a
tested exact boundary. Only successful visible sessions refresh automatically;
failure ends that loop. A pending AbortController identifies the current
request, so a superseded StrictMode/unmount callback cannot update the new
request's state. Cleanup aborts only that component's operation.

Server deadline cancellation wraps the entire external operation. With
`ResponseHeadersRead`, HttpClient's own timeout alone stops covering work after
the headers are delivered. The linked token is therefore passed through the
stream and JSON decoder. Tests model a body that never completes until cancelled
and distinguish upstream deadline from caller cancellation.

## Architectural principles actually applied

- **Dependency inversion:** Application defines INewsSource; the GDELT adapter
  and current RSS adapter implement it. IStoryArchive separates local file
  persistence from the use case. Provider/storage replacement need not rewrite
  the reader use case.
- **Fail explicitly:** failed source, invalid schema, storage failure and market
  entitlement gaps have visible states. Empty is not a universal catch-all.
- **Least authority:** fixed source URL, no browser secrets/accounts, local API
  CORS, read-only build job and separate Pages-only deployment permissions.
- **Progressive disclosure:** original headline and provenance first, switchable
  concept depth second, detailed unknowns always available.
- **Reproducibility:** pinned dependency lockfiles/action commits, isolated test
  inputs, production-export browser tests and exact deployment-source evidence.

These are mechanisms present in this slice, not a claim of full enterprise
ingestion, WCAG conformance, data licensing or human acceptance.
