# Architecture review record

## 2026-12-08, 12:00 IST - First executable slice

Scope: all current first-party frontend routes/components/data rules, .NET
domain/application/infrastructure/API and tests, tracking tool, static preview,
dependency configuration and proposed Actions workflow. Compared against the
handbook and twelve workstreams. This is an engineering review, not a penetration
test, human accessibility acceptance or a claim that the full handbook is built.

### Findings and corrections

1. **Hydration ownership.** A layout-wide Suspense boundary delayed server markup
   hydration while browser preferences changed. The actual production browser
   reported React error 418 after a saved-page reload. Keep the provider and shell
   normally hydrated; constrain Suspense to the search-parameter story reader.
   The same reload/browser-console regression now passes.
2. **Mobile intrinsic sizing.** A single `1fr` root grid retained the horizontal
   navigation's min-content width: the 390px mobile test overflowed. Use
   `minmax(0,1fr)` and a shrinkable sidebar. The navigation scrolls within its own
   boundary, while the actual narrow-page containment test passes.
3. **Provenance is not a new fetch.** The API bridge must preserve its upstream
   receipt and rejected-row count. Validate the API envelope instead of assigning
   a new receipt to an old API result. Focused unit coverage verifies this.
4. **Backpressure and reader trust.** Disabled refresh now explains its one-minute
   cooldown. A successful visible session refreshes at five minutes; a failed
   source clears old results and stops automatic retries. A clock-driven browser
   test verifies the 429 transition and no retry loop.
5. **Storage failure versus capacity.** Filling the 200-link shelf previously
   disabled all later persistence. Capacity is a separate recoverable warning,
   not a storage failure. Remove/add/persist regression passes.
6. **Bound the complete external operation.** Browser reads now stop at one
   million streamed bytes rather than checking only after allocating the body.
   `.NET HttpClient.Timeout` with `ResponseHeadersRead` does not independently
   bound the later body read. A linked deadline now covers headers, stream and
   parsing; stalled-body and caller-cancellation regressions were added.
7. **Reproducibility.** Pin the actually resolved ASP.NET packages to 10.0.15,
   retain NuGet/npm lockfiles and pin official workflow actions by verified SHA.
   CI browsers use installed Chromium, not an assumed Windows Edge executable.

### Decisions retained

The static frontend is an educational metadata client, not a database or secret
proxy. The API remains optional and local. Domain and application depend on no
ASP.NET/provider framework. Original prewritten concept context is deliberately
not represented as article-specific analysis. Prices stay unavailable.

### Evidence and remaining gates

Frontend lint/types, 19 pure tests and the seven-test production-export browser
suite passed before the final .NET deadline correction. The initial 16 .NET tests
passed; the two new deadline cases require the next run. Desktop, reader and
390px mobile screenshots were inspected; images contain isolated test records,
not actual news or public-release content.

An actual local API run returned health/OpenAPI/categories 200, market quotes
503 `MARKET_ENTITLEMENT_REQUIRED`, and actual GDELT news 503
`SOURCE_RATE_LIMITED` after about 12 seconds. No successful live news retrieval
or guaranteed-real-time feed has been qualified. PostgreSQL, article-body rights,
story-specific authoring, detail API, ingestion workers, accounts, newsletter,
full WCAG audit and public deployment remain separate gates.

**Publication addendum:** exact run 48003197911 passed for source c67d84d.
Deployment 8370831769 read back success; all eight anonymous HTML routes and
root JS/CSS assets returned 200. Actual public-browser source retrieval failed
with net::ERR_FAILED, not an exposed HTTP status; unavailable handling and 390px
containment worked without page errors. Root-path build and browser suite also
passed separately. This supersedes the earlier pending-publication gate only.

Verona membership is open and idle, but the last utterance failed on Spotify
ducking with Windows device error 31. No shared audio change, replay or fabricated
successful spoken update was made.

**Later narration addendum:** two new scoped utterances subsequently reached
completed playback: publication status and swipe-reader research direction.
The failed utterance was not replayed and shared audio settings were unchanged.
Playback completion is not proof of listening or user acceptance.
