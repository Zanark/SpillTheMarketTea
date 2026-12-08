# 4. Local operations, verification and delivery

## Local frontend

Requirements: supported Node.js (CI uses Node 24), npm, network access to the
actual provider and an installed browser. From the repository root:

```powershell
Set-Location C:\devdesk\homedesk\SpillTheMarketTea
npm ci
npm run dev
```

Open `http://127.0.0.1:3100`. Default requests go directly to GDELT. There are no
seed records, bundled news snapshots, credentials or automatically downloaded
article bodies. The Learn section contains editorial concepts, not observations.

To use the optional local API, set `$env:NEXT_PUBLIC_API_ORIGIN` to
`http://127.0.0.1:5100` **before** starting/building the frontend. `NEXT_PUBLIC_*`
is public browser configuration, never a secret store.

## Live redesign review lane

The owner requested a continuously current local review app. The active URL is
**http://127.0.0.1:3101/**, served by the `design/swipe-reader` worktree at
`C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-candidate`.
From that root, `npm run dev:review` starts Next development mode with Webpack,
loopback binding and automatic source updates. Verify the existing URL before
launching another process. Development indicators are hidden; runtime errors
are not suppressed. Configuration changes can trigger a development restart.

The original main checkout and its port-3100 runtime were not overwritten.
Source, `.next` output and browser origins differ; installed ancestor packages
are read-only shared dependencies. No installation or dependency mutation was
performed. Use a disposable browser profile for automated checks, not the
operator's tabs or local storage. Do not run a production build against the
live lane's mutable output while the user is reviewing it.

To run the browser regressions against this existing preview without starting
another server:

```powershell
Set-Location C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-candidate
$env:MARKET_TEA_TEST_ORIGIN='http://127.0.0.1:3101'
npm run test:e2e
```

The production-export deep-route case explicitly skips in this mode. This is
development-browser evidence, not static-export/base-path qualification.
Transport interception exists only inside isolated test browser contexts.
The owner's real preview continues requesting actual source data.

The optional API's read-only CORS policy explicitly permits both loopback host
spellings on ports 3100 and 3101. Other origins/ports are not enabled. The
recurring review reproduced the missing 3101 access header before correcting
the allowlist; six origin integration cases now cover allowed and rejected
origins. All 24 .NET cases and formatting passed. The current development-browser
suite passed 10 behavioral cases in one run, with its production-only case
explicitly skipped; 22 unit cases and frontend lint/types also passed.

### Reading and saving

When actual source records are available, Brief presents one story. Read down
through Spill the Tea, ELI5 and Investor Mode; these are disclosed related-concept
notes, not verified article-specific summaries. Swipe right or use Next to
advance. Swipe left or use Save & next to persist the source URL before advancing.
If storage fails or is full, the story stays in place and the warning remains
visible. Saving an already saved URL does not remove it.

Undo returns one story without deleting a bookmark or restoring an exact scroll
offset. The end of the current response is explicit: the reader does not loop old
headlines as new. Search, topic changes and source refresh reset the response-local
queue. Saved links remain available at Saved, including links not in the latest
response. Desktop navigation and the mobile Sections menu expose all six
destinations; Brief and Saved also have mobile bottom shortcuts. Keyboard buttons
remain alternatives to dragging. These instructions describe implemented controls,
not proof that the external source currently returns news.

## Optional API

Requirements: .NET 10 SDK. To use the current candidate's four-origin policy,
run its API source, not the older main checkout. Open a separate terminal:

```powershell
Set-Location C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-candidate
dotnet restore MarketTea.sln --locked-mode
dotnet run --project backend\src\MarketTea.Api --no-launch-profile --urls http://127.0.0.1:5100
```

The API is optional and is not started by `dev:review`. Enabling it in the
frontend requires the public origin setting before startup, so coordinate any
restart of the active review instance rather than silently interrupting it.
The candidate API changes have not been promoted to main.

| Route | Meaning |
| --- | --- |
| `/health` | API process health only; not upstream readiness |
| `/openapi/v1.json` | OpenAPI contract; no interactive Swagger UI |
| `/api/v1/stories` | Fresh source request, `no-store`, validated metadata or 503 |
| `/api/v1/categories` | Three editorial metadata labels |
| `/api/v1/markets/quotes` | 503 until actual real-time display rights/provider exist |

No database, Docker service or migration is needed for this slice. No separate
detail endpoint or durable archive is implemented. Story URLs select records
from the current response; missing records are explicitly unavailable.

## Production-export verification

Use a separate source/output lane, never the active port-3101 worktree. The
following creates a new detached snapshot of the pushed candidate; if that
destination already exists, inspect its source and ownership before proceeding.
Do not force-remove it or assume it matches the running review.

```powershell
git -C C:\devdesk\homedesk\SpillTheMarketTea worktree add --detach C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-export-validation design/swipe-reader
Set-Location C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-export-validation
$env:MARKET_TEA_TEST_ORIGIN=$null
$env:NEXT_PUBLIC_API_ORIGIN=$null
npm run lint
npm run typecheck
npm test
dotnet test MarketTea.sln --verbosity minimal
dotnet format MarketTea.sln --verify-no-changes --no-restore
$env:NEXT_PUBLIC_BASE_PATH='/SpillTheMarketTea'
$env:NEXT_TELEMETRY_DISABLED='1'
npm run build
npm run test:e2e
```

Clearing the development-origin override is essential: otherwise the browser
runner would still use port 3101 and skip its production-only case. This is a
reproducible qualification procedure, not a receipt that the new candidate has
passed export/base-path verification.

The static output for this isolated procedure is
`C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-export-validation\frontend\market-tea-web\out`.
Playwright owns its isolated loopback preview on port 4173 and temporary browser
profile. It refuses to reuse an existing server. Local tests use installed
Microsoft Edge; CI installs Chromium. Do not drive the user's browsing session.

The browser tests intercept transport with explicitly isolated test-only
records. They verify failure/backpressure, no automatic retry after failure,
keyboard mode switching, search/topic routing, source receipts, local save/remove
and theme reload, full-library recovery, blocked storage, mobile containment,
reduced motion and real exported deep routes. Those inputs are not application
fallbacks, build-time data or screenshots of live news.

On December 8 the local gates passed: 19 frontend unit cases, seven browser
cases and 18 .NET cases; lint, TypeScript, static build and .NET formatting also
passed. Browser screenshots were inspected at desktop and 390px mobile widths.
This is not a full WCAG/assistive-technology audit or user design approval.

## Actual source check, separately recorded

The first direct GDELT probe returned HTTP 429. A later real local API probe
returned health/OpenAPI/categories 200, market quotes 503
`MARKET_ENTITLEMENT_REQUIRED`, and stories 503 `SOURCE_RATE_LIMITED` after about
12 seconds. No successful live news retrieval is claimed from those checks.
Do not loop, change identities or invent records to conceal throttling.

A fresh isolated Edge context opened the actual port-3101 reader at 13:41 IST
on December 8. The page returned 200, displayed zero story cards and reached
its terminal "News feed unavailable" / "Failed to fetch" state without page
errors. No transport interception was installed for this check. This confirms
the honest failure path, not successful live-data retrieval or an identified
HTTP/CORS cause.

## GitHub Pages

The workflow builds for `/SpillTheMarketTea` and uploads only the frontend `out`
directory after all gates. Pull requests verify without Pages deployment.
The build has `contents: read`; only the dependent main-branch publish job gets
`pages: write` and `id-token: write`. Actions are pinned to verified official
commit revisions; checkout credentials are not persisted.

Pages was enabled in workflow mode at
`https://zanark.github.io/SpillTheMarketTea/`. The first actual verification and
deployment [run 48003197911](https://github.com/Zanark/SpillTheMarketTea/actions/runs/48003197911)
succeeded for source commit `c67d84dcf3ac15c495049e0d580441dd3c00431d`.
Deployment 8370831769 read back `success` and the correct public URL.
All eight anonymous routes and every root-referenced JS/CSS asset returned 200.
An isolated public Edge browser loaded the site and Learn navigation without
page errors; its 390px layout had no horizontal page overflow. The actual browser
source request failed with `net::ERR_FAILED`, so the UI showed unavailable.
That observation does not identify whether the underlying cause was network,
cross-origin policy or provider throttling; no HTTP status was exposed to that
browser. Earlier server-side 429 evidence remains separate.

The [desktop](../images/prototype-desktop.png) and
[mobile](../images/prototype-mobile.png) images show that actual first-publication
failure state, not the isolated test records or a successful source retrieval.
The first capture was taken during loading; it was replaced only after waiting
for the terminal visible state. Root-path build and the same seven browser
checks also passed separately from the project-prefix build.

The hosted run emitted an action Node20 deprecation warning: affected actions
were forced onto Node24 and completed. A future pinned-action refresh should
remove that compatibility warning; it was not hidden as a failed check.
The static host never runs
the .NET API. Direct-source CORS, availability and public feed service limits
continue to apply for each reader.

## Failure and recovery boundaries

Keep old/invented observations out of failed refreshes. Wait through the visible
one-minute cooldown and manually retry after a source failure. If source/schema
or licensing changes, disable that feed rather than weaken validation. Preserve
source receipt, rejected-row evidence and actual error logs.

This session's active 30-minute reviews and 45-minute documentation schedules
must stop when the build pauses. Private context, narration membership and
credentials remain outside public Git/Pages. Local Verona narration must be
checked by its terminal playback result; an open face or queued utterance is
not completion, and completion is not proof that the user heard or approved it.
