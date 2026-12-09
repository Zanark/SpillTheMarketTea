# The Market Tea

**Finance is complicated. The tea isn't.**

![The original newspaper masthead with lowercase tea cycling through handwritten styles](docs/images/showcase/01-newspaper.gif)

**[Open the browser edition](https://zanark.github.io/SpillTheMarketTea/)** ·
[The engineering book](docs/README.md) ·
[What's being built](TODO/00_INDEX.todo)

Indian business, economy and markets, with a newspaper soul and less jargon.
The local edition prepares **Spill the Tea**, **Explain Like I'm Five** and
**Investor Mode** before you open a story. The static edition is a browser-only
RSS reader: no local server, inference account or hidden proxy.

*Real interface recordings, December 10, 2026. The clips show our original
artwork, educational notes and actual unavailable-source states. No fictional
headlines or publisher stories were added for the demo. Six loops, about 1.7MB
combined.*

## A newspaper that changes its handwriting

Thirty licensed, self-hosted cursive styles. Two per second. Only `tea` changes;
the newspaper name stays put. Pause the lettering in the menu, or let your
reduced-motion preference stop it.

## Day desk. Night desk.

![The sun and moon orbit while the actual Learn page fades between light and dark themes](docs/images/showcase/02-day-night.gif)

*A sun/moon control, a gradual palette change and the same reading layout.
Reduced motion switches immediately.*

## Less chrome. Every destination.

![The desktop burger opens all six destinations and toggles the optional 3D preference on and off](docs/images/showcase/03-every-destination.gif)

*The Brief, Markets, Companies, Economy, Learn and Saved stay reachable.
Reading preferences have their own rows. The optional 3D view is off by default;
this clip shows its switch, not a populated story carousel.*

## Less jargon. More clarity.

![Original inflation and interest-rate lessons expand and collapse on the Learn page](docs/images/showcase/04-less-jargon.gif)

*Original educational explainers, deeper context and primary references.
These are learning notes, not claims about today's market.*

## No source? No fiction.

![The actual browser RSS panel discloses failed direct requests and reveals the personal XML-file import controls](docs/images/showcase/05-honest-sources.gif)

*Eleven reviewed Mint and BusinessLine channels, explicit per-feed errors and
personal XML import. Direct fetches failed in this capture browser; a working
server download does not prove browser CORS access. Nothing invented fills
the gap, and publisher snapshots are not bundled in the website.*

## The pocket edition

<p align="center">
  <img src="docs/images/showcase/06-pocket-edition.gif" width="390" alt="The actual 390px touch-enabled interface opens its menu, visits an empty Saved shelf and returns to an expanded Learn lesson">
</p>

*The same destinations on a phone-sized screen, with native scrolling and
bottom reading shortcuts. Recorded in touch-enabled desktop Edge emulation,
not presented as physical-device testing.*

## Open your own edition

**No installation:** [try GitHub Pages](https://zanark.github.io/SpillTheMarketTea/).
For feeds blocked by browser networking, open **Browser RSS sources & XML
import**, wait for pending requests to finish, choose the reviewed feed and
import your own saved XML. Imported origin is disclosed, not authenticated.

**Frontend from your checkout:**

```powershell
npm ci
npm run dev
```

Open **http://127.0.0.1:3100/**. Do not start a second server on an occupied port.
The existing live development preview is **http://127.0.0.1:3101/**.
Local prepared Tea needs the separately configured .NET/Copilot backend;
the browser-only edition does not. No licensed prices, personalized advice,
broker orders or guaranteed real-time wire.

<details>
<summary><strong>Local setup, prepared stories and the data boundaries</strong></summary>

## Run locally

The running review lane uses separate source and Next development output:

```powershell
Set-Location C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-candidate
npm run dev:review
```

In a separate terminal, start the Copilot-backed API if port5100 is not already
owned:

```powershell
.\tools\start-local-api.ps1 -MaxPreparations 6 -BatchSize 4
```

This requires installed standalone Copilot CLI and an existing signed-in account.
The helper uses an ignored isolated profile and the OS keychain; it does not
copy credentials or change global sign-ins. Generation runs remotely and uses
your Copilot quota. The command above reuses the current durable six-call
allowance, already fully consumed: it buys no new inference. A restart does
not reset it. First-time initialization requires explicit reconciliation of
previous usage; follow [the batch operations contract](docs/chapters/08-grounded-ai-and-native-host.md#83-identity-concurrency-and-failure),
not deletion of the budget file. The ceiling counts invocations, not tokens,
billing or daily/account-wide usage. Tea/ELI5 and independent market analysis
share one serialized allowance. Atomic input/output files support bounded
multi-story processing, independent validation/publication and restart reuse.
Preparation remains explicitly paused per the owner's no-new-calls decision;
completed results remain readable.
**Local models are parked:** the owned llama.cpp installation and Qwen weights
were removed. Do not download/start them; their source helper is historical.

Open **http://127.0.0.1:3101/**. Do not start a second server if this URL already
responds. This is the URL kept current while development continues; the original
desk remains separately available on port 3100. Each origin has its own local
bookmarks/theme. The preview requests the actual provider, never test records.

For the original main-checkout lane:

```powershell
Set-Location C:\devdesk\homedesk\SpillTheMarketTea
npm ci
npm run dev
```

Open `http://127.0.0.1:3100`. See the [operations chapter](docs/chapters/04-operations-and-delivery.md)
for the optional .NET API, production export and verification commands.

The local slice includes actual Mint and BusinessLine RSS headlines and brief publisher excerpts,
publication/observation receipts, swipe reading, source-limited editorial briefings,
search/topics, saved URLs, a bounded local story archive and light/dark themes.
The Brief opens directly on the story with a simple **Refresh** button. Its
**Previous story** button sits outside the card, beside a visible current/total
count. Revisit passed stories repeatedly, including from the end of the response;
Next and Save retain their right/left directions with short carousel transitions.
An optional **3D view** in the burger uses a common rotating finite arc of real
neighboring stories. It is off by default and remembers the reader's choice.
Reduced motion switches immediately. History and count belong to the current
prepared response and selected filters, not a permanent browsing archive.
The wider desktop card keeps comfortable text and paragraph spacing. Its height
is consistent across stories at each viewport size, with longer content scrolling
inside a keyboard-focusable reading pane. The scrollbar itself is hidden,
while native wheel, touch and keyboard scrolling remain available. Tall windows
use the available height instead of stopping at a fixed maximum, retaining
bottom breathing room below the actions.
Next/Save/Undo stay below the card instead of jumping with story length.
Tea stays complete and every newly opened/revisited story starts at the top. The
writer now gives **Spill the Tea its own personality**: funny Gen-Z storytelling,
everyday analogies, natural emojis and connected paragraphs, not an analyst
checklist with slang added. Shareholder notes and research questions belong in
Investor Mode. Normal stories target 250-350 words; thin RSS inputs stay shorter
rather than gaining invented facts. The HPE correction preserves the difference
between expanding a compute portfolio and merely evaluating networking.

Every newly prepared story also requires its own **Explain Like I'm Five**
version: two or three short, source-anchored paragraphs explaining the actual
event, difficult words and any helpful everyday comparison. It is generated
alongside Tea, not replaced by a generic game analogy when a keyword rule misses.
Both versions are ready before the card enters the local feed.

**Market analysis is no longer limited to named stocks.** A separate backend
Copilot pass can propose direct or indirect NSE-equity exposure through competition,
suppliers, demand and other channels. Proposed identities are checked against the
official NSE equity directory. Square directional badges lead to the mechanism,
necessary conditions and countercase in Investor Mode. An NSE identity check does
not verify economic exposure: company-business context remains labelled unverified
AI background, and indirect effects are low-confidence hypotheses, not contracts,
observed price moves or recommendations. Analysis failures do not hide completed
Tea/ELI5. An empty result or badge row never proves no market impact.
Prepared results use the new prompt identity; old analyst-style entries are not
silently reused. This is source-limited AI interpretation, not verified reporting
or a claim that every future story will meet the owner's tone standard. The
filter icon opens search, topics and **RSS feed**: **All feeds** by default,
or one of eleven reviewed channels from the two publishers. The latest additions
are Mint Money, Industry, Technology, AI and News, alongside the existing
Mint/BusinessLine Markets, Companies and Economy feeds.
The choice persists across reloads and applies to current-news sections.
All destinations, market controls and source information remain in the icon
menu; per-story evidence is in **Investor Mode → Show me the receipts**. The light/dark
control is directly on the navbar, with a Career OS-inspired sunrise/sunset
orbit and smooth palette fade. Reduced motion switches instantly.
**India is the default target market.** The site-wide selector remembers the
choice from the menu; US mode shows **Coming soon** on every destination, not relabelled Indian
content. Indian-market references are conservatively matched in headline/excerpt
metadata; this is not complete coverage or **a guaranteed real-time news wire**.
Both publishers offer RSS for personal, noncommercial newsreader use. See the
[reviewed feed catalogue and research decisions](docs/chapters/06-rss-sources.md);
this is not clearance to publish their feed content.
Market prices remain unavailable without entitlement.

### Browser-only RSS edition

The new static build has no local API, Copilot account or hidden proxy. It tries
the eleven configured publisher feeds directly, validates bounded XML locally,
and shows ordinary RSS stories with deterministic educational context, not
pretend prepared Tea. Source, publication/observation times and per-feed
failures stay visible. Missing or malformed data is not replaced.

All eleven direct fetches failed in the actual Pages-origin browser probe.
Working server downloads do not establish browser cross-origin access. The
explicit fallback is a personal XML-file import mapped to a selected feed,
parsed in the browser and retained only in the current tab's session storage
when available. Imported provenance is disclosed; choosing a feed does not
authenticate a file's publisher. No publisher snapshots are shipped in the
site, and automatic coverage of every feed is not promised.

The published edition was checked with an actual personal BusinessLine Economy
XML file: forty admitted stories, all three reading modes, saves/reload and
outside settings dismissal in fresh desktop and touch-enabled mobile browsers.
Wait for the initial requests to finish before importing. This is one verified
file/channel, not successful automatic access to all eleven feeds.

**Real observations only.** No fictional news or market prices. A source outage
stays visible. Latest-published, delayed, historical and real-time are different
states; access to a public page is not a redistribution license.

The owner's later storytelling correction permits a server-side AI writer.
**The current direction is Copilot-backed preparation before publication**,
not making a reader wait for inference. The new backend worker publishes only
completed, contract-validated Tea and embeds it in the news response. Browser
rendering no longer starts generation. The December9 Copilot run prepared six
actual stories with zero failures, then paused at its six-attempt review budget.
An unintercepted browser opened and advanced completed Tea without writer
requests; original excerpts and remote-Copilot receipts were checked at320px.
This establishes local delivery, not broad factual reliability or acceptance
of the writing voice. Earlier native-model findings are history, not the current runtime.
Failures remain explicit instead of substituting the rejected hook-plus-excerpt.
The implemented writer requires independent Tea and story-specific ELI5, bounded
quote anchors and four separate Investor notes. Reported-mention matching covers
a reviewed subset of17NSE equities and two benchmark indices, including
ETERNAL, SENSEX and NIFTY50 (displayed as NIFTY). This is not a complete market
directory. Square, softly glowing badges lead Brief, list, saved and detail
views, with a solid direction arrow after the name. An explicit source-reported
rise/fall takes precedence over a conditional AI interpretation; neither is a
live quote or guaranteed forecast. Grey is unclear/not assessed. No match means
no badge, and the Brief's reserved header track does not change height.
**ELI5** explains the actual event in two or three simple, source-anchored
paragraphs; any everyday analogy must return to the story, not replace it.
**Investor Mode** contains the deeper context, original report/excerpt, missing
information, related references and RSS/version receipts. Home keeps ELI5 and
Investor Mode collapsed until requested; detail has keyboard-operable tabs.
A Fed preview is never upgraded to a confirmed decision.
[Editorial engine and evidence gates](docs/chapters/07-editorial-engine.md).
[Copilot preparation, parked native research and standalone .NET packaging](docs/chapters/08-grounded-ai-and-native-host.md).

For a local standalone package, `tools\build-native.ps1` builds an isolated
source snapshot and places the prebuilt UI in the published API's `wwwroot`.
The resulting app runs with .NET 10 without a Node development server.
It does not include or download a model, start services or grant public RSS
redistribution rights. Keep the existing review app running separately.

</details>

## Behind the brew

- [Engineering book and research](docs/README.md)
- [Numbered workstreams](TODO/00_INDEX.todo)
- [Development journal](docs/development-journal.md)
- [GitHub Project](https://github.com/users/Zanark/projects/18)
- [Tracking contract](docs/github-tracking.md)

The supplied handbook is the design input, not a claim of completed features.
Public real-time prices remain gated on licensed display/redistribution rights.
StonksSniper's personal-research daily data is not reused as a public live feed.

[Verified application release](https://github.com/Zanark/SpillTheMarketTea/actions/runs/48378667716)
from `1a25500` · [GIF source and byte manifest](docs/images/showcase/manifest.json) ·
[Design and qualification contract](docs/chapters/05-swipe-reader-and-editorial-design.md)

<details>
<summary>How the first published desk looked</summary>

![The first published desktop desk with an actual source failure](docs/images/prototype-desktop.png)

*December 8, 2026, historical desktop interface. The source request actually
failed; there is no replacement news. This is not the current redesign.*

![The first published mobile desk with the same explicit data gaps](docs/images/prototype-mobile.png)

*The historical 390px interface, preserved for the development story rather
than presented as the current product.*

</details>
