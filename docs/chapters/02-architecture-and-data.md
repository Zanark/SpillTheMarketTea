# 2. Architecture and data boundaries

## Two deployment shapes, one evidence contract

```mermaid
flowchart TD
  A[Reader browser] --> B[Static Next.js HTML and client components]
  B --> C{Build-time API origin configured?}
  C -->|No: Pages prototype| D[GDELT public metadata endpoint]
  C -->|Development default or explicit origin| E[Loopback-only ASP.NET API]
  E --> F[GetCurrentNews application use case]
  F --> G[INewsSource port]
  G --> H[Eleven fixed Mint and BusinessLine RSS channels]
  H --> I[Bounded XML, source/date validation and Indian-market rules]
  D --> I
  I --> J[Original headline and link]
  F --> L[IStoryArchive: bounded local JSON]
  L --> M[Saved story lookup with original receipt]
  J --> K[Deterministic related-concept context]
```

The browser can call the documented CORS-enabled GDELT DOC endpoint without a
secret. Pages serves static assets only: it does not run ASP.NET, retain feed
history, proxy arbitrary URLs or protect API keys. The optional API has a fixed
upstream allowlist and supplies additional source-boundary control, not a way to
evade provider throttling. Its local CORS allowlist is limited to the documented
reader development origins: `http://127.0.0.1:3100`, `http://localhost:3100`,
`http://127.0.0.1:3101` and `http://localhost:3101`. Port3101 is the active
redesign preview. The exact allowlist still permits only GET; unrelated origins
and ports receive no browser-access header. CORS is not authentication.

The five .NET projects are Domain, Application, Infrastructure, Api and Tests.
Domain owns source-record validity. Application owns the source port, snapshot,
explicit failure type and current-news use case. Infrastructure implements the
port with HttpClient; Api composes it and maps HTTP contracts. No EF, ASP.NET or
provider dependency leaks into Domain/Application.

## Source meaning and rights

### Current local reader: official publisher RSS

The local API uses the offered Markets, Companies and Economy channels from
Mint and BusinessLine, plus Mint Money, Industry, Technology, AI and News.
[Mint's RSS terms](https://www.livemint.com/rss) and
[BusinessLine's official directory/terms](https://www.thehindubusinessline.com/rssfeeds/),
checked December8 and revisited December9, offer personal, noncommercial newsreader use, not public or
commercial redistribution clearance. See [the source research catalogue](06-rss-sources.md)
for exact enabled URLs, current probes and candidates not enabled. No paywall
or access block is bypassed; full article bodies are not fetched. The
December10 same-item RSS image reference carries only URL/caption/credit:
the browser, not the API or an optimization proxy, requests that original
publisher-hosted photo. See chapter6's image-use review; this is not clearance
to redistribute galleries or bundle image bytes.

The adapter checks each feed's own publisher host and valid publisher dates,
rejects observations over one minute in the future or older than 72 hours,
and keeps original publication time distinct from our observation/receipt.
It decodes RSS descriptions to escaped plain text, bounded to 75 words and
1,200 characters. Educational concept notes remain separately attributed.

`IndianMarketScope` requires an explicit India/regulator/exchange/currency or
selected Indian-issuer reference in the headline or excerpt. It intentionally
excludes ambiguous and unrelated global records rather than silently filling
the Indian feed. This conservative dictionary can miss relevant stories and
does not prove an article's causes, complete regional coverage or geography.
`marketExcluded` counts these feed rows separately from invalid/old `skipped`
records. The response declares `market: IN`; no US provider exists.

The site-wide selector in the icon menu defaults to India and persists beside theme/bookmarks.
US mode replaces all route bodies with Coming soon, stops/aborts news fetching
and never displays Indian news, prices or educational pages as US content.
Returning to India retains its saved links and theme. Existing preferences
without a market field hydrate as India; invalid fields fail visibly.

RSS selection defaults to all eleven reviewed feeds. It filters by complete
observed feed membership, composes with topics/search and resets the swipe queue.
It does not issue arbitrary source URLs or hide an unavailable channel's error.

### Earlier static prototype: GDELT

The retained static request searches English-language India/economy/market
metadata over 24 hours, requests at most 60 records and sorts by index date.
The query is visible in both adapters. It is a discovery query, not verified
coverage of every Indian publication or exchange event.

[GDELT DOC 2.0 documentation](https://blog.gdeltproject.org/gdelt-doc-2-0-api-debuts/)
describes the article-list JSON endpoint and browser CORS.
[GDELT terms](https://www.gdeltproject.org/about.html) permit dataset
use/redistribution with attribution/linking. That is not ownership of publisher
article bodies, photography or a right to bypass paywalls. This slice displays
original metadata and links; it downloads no article body/image.

`seendate` means first indexed by GDELT, not publication time. `receivedAt` is
receipt of the provider response. An API bridge preserves the latter instead
of laundering it as a new browser/provider observation. Neither timestamp proves
exchange-grade real-time delivery. The UI states that limitation prominently.

No public NSE/BSE real-time display entitlement has been established. The three
market slots show **Unavailable** and the API returns
`503 MARKET_ENTITLEMENT_REQUIRED`. StonksSniper's unofficial personal-use daily
Yahoo history is not substituted.

## Source-state machine

```mermaid
stateDiagram-v2
  [*] --> Loading
  Loading --> Available: Valid source response
  Loading --> Unavailable: HTTP, timeout, schema or network failure
  Available --> Refreshing: Manual request or five-minute visible-session interval
  Available --> Stale: Age reaches five minutes while hidden
  Stale --> Refreshing: Reader returns to visible page
  Refreshing --> Available: Valid new source response
  Refreshing --> Unavailable: Failure clears previous response
  Unavailable --> Loading: Explicit reader retry after cooldown
```

Both boundaries reject oversized bodies, invalid envelopes and entirely invalid
nonempty record sets. Genuine `articles: []` is an honest empty result, not a
failure. Invalid individual rows are excluded and counted; an exact canonical
URL grouping removes duplicates while preserving all originating feed URLs.
The representative publisher record is retained, not synthesized across channels.
No fabricated repairs, fuzzy story merges or fake
fallbacks exist.

Browser requests have a 20-second AbortController deadline and one-million-byte
stream bound. RSS requests have an eight-second per-channel linked deadline
covering headers, body reads and parsing, plus the same per-feed stream bound,
250-row limit and DTD/external-entity prohibition. Caller cancellation remains
caller cancellation. Source failures are stable ProblemDetails reason codes and
warning logs. Browser requests omit credentials and referrers.

The UI enforces a one-minute per-page retry cooldown and refreshes successful,
visible sessions at five minutes. It stops automatically after failure,
including 429; this is not a continuous guaranteed-real-time wire or a shared
rate-limiter. The RSS adapter coalesces API fetches with one semaphore and a
one-minute cache retaining its original receipt. Channel requests run together;
partial failure has explicit per-channel receipts. Total failure is 503, not an
empty success. A valid feed whose rows are all outside Indian scope is an honest
empty result. Production provider budgeting remains a future gate.

## Honest explanation modes and persistence

The original implementation selected related-concept notes in every mode;
the owner's revised editorial specification supersedes that presentation.
The first correction used deterministic Tea framing and short approved source
text, subsequently rejected by the owner as too summary-like. The later
AI writer boundary supersedes that Tea presentation; chapter8 describes its
opt-in configuration and explicit unavailable state. Exact attributed quotation, separately labelled general context,
research and RSS receipts live in Investor Mode. ELI5 has its own toy/game
analogy library. Thin sources remain limited, not invented narratives.
Related concepts stay within the deeper reading, not the default story.
Chapter7 specifies the retained deterministic educational gates; chapter8
specifies the optional server-side narrative. No model is currently configured,
and no actual generation, advice engine or price forecast is claimed.

Browser persistence holds versioned market/feed/theme choices and up to 200 source URLs.
The API persists fetched metadata to an ignored, single-process local JSON archive
at `backend\src\MarketTea.Api\.local\news-archive.json`. It retains at most 1,000
recent story records and five MB, serializes access, holds an exclusive process
lock and replaces the file through a same-directory temporary file. Corruption,
permissions, size and competing ownership fail explicitly; no silent archive reset
occurs. Fetch-to-archive persistence completes before current news is returned.

Saved detail lookup only reads stored records; it never fetches a supplied URL.
Archive copies retain their original receipt and are explicitly not current.
The archive physically removes records older than 14 days on access, using
publisher publication time or first observation when no publication time is
available. Reopening or fetching the same story does not extend a known
publication date. A record exactly 14 days old is still eligible.
Older archived RSS records outside the Indian rules cannot appear as Indian
coverage. Missing/evicted records keep their saved original links. This is bounded
prototype persistence, not PostgreSQL, account sync, backup, power-loss durability
or a promise to retain every bookmark indefinitely. The IStoryArchive port permits
a future database replacement without changing the reader contract.

## Deliberately not implemented

The handbook's durable PostgreSQL/EF ingestion, database-backed source registry, rights workflow,
normalization/clustering, publication audit, story-specific deterministic
authoring, correction history, workers, SSE, accounts and newsletter are later
workstreams. Static HTML is not a substitute for any of those systems.
