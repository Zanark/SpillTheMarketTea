# The Market Tea

**Finance is complicated. The tea isn't.**

An Indian business, economy and markets reading app, starting local with an
educational GitHub Pages frontend. Product implementation is in progress.

**Public prototype:** https://zanark.github.io/SpillTheMarketTea/

**Live local redesign:** http://127.0.0.1:3101/ — the active development preview,
with automatic updates as source changes. The single-story reader and compact
feature-preserving navigation are implemented in the `design/swipe-reader`
candidate, not yet published to Pages. [Design and qualification contract](docs/chapters/05-swipe-reader-and-editorial-design.md).
The images below show the first published desk, not the local redesign.

![Published desktop prototype showing an actual source failure, not substitute news](docs/images/prototype-desktop.png)

*First published desktop view, December 8, 2026. The actual browser source request
failed; the news desk stays empty and unentitled prices remain unavailable.*

<details>
<summary>Mobile view</summary>

![Published 390px mobile prototype with explicit source and entitlement gaps](docs/images/prototype-mobile.png)

*The same actual-source failure at 390px, with contained navigation and stacked
reading panels. This is not a screenshot of successful live-data retrieval.*

</details>

## Run locally

The running review lane uses separate source and Next development output:

```powershell
Set-Location C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-candidate
npm run dev:review
```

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

The first slice includes six destinations, three clearly disclosed related-concept
modes, search/topic filters, local saved links and light/dark themes. Actual news
metadata is requested from GDELT; this is **not a guaranteed real-time news wire**.
The live provider has returned HTTP 429 in qualification, so the app may correctly
show no news. Market prices intentionally remain unavailable without entitlement.

**Real observations only.** No fictional news or market prices. A source outage
stays visible. Latest-published, delayed, historical and real-time are different
states; access to a public page is not a redistribution license.

The product runtime uses no generative AI. Explanations must preserve evidence,
disclose what is unknown and never invent a story's causes or investment outlook.

- [Engineering book and research](docs/README.md)
- [Numbered workstreams](TODO/00_INDEX.todo)
- [Development journal](docs/development-journal.md)
- [GitHub Project](https://github.com/users/Zanark/projects/18)
- [Tracking contract](docs/github-tracking.md)

The supplied handbook is the design input, not a claim of completed features.
Public real-time prices remain gated on licensed display/redistribution rights.
StonksSniper's personal-research daily data is not reused as a public live feed.
