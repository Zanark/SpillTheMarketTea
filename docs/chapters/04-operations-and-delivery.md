# 4. Local operations, verification and delivery

## Current public reader - December 11

The stock badge coverage and compact badge note are live on
[GitHub Pages](https://zanark.github.io/SpillTheMarketTea/) from source
`5f5e2daa7ef02fabc8ad7362297aee29339cb238`. [Run 48788094867](https://github.com/Zanark/SpillTheMarketTea/actions/runs/48788094867)
and Pages deployment `8471970053` succeeded. An anonymous 390px Edge context
at the public URL showed the Vedanta badge and its single source-mention
note below the rail, issued 22 browser RSS requests and no local API requests,
and loaded the prefixed Learn route with HTTP 200.

## Earlier public reader - December 11

The one-third-overlap reader, fixed dock, grouped menu and durable read state
are live on [GitHub Pages](https://zanark.github.io/SpillTheMarketTea/) from
source `0b5b78bd6e8f6ef3a7bc268c7fc74c174e5858ce`.
[Run 48756147908](https://github.com/Zanark/SpillTheMarketTea/actions/runs/48756147908)
and Pages deployment `8467693993` succeeded. At the actual public URL, a fresh
390px Edge context confirmed the new 60% opacity default and browser RSS
requests without any loopback requests. The prefixed Learn route returned
HTTP 200. This is not a physical-device or human acceptance result.

## Previous public reader - December 10

The shared publisher-photo/glass design and original RSS-text fallback are
published at <https://zanark.github.io/SpillTheMarketTea/> from application
source `f947a4d9146c3e5da220685986d3c2c42409affe`.
[Run 48563483641](https://github.com/Zanark/SpillTheMarketTea/actions/runs/48563483641)
passed source/unit/type/format checks, 153 backend, 60 prepared-reader and 15
API-free RSS browser cases. Pages deployment `8443201967` independently reports
success for that exact SHA. The preceding run's contrast-calculation failure
published nothing; the journal retains the failure and measurement correction.

Fresh actual-target Edge contexts at 1440px dark and 390px light decode the
same-story publisher photograph, retain the card's 898x588/350x612 dimensions
and align its top within 1px of the image midpoint. Actual displayed text
equals the admitted source field. Resting tabs are transparent; the card has
24px frost and the photo has brightness(.8) plus feathered masks. All modes,
save/detail/reload, collapsed personal-copy receipts and eight public routes
work in these checks, without local API/modifying requests, page errors or
tested horizontal overflow. Both private renders were inspected.

These are dated desktop-browser/phone-emulation observations, not physical
device/Safari/screen-reader qualification, human acceptance or a promise of
future publisher/converter availability. Publisher text and photographs are
not bundled in the website or its public documentation.

## Local frontend

Requirements: supported Node.js (CI uses Node 24), npm, network access to the
actual provider and an installed browser. From the repository root:

```powershell
Set-Location C:\devdesk\homedesk\SpillTheMarketTea
npm ci
npm run dev
```

Open `http://127.0.0.1:3100`. In this candidate, development requests default to
the local API on port5100; an unconfigured production export uses browser RSS.
There are no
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

### Preparing a collected edition without interrupting the reader

The December10 owner request authorizes a new, finite Copilot preparation job
for the already collected stories. It does not reset the spent API allowance
or authorize an unattended series of future jobs. Only use this command for an
explicitly authorized new snapshot:

```powershell
.\tools\prepare-local-stories.ps1 -JobPath .local\preparation-jobs\my-reviewed-snapshot
# Resume exactly the same files/allowance after an interruption:
.\tools\prepare-local-stories.ps1 -JobPath .local\preparation-jobs\my-reviewed-snapshot -Resume
```

The console freezes the most recently collected Indian-market archive group,
requiring its actual receipt to be no older than five minutes and admitting at
most200 stories without truncation. It copies the existing editorial cache and
isolated account-selector configuration into the job, not credentials. The
active API archive, caches, six-call budget and running services remain untouched.
Each new job has one finite allowance of at most one possible invocation per
collected story; complete multi-story batches usually use fewer. This is a local
invocation ceiling, not token/cost or account-quota accounting.

The folder is the handoff: frozen `news-archive.json`, immutable
`seed-cache.json`, identity/hash `manifest.json`, independent `call-budget.json`,
generated `editorial-cache.json`, and an atomic per-story `report.json`.
`batches/<batch-id>/` retains the exact input, matching output when available,
and attempt-state snapshot. Copilot receives bounded file contents, not
filesystem tools or permission to fetch more material. Tea, story-specific ELI5
and Investor notes pass the same existing publication contract.

The tool exits unsuccessfully on partial completion, missing/corrupt state,
exhausted allowance or a provider failure; it never creates another budget to
recover. Inspect the report and actual source/output before publication.
Success means this frozen edition is prepared, not every future incoming
headline. It does not generate independent stock-exposure analysis, erase
existing analyses, publish publisher content to Pages, or automatically replace
the running reader's cache. Cache activation requires its own controlled
ownership, backup, merge and actual-reader verification.

The API's CORS policy explicitly permits both loopback host
spellings on ports 3100, 3101 and 5100. GET is inspection; editorial POST
additionally requires the dedicated request header and allowed origin.
Other origins/ports are not enabled. An earlier review corrected missing
3101 access; the later packaged reader adds same-origin5100 access. Current
historical writer-boundary qualification passed59 .NET cases and formatting.
The later batch build passes110 backend cases; final combined frontend checks
pass62 units, lint/types,53 prepared-reader production browser cases and10
browser-only RSS cases. Chapter8 distinguishes actual source/model receipts
from isolated transport fixtures. Publication is a separate target-level gate.

### Reading and saving

When actual source records are available, Brief presents one story. Read down
through Tea, ELI5 and Investor Mode. The local reader publishes only completed prepared narratives; browser-only
RSS uses explicitly source-limited deterministic context instead. Original
source evidence remains in Investor Mode.
Swipe right or use Next to
advance. Swipe left or use Save & next to persist the source URL before advancing.
If storage fails or is full, the story stays in place and the warning remains
visible. Saving an already saved URL does not remove it.

Undo returns one story without deleting a bookmark or restoring an exact scroll
offset. The end of the current response is explicit: the reader does not loop old
headlines as new. Search, topic changes and source refresh reset the response-local
queue. RSS selection also resets this queue; it defaults to all eleven reviewed
Mint/BusinessLine channels and persists across reloads. Open the Brief's filter
icon for RSS selection, search and topics. An empty channel stays empty.
Saved links remain available at Saved, including links not in the latest
response. The icon-only masthead menu exposes all six destinations, sources
and market on desktop/mobile. The navbar has the light/dark sun/moon control
directly beside that menu, with a1200ms sunrise/sunset and palette fade.
Keyboard activation and rapid retargeting work; reduced motion is instant and
reload restores the preference without replaying animation.
Brief deliberately has no introductory
tagline, source banner, footer or extra bottom navigation; it keeps one Refresh
button and the labelled reading actions. Receipts/rights are under the story's
Show me the receipts and Sources page. Other routes retain their footer/mobile
shortcuts. Keyboard buttons
remain alternatives to dragging. These instructions describe implemented controls,
not a guarantee that the external provider will remain available.

The icon menu's **Market** selector defaults to India. US selection persists and
shows Coming soon across all destinations, without fetching or relabelling Indian
news as US coverage. Switching back retains Indian bookmarks and theme.

## Local news API

Requirements: .NET 10 SDK. To use the current candidate's local-reader policy,
run its API source, not the older main checkout. Open a separate terminal:

```powershell
Set-Location C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-candidate
dotnet restore MarketTea.sln --locked-mode
dotnet run --project backend\src\MarketTea.Api --no-launch-profile --urls http://127.0.0.1:5100
```

The API is required for the local actual-news/archive slice and is not started
by `dev:review`. Development defaults to this origin without a frontend restart;
an explicit `NEXT_PUBLIC_API_ORIGIN` overrides it. Bind only loopback: middleware
also rejects non-loopback callers. This technical restriction does not grant
redistribution rights. The reviewed Copilot helper and durable allowance in
chapter8 are required for the selected writer; a plain `dotnet run` does not
initialize a missing allowance or configure an authenticated provider.

| Route | Meaning |
| --- | --- |
| `/health` | API process health only; not upstream readiness |
| `/openapi/v1.json` | OpenAPI contract; no interactive Swagger UI |
| `/api/v1/stories` | Indian-scoped Mint + BusinessLine RSS, channel memberships, original receipt, feed failures or 503 |
| `/api/v1/stories/lookup?url=...` | Stored detail only; archive marker/original receipt, 404 if missing/out of scope |
| `/api/v1/categories` | Three editorial metadata labels |
| `/api/v1/markets/quotes` | 503 until actual real-time display rights/provider exist |
| `/api/v1/editorial?url=...` GET | Inspect configured/cached narrative; never starts generation |
| `/api/v1/editorial?url=...` POST | Diagnostic generation for supported providers with local origin/header;405 with Copilot so callers cannot bypass the worker |

No database, Docker service or migration is needed for this slice. Fetched
metadata persists to the ignored file
`C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-candidate\backend\src\MarketTea.Api\.local\news-archive.json`.
Do not commit, publish or casually delete it. One API process owns its lock;
a competing process fails explicitly. Maximum retention is 1,000 fetched
records/five MB, not unlimited saved history or power-loss-safe database storage.
Archived details preserve old evidence and never masquerade as current news.
Corruption/permissions failures return explicit errors; preserve the file for
inspection rather than resetting it. Tests replace API storage with in-memory
storage or use exact disposable temporary directories, never this real archive.

The Copilot writer configuration, separate caches, source/stock limitations
and bounded preparation are explained in chapter8. The historical native
model prerequisite is withdrawn: its owned runtime/weights were removed.
An exhausted durable Copilot allowance survives API restarts; do not delete
or reinitialize it to renew calls.

For the owner's December10 ongoing-analysis correction, the helper also supports
an explicitly selected continuous application policy:

```powershell
.\tools\start-local-api.ps1 -EnableContinuousPreparation
```

Use this only when ongoing preparation is authorized, not merely to open the
reader. It migrates an existing bounded ledger to `Limit:0`, preserves `Calls`
and a uniquely named bounded-ledger backup, and reuses an isolated saved session
UUID. Zero removes the application's invocation ceiling, **not** Copilot account
quotas, billing, rate limits or authentication requirements. Later ordinary
launches must pass the saved `-MaxPreparations 0` without migration or reset.
Tea/ELI5 and independent stock-analysis batches share one provider slot; pending
Tea elsewhere no longer blocks analysis of ready stories. Provider failures
remain visible with cooldown/backoff. Do not copy the finite collected-edition
job's allowance or reset its retained failed outputs.

`tools\build-native.ps1` produces a separately built UI/API package under
`.local`; .NET10 serves its prebuilt HTML/assets without a Node production
server. Next page collection/export is bounded to two build workers on this
shared machine. The script starts no process and copies no existing archive,
model weights or environment files. Do not bind the app publicly or expose the
model endpoint: personal RSS rights and loopback restrictions still apply.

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
npx playwright test browser-rss.spec.ts --config frontend\market-tea-web\playwright.config.ts
```

Clearing the development-origin override is essential: otherwise the browser
runner would still use port 3101 and skip its production-only case. This is a
reproducible qualification procedure. The December9 isolated final builds passed
53 prepared-reader and10 browser-only RSS cases with the project prefix.
The first parent-run API test command omitted the matching base-path
environment and navigated to the wrong server root; correcting that command,
not weakening assertions, made all53 pass. Prepared-reader tests are a separate
build: set `NEXT_PUBLIC_API_ORIGIN=http://127.0.0.1:5100` before building,
and `MARKET_TEA_TEST_API=1` when running `reader.spec.ts`. Its intercepted
responses do not require or spend a real Copilot call. Never upload that
API-origin build as the Pages artifact.

The static output for this isolated procedure is
`C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-export-validation\frontend\market-tea-web\out`.
Playwright owns its isolated loopback preview on port 4173 and temporary browser
profile. It refuses to reuse an existing server. Local tests use installed
Microsoft Edge; CI installs Chromium. Do not drive the user's browsing session.

For an already isolated development lane, `MARKET_TEA_BUILD_DIR` can select
another Next output such as `.next-impact-build`. With this Next static-export
configuration that directory contains the exported HTML itself, not `out`;
pass the same variable to `tools\serve-static.mjs`. Git and ESLint exclude
`.next-*` generated directories. Never select the active reader's output.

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

**December9 expansion:** eleven fixed feeds are enabled after adding Mint Money,
Industry, Technology, AI and News. The qualified isolated API build replaces
only the identified owned5100 process, after stopping it and backing up its
three state files. It retains the original content root, archive, caches and
compatible recovery build. A reviewed shared six-call Copilot allowance bounds
this new run; a restart resets that per-run ceiling, not the account's usage.
The first actual compiled-adapter receipt reports all eleven feeds available
and the unchanged200-story source cap. New raw stories still require complete
Tea/ELI5 before publication. Chapter6 records the source and readiness distinction.

**Earlier December8 source expansion:** all six Mint/BusinessLine channels returned
available, with151 distinct Indian-scoped stories,30 invalid/old row exclusions
and90 out-of-scope feed rows. A separate unintercepted Edge context selected every
channel by canonical source-URL membership, exercised actual save/Saved/reload/detail
and320px containment with no page errors. Desktop/mobile/filter captures were
inspected privately. The first rendered-text equality harness failed; canonical
URL identity plus awaited state is the meaningful membership check, not a claim
that a headline's formatting is an identity contract. See chapter6.

**Earlier local result, December 8, 14:36 IST:** after selecting the offered
Mint feeds and applying the owner's Indian-market scope, all three channels
(Markets, Companies, Economy) returned available. The API returned47 actual
records,28 out-of-scope feed rows and30 invalid/older-than-72-hour rows.
Counts are an observation, not a fixed expected feed size. An unintercepted
Edge session displayed actual headlines, defaulted to India, persisted US
Coming soon across routes and returned to India. Both320px states had no
horizontal page overflow and no page errors.

The earlier actual-data pass also exercised Save → Saved → detail → mode switch
→ reload and read back the stored story with its original receipt and archive
marker. Isolated persistence tests independently reopen the file; no actual
server-restart durability or human usability acceptance is inferred. Actual-data
screenshots remain private, not publicly redistributed publisher material.
Mint's personal/noncommercial RSS terms do not authorize a new public feed
deployment. The following GDELT failures are retained as historical evidence,
not the current local source status.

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

### December10 automatic RSS publication

Static reading now tries direct publisher access, then a clearly disclosed
rss2json Atom conversion only for browser network failures/own timeouts.
The existing eleven source URLs, personal-use restrictions and strict admission
rules are unchanged. Converted copies are not direct publisher observations or
prepared AI. The sources panel and story receipts identify the service, cached
upstream content, original direct failure, privacy and ten-entry coverage limit.
Manual XML import remains available. See chapter6 for the dated rights,
transport, validation and freshness decision.

The isolated build lane for this change is
`C:\devdesk\homedesk\SpillTheMarketTea\.local\rss-static-qualification-20261210`.
It copies tracked frontend inputs, shares installed dependencies read-only and
owns separate `.next`, `out`, browser profiles and test outputs. It does not
overwrite the live3101 build or alter the active archive/preparation budgets.
Its prefix export,62 units, lint/types and13 browser-RSS cases pass. The first
new test saved the only card and then tried to open a card intentionally removed
by Save & next; the correction follows Saved. A later selector looked for
Brief-only source controls on Saved; the corrected case returns to Brief.
An error assertion also needed the complete existing `RSS exceeds` prefix.
These were harness corrections, not waived application requirements.

Unintercepted1440px/390px browsers on that export obtained all eleven converted
sources and54 admitted stories, with picker/modes/receipts/save/reload/theme
and no local API, writer or page error. A first read-only-request assertion
incorrectly rejected the app's same-origin HEAD navigation checks; the corrected
classification permits GET/HEAD but still rejects mutation and API calls.
Both actual captures were inspected privately. The separate Pages-origin probe
also returned eleven matching HTTP200 Atom feeds.

The exact application source is
`c5c53b23e21f9c00f62166e98f2c3d5021024eaa`, verified by
[run48421567608](https://github.com/Zanark/SpillTheMarketTea/actions/runs/48421567608)
and successful Pages deployment8425015172. Linux gates passed131 backend cases/
formatting,62 units/lint/types,55 prepared-reader and13 RSS browser cases.
Fresh anonymous public1440px/390px contexts then repeated the eleven automatic
converted sources,54 admitted stories, all feed choices/modes/receipts/save/
reload/theme, with no local API, modifying request or page error. Eight public
routes returned200; both target captures were inspected privately. A separate
actual local3101 regression passes at both widths with196 current prepared cards
and unchanged six-call exhaustion. The frozen198-story archive edition is not
the current response count. Service age, quotas and ten-entry coverage remain
visible limitations, not a promise of future availability.

The workflow builds for `/SpillTheMarketTea` in two independent jobs.
`verify` checks .NET, frontend units and the prepared reader using an API-origin
build with isolated transport fixtures. `static` starts from a fresh checkout,
does not set an API origin, and checks browser RSS before uploading only its
frontend `out` directory. The dependent publish job accepts only that static
artifact. Pull requests verify without deployment; the Pages environment permits
main only. Main can be promoted by a normal fast-forward push without moving the
separately running root worktree or port3100 instance.
Documentation-only main pushes do not rebuild the unchanged app; pull requests
still verify. Record the actual application deployment SHA separately from a
later source-journal/tracking receipt, rather than relabelling an old artifact.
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

### December 10 redesign release

Source `1a255000f8a05d6208cfa5da34967d8c68d8ab9a` passed
[run 48378667716](https://github.com/Zanark/SpillTheMarketTea/actions/runs/48378667716).
The prepared job passed 118 backend cases/format and 55 browser cases; the separate
no-API artifact passed 10 browser-RSS cases. Deployment 8419588957 returned
`success` at the public URL. Eight anonymous routes, all thirty font hashes
(151,708 bytes) and all thirty license files matched canonical Git bytes.
Windows checkout text line endings are not the deployed Git blob identity.

Fresh 1440px and 390px touch-enabled Edge contexts imported one actual 49,405-byte
BusinessLine Economy feed and displayed 40 admitted stories. Source-title identity,
all modes/menu destinations, default-off 3D, outside settings dismissal with
preserved search/Escape focus and Saved/reload passed without page errors,
loopback API requests or page overflow. Both actual renders were inspected
privately; publisher story screenshots/XML are not bundled in this repository.
This is emulated-phone/browser evidence, not physical-device acceptance.

To use the manual alternative, open **Browser RSS sources & XML import**, wait
for pending source requests to finish, save the original reviewed feed yourself,
select that same feed and import its XML. A single import is bounded to 1MB;
tab-scoped storage is bounded to 2MB. Import during an active request explicitly
asks the reader to wait. Direct requests to all eleven feeds remained unavailable
in these actual browsers. Successful personal import is not automatic CORS
access, authenticated publisher origin or permission to redistribute the feed.

The preceding run 48373750614 failed two visual checks and published nothing.
Narrow fallback-font badge fit and real transition-midpoint sampling corrected
those checks without numerical tolerances or skipped gates. Its dependency
download took 10m44s, so verification/static ceilings are now bounded to 30/20 minutes.
The corrected successful run remains the application release identity even if
a later docs-only main commit records this receipt.

## Failure and recovery boundaries

Keep old/invented observations out of failed refreshes. Wait through the visible
one-minute cooldown and manually retry after a source failure. If source/schema
or licensing changes, disable that feed rather than weaken validation. Preserve
source receipt, rejected-row evidence and actual error logs.

After the owner's +30-minute correction, the active-work review cadence is
every 60 minutes for architecture/design, 75 minutes for documentation and 45 minutes
for Verona when available. This is not a claim that a scheduler is active.
These build-scoped schedules
must stop when the build pauses. Private context, narration membership and
credentials remain outside public Git/Pages. Local Verona narration must be
checked by its terminal playback result; an open face or queued utterance is
not completion, and completion is not proof that the user heard or approved it.

## Prepared Tea on Pages: publication preflight

The `sync-market-tea` project skill uses `open-market-tea` for the local edition
and `node tools\compare-public-tea.mjs` for a read-only comparison. The checker
walks the deployed Brief's default All feeds queue in a fresh browser and
compares it with the loopback story API. It matches by exact publisher URL,
then compares the displayed title and bounded excerpt before classifying a
local Tea/ELI5 draft as available. An upstream refusal or change can affect what
is visible in that snapshot. The checker outputs counts and links, not source
text, model drafts or a deployable artifact.

The public release starts with an empty overlay. `--review` writes a private
candidate list; `--stage public-tea-approved.json` rechecks the deployed
Brief and emits only entries approved by exact digest. The public bundle
contains URLs, publication/generation times, source hashes and original
write-ups, not copied RSS, evidence quotations or local archives. Publish
through the normal `main` verification workflow and verify the live site.

The browser joins on URL, publication time and SHA-256 of URL/title/excerpt.
It preserves ordinary RSS if the overlay is absent, changed, expired or
unapproved, and won't attach overlays to personal XML or retained stories.
The publication window is bounded by the existing 72-hour RSS window; the
footprint of a published Git blob remains public after the reader stops
displaying it. No model or local API runs on Pages.
