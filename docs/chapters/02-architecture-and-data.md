# 2. Architecture and data boundaries

## Two deployment shapes, one evidence contract

```mermaid
flowchart TD
  A[Reader browser] --> B[Static Next.js HTML and client components]
  B --> C{Build-time API origin configured?}
  C -->|No: Pages prototype| D[GDELT public metadata endpoint]
  C -->|Yes: local full-stack lane| E[ASP.NET API]
  E --> F[GetCurrentNews application use case]
  F --> G[INewsSource port]
  G --> H[GdeltNewsSource adapter]
  H --> D
  D --> I[Validate source URL, language and first-indexed time]
  I --> J[Original headline and link]
  J --> K[Deterministic related-concept context]
```

The browser can call the documented CORS-enabled GDELT DOC endpoint without a
secret. Pages serves static assets only: it does not run ASP.NET, retain feed
history, proxy arbitrary URLs or protect API keys. The optional API has a fixed
upstream endpoint and supplies additional source-boundary control, not a way to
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

The actual source request searches English-language India/economy/market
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
URL set removes duplicates. No fabricated repairs, fuzzy story merges or fake
fallbacks exist.

Browser requests have a 20-second AbortController deadline and one-million-byte
stream bound. API requests have an 18-second linked deadline covering headers,
body reads and parsing, plus the same stream bound. Caller cancellation remains
caller cancellation. Source failures are stable ProblemDetails reason codes and
warning logs. Browser requests omit credentials and referrers.

The UI enforces a one-minute per-page retry cooldown and refreshes successful,
visible sessions at five minutes. It stops automatically after failure,
including 429; this is not a continuous guaranteed-real-time wire or a shared
rate-limiter. Multi-reader API request coalescing/provider-budget control is a
future production gate.

## Honest explanation modes and persistence

Spill the Tea, Explain Like I'm Five and Investor Mode select **original
prewritten related-concept notes**. Headline keywords are disclosed alongside
the rule version. The UI says the full article is unknown. A matching word is
not proof that a story reports an event, its cause or investment significance.
No generative AI, advice engine, sentiment model or forecast runs.

The only browser persistence is versioned theme and up to 200 validated source
URLs. No old headlines/prices are cached. An unmatched saved URL remains an
explicitly not-reverified original link. Corrupt/blocked storage is visible and
choices remain session-local; shelf capacity does not disable future writes.

## Deliberately not implemented

The handbook's durable PostgreSQL/EF ingestion, source registry, rights workflow,
normalization/clustering, publication audit, story-specific deterministic
authoring, correction history, workers, SSE, accounts and newsletter are later
workstreams. Static HTML is not a substitute for any of those systems.
