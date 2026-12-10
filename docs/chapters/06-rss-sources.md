# 6. RSS sources: useful coverage without invented news

> Researched December8 and expanded/observed through December10, 2026. This is a personal,
> noncommercial local newsreader, not a licensed public aggregation service.
> A working endpoint establishes transport access, not redistribution rights
> or a guaranteed real-time wire. Publisher permissions can change.

## 6.1 What is enabled, and why

The owner asked for more RSS choices, all enabled feeds by default, and a
quiet Brief. Two publishers have both an official feed directory offering
personal/noncommercial newsreader use and current, directly observed XML.
The app fetches only their offered metadata/short excerpts and links to the
originals. It does not retrieve full reports or paywalled bodies. The
December10 image-reference extension below lets the browser display an image
explicitly offered in the same RSS item, directly from its publisher.

| Enabled feed | Direct official URL |
| --- | --- |
| Mint Markets | https://www.livemint.com/rss/markets |
| Mint Companies | https://www.livemint.com/rss/companies |
| Mint Economy | https://www.livemint.com/rss/economy |
| BusinessLine Markets | https://www.thehindubusinessline.com/markets/feeder/default.rss |
| BusinessLine Companies | https://www.thehindubusinessline.com/companies/feeder/default.rss |
| BusinessLine Economy | https://www.thehindubusinessline.com/economy/feeder/default.rss |
| Mint Money | https://www.livemint.com/rss/money |
| Mint Industry | https://www.livemint.com/rss/industry |
| Mint Technology | https://www.livemint.com/rss/technology |
| Mint AI | https://www.livemint.com/rss/AI |
| Mint News | https://www.livemint.com/rss/news |

Primary directories and usage evidence:

- [Mint RSS](https://www.livemint.com/rss): offered feeds and personal,
  noncommercial newsreader terms. These were checked before the original
  local adapter was enabled.
- [BusinessLine RSS](https://www.thehindubusinessline.com/rssfeeds/):
  explicitly offers personal/noncommercial feeds containing published headlines,
  summaries and links to full reports. Its official directory lists the three
  enabled section URLs above. Do not generalize this permission to a public
  or commercial service.

Mint adds business/markets coverage and BusinessLine adds an independent
publisher's reporting. The December9 additions broaden personal-finance,
industry, technology, AI and general-news inputs without adding an unreviewed
publisher. These are five additional channels, not five additional publishers.
Mint News was previously accepted only for legacy archive provenance; it is now
also fetched and selectable. Its original URL remains valid for saved stories.
Publisher/channel scope is still not proof every item concerns Indian markets:
the existing conservative Indian-reference rule runs before inclusion.

### December10 image-use review: references are not a photo archive

The owner asked for the original article's images, arranged around the existing
text. Both official directories above were reread on December10. Mint restricts
its feeds to individuals' personal, noncommercial newsreader use; BusinessLine
also offers personal/noncommercial feeds. These are not an independent photo
license, commercial aggregation permission or clearance to copy a report's
complete gallery. We retain that existing personal-reader scope, not a new
redistribution entitlement.

A bounded direct inspection of the existing Mint News and BusinessLine Companies
feeds found `media:content` with `medium="image"`, width/height and a story-specific
image URL. Mint currently offers `/lm-img/` on `www.livemint.com`; BusinessLine
offers `/public/` on `bl-i.thgim.com`. A separate actual Mint News conversion
preserved its photo as an Atom `link rel="enclosure" type="image/jpeg"`. This is
transport/schema evidence from those samples, not proof every feed/story has
imagery or that the converter retained every image.

The implementation stores only that same-item URL and any supplied bounded
caption/credit. The API never fetches the image bytes. The browser requests
the exact offered image directly, without a referrer or optimization proxy,
and links back to the original report. No photo is downloaded into the
repository, embedded into an export, copied into a public screenshot/GIF, or
turned into a new factual evidence field. The publisher or photographer retains
its rights; "Via Mint RSS" identifies delivery, not ownership.

Only the matching publisher's exact host/path and JPEG/PNG/WebP/AVIF references
are accepted. Foreign hosts, credentials, nondefault ports, HTTP, SVG and
misleading publisher lookalikes are withheld explicitly without discarding the
actual story. Publisher HTML remains escaped text: `img` tags hidden in a
description are not extracted or executed. Missing images have no invented
replacement. Failed remote images retain their reserved frame and original
report link; a hotlink refusal is not bypassed through another service.

This does not scrape article galleries, recover photographs absent from an old
archive, authenticate imported XML or establish additional photography rights.
Public/commercial aggregation or copying any image requires a separate rights
review and permission. No additional feed or image provider has been enabled.

## 6.2 Other candidates and the evidence boundary

**Later December9 catalogue check supersedes individual historical403 results
below:** Mint's current official directory offered16 endpoints,13 with an item
inside72hours. BusinessLine offered70,39 current by that same criterion.
All86 returned supported RSS XML in the bounded server-side catalogue probe.
Mint Economy works but is not listed on the current Mint directory; do not
describe it as a currently directory-listed link. The older403 samples remain
history, not proof of permanent blocking or permission to bypass restrictions.

Five other current feeds were directly verified: CNBC-TV18 Markets and
[Economy](https://www.cnbctv18.com/commonfeeds/v1/cne/rss/economy.xml),
The Hindu Business (`https://www.thehindu.com/business/feeder/default.rss`),
Indian Express Business (`https://indianexpress.com/section/business/feed/`)
and Hindustan Times Business
(`https://www.hindustantimes.com/feeds/rss/business/rssfeed.xml`).
Hindustan Times Your Money returned valid but empty RSS. The separate Economy
probe returned HTTP200,200 RSS rows and a December9 publication at22:19:04+05:30;
its full72-hour item count was not calculated. These are five verified
candidate feeds, not five newly enabled sources. Indian Express/HT describe
personal/noncommercial use; complete reuse review for additional publishers
remains open. None was silently added to the eleven-source allowlist.

The [complete dated URL catalogue](../research/rss-feed-catalogue-2026-12-09.csv)
contains92 endpoints: the16 Mint and70 BusinessLine directory offers plus six
other candidates, one of which is the empty HT Your Money feed. It publishes
URLs and transport/count/date receipts, not headlines or article bodies.
Blank counts are unknown, not zero. This is every offer found on those
directory snapshots, not proof that no additional unlisted endpoint exists.

**Browser access is a separate gate:** from the actual Pages origin, direct
browser fetches of all eleven enabled feeds failed with `TypeError: Failed to
fetch`. This proves that browser could not read them, not an upstream HTTP
status or that those feeds do not exist. The initial static mode displayed those
failures and offered browser XML-file import. Section6.5 supersedes its
manual-only transport with a disclosed, validated conversion service; it still
does not use opaque `no-cors` responses, a local API dependency or bundled news.

| Candidate | Direct research result | Decision for this slice |
| --- | --- | --- |
| Economic Times | [Official RSS page](https://economictimes.indiatimes.com/rss.cms) includes restrictions on aggregation/hosting/distribution without express consent; earlier direct XML access worked. | Not enabled: technical access does not settle permission for this implementation. |
| CNBC-TV18 | [Official directory](https://www.cnbctv18.com/rss/) lists section feeds; [Markets XML](https://www.cnbctv18.com/commonfeeds/v1/cne/rss/market.xml) returned HTTP200, 200 rows, about221KB and a current December8 publication in the bounded probe. | Promising candidate, not enabled: directory/access alone do not establish reviewed reuse terms. |
| Financial Express | Official `/rss-feeds/` and `/feed/` requests returned403 in this environment. A third-party directory is not permission evidence. | Not enabled; no access bypass, user-agent rotation or substitute scraper. |
| Business Standard | Earlier direct feed probe returned403. | Not enabled; do not infer global unavailability or evade the response. |
| Moneycontrol | Earlier candidate XML contained a 2024 publication sample. | Not enabled as current news; never repair or relabel its dates. |
| Google News | Earlier sample was indirect and older, rather than a clear direct-publisher feed. | Not selected over offered first-party feeds. No implication of publisher-content rights. |
| Zee Business | The tested `/rss` page did not return a usable feed directory/XML. | Not enabled; no claim that all of the publisher's possible feeds are unavailable. |
| RBI | The tested `Scripts/BS_ViewRss.aspx` path redirected to an official file-not-found page. | No verified RSS endpoint was selected. RBI remains a primary concept/policy reference, not a fabricated live channel. |
| BusinessLine Money & Banking, Commodities and Info-tech | Offered in its official directory, but all three proposed additional endpoints returned403 in the December9 direct probe. | Not enabled; no access bypass or user-agent rotation. Existing working BusinessLine channels remain unchanged. |
| Mint Insurance | Officially offered XML returned200, but its first sampled item was dated December4, outside the unchanged72-hour admission window on December9. | Not selected for this current-coverage expansion; dates were not repaired or relabelled. |

These are dated, environment-specific observations, not a permanent source
ranking. Revisit an excluded publisher only with a verified official endpoint,
appropriate terms and current transport evidence. No arbitrary feed-URL input
or server-side proxy is exposed to the reader.

## 6.3 Reader selection and cross-listed stories

Open the Brief's filter icon, then **RSS feed**. **All feeds** is the default.
Choose one channel to filter the already retrieved response. Search and topic
filters compose with this selection. The browser remembers it beside the market,
theme and saved URLs; old preferences without this field still default to all.
An empty channel remains empty rather than falling back to another source.
Changing channel resets the response-local swipe queue, not saved links.
The selection also applies to current-news section lists; explicit saved-detail
lookup may still reopen the original archived story.

All eleven fixed channels are requested together, subject to the existing shared
one-minute cache. Selection is a display filter, not an additional provider
request or promise of exhaustive historical search. Failed-channel receipts
remain explicit; the chooser marks an unavailable channel. Failure is never
replaced with test data.

```mermaid
flowchart TD
  A[Eleven fixed offered publisher feeds] --> B[Bounded parallel fetch and strict XML parsing]
  B --> C[Validate publisher host, date and freshness]
  C --> D[Conservative Indian-market inclusion]
  D --> E[Group by canonical exact source URL]
  E --> F[One story plus every originating feed URL]
  F --> G[Newest publication first, maximum 200 stories]
  G --> H[Persist original record and return evidence]
  H --> I[Browser validates publisher and feed provenance]
  I --> J[All feeds or selected-channel membership]
  J --> K[Search/topic filter and response-local swipe queue]
```

Simple URL deduplication originally kept only the first channel. That would
make a Companies story disappear when it was first encountered in Markets.
`SourceArticle.FeedUrls` now retains the complete observed channel membership.
`FeedUrl` remains the representative source link for compatibility. Different
publishers' different URLs are not fuzzily merged just because headlines match.
The selected record's excerpt is still that representative publisher evidence,
not a per-channel synthesis.

The frontend checks each publisher host against its known feed, rejects unknown
or cross-publisher memberships, and preserves legacy Mint archive provenance.
The catalogue is duplicated deliberately across the .NET source adapter and
TypeScript boundary: additions require both allowlists, rights review and tests,
not an unreviewed dynamic client URL. A database-backed rights registry is a
future workstream, not a reason to introduce an unrestricted feed proxy now.

Expansion does not remove ingestion or inference bounds. Each channel retains
its eight-second deadline,1MB limit and250-row ceiling; the combined response
still returns at most200 distinct eligible stories. At eleven fixed channels
the worst-case input is bounded by11MB and2,750 inspected rows before validation
and deduplication. No unbounded catalogue or per-selection request is introduced.
More recent inputs can displace an older already-prepared story from that
current200-story window; its original archived record is not deleted.

Only complete, source-grounded Tea and ELI5 qualify a card for publication.
Consequently an available new feed can initially have no prepared cards.
The chooser never substitutes another channel or displays raw inputs as
finished explanations. Copilot preparation and stock analysis share the
reviewed actual-call ceiling; source polling continues after it pauses.

## 6.4 Actual observations versus test evidence

### December10: automatic conversion and the actual public reader

The owner asked for automatic static RSS, including another publisher or a
legitimate workaround rather than leaving Mint unavailable. Direct browser
access also worked for CNBC-TV18 Markets/Economy and CNBC, but transport success
did not complete their reuse review. They remain disabled. The narrower change
retains the eleven existing source identities and personal-newsreader scope.

At03:51IST, an unintercepted Edge page on the actual `zanark.github.io` origin
requested all eleven exact rss2json Atom URLs. Each returned HTTP200, ten
entries, matching feed/self identities and matching original-publisher article
hosts. This is converter access, not successful direct publisher access.
Ten Mint Markets article URLs matched the separately obtained original feed;
their titles and publication instants matched exactly. An attempted equivalent
BusinessLine original-feed comparison returned403 and was stopped, not bypassed
or counted as a pass.

The isolated production export then used its real automatic path at1440px and
390px touch-enabled widths: eleven converted sources, zero unavailable sources
and54 distinct admitted stories. Ten channels had an admitted story; Mint AI
had none under the unchanged India/date rules. All twelve picker choices,
Tea/ELI5/Investor, original receipts, Save/reload and theme worked without an API
or writer request. Navigation/reload made no additional converter request inside
the five-minute tab window. Both actual renders were inspected privately.
Publisher XML, titles and captures were not added to the public repository.
Source `c5c53b23e21f9c00f62166e98f2c3d5021024eaa` then passed
[run48421567608](https://github.com/Zanark/SpillTheMarketTea/actions/runs/48421567608):
131 backend cases/formatting,62 frontend units/lint/types,55 prepared-reader
and13 browser-RSS cases. Deployment8425015172 read back success at the actual
Pages URL. Fresh public1440px/390px browsers repeated the automatic eleven-feed
path,54-story observation, all choices/modes/receipts/save/reload/theme and
eleven-only converter requests across navigation, without page errors or a local
API. Eight public routes returned200 and About contained the new disclosure.
Both target renders were inspected privately. The still-running local reader
also passed its actual separate-browser regression at both widths with196
current prepared cards and unchanged exhausted six-call receipt. The198 frozen
accepted stories remain the earlier archived edition, not a current-feed count.

### December 10: hosted personal-file reading

The redesigned browser-only Pages artifact is published from `1a25500`,
run 48378667716/deployment 8419588957. A real 49,405-byte BusinessLine Economy RSS
download was imported privately through the anonymous site's normal file picker.
Fresh 1440px and 390px touch-enabled browsers each admitted 40 stories, matched the
displayed title to the actual XML, navigated all reading modes and preserved a
save across navigation/reload. Both renders were inspected privately; no
publisher XML or story screenshot was included in the public artifact.

All eleven direct publisher requests still reported unavailable in those
contexts. The first early import explicitly asked the reader to wait for active
requests; after those requests finished, the normal import succeeded. The result
qualifies one actual personal feed file, not every publisher payload or automatic
access. It does not authenticate a user-selected file's publisher, expand rights
or represent RSS-derived context as prepared AI Tea. No local API request,
hidden proxy, page error or new inference was involved.

### December9: five additional channels

The five chosen endpoints each returned200 and35 XML items in bounded direct
probes. First sampled publisher dates were December9 for all five; individual
rows still pass the normal72-hour and Indian-reference checks. The Mint RSS
directory and its personal/noncommercial terms were revisited before enabling
the additions. The uppercase `AI` path is the officially offered endpoint.
XML access does not enlarge those rights or make every fetched item current,
Indian-scoped or ready to read.

An isolated backend build passed14 RSS/archive cases and formatting;31
frontend news-parser cases, lint/types and the channel-selection browser
regression passed. The browser fixture checks each new choice, complete
cross-listed membership, empty-channel behavior and persistence. Those
synthetic inputs stay inside automated tests.

After the controlled owned-API switch, the actual19:35 IST compiled-adapter
receipt reported all eleven channels available,161 out-of-scope rows,54
invalid/old exclusions and the unchanged200 eligible-story cap. One compatible
cached card was initially ready and199 stories awaited preparation. This is
a dated source/readiness observation, not a claim that eleven full channels
are already readable or that200 means exhaustive coverage.

The subsequent unintercepted disposable-browser check found all five new
choices beside All feeds and the original six, with matching successful
receipts. It verified a prepared Money story against its canonical original
link, honest empty states for the other four new choices, and News selection
surviving reload. No browser POST or page error occurred. At that19:38 IST
snapshot four cards were ready,195 pending and one attempt recorded the shared
six-call limit. Preparation/analysis are now paused at that reviewed ceiling;
source refresh and compatible cached reading continue. This is not a promise
that queued stories will finish without another reviewed allowance.

### Earlier December8: six-channel milestone

The initial BusinessLine probes returned60 rows each, roughly48–50KB, with
current December8 publisher dates. The first combined local API receipt
returned151 distinct Indian-scoped stories,30 invalid/old row exclusions and90
out-of-scope feed rows; all six feeds reported available. Individual channel
memberships were27/17/2 for Mint and46/36/37 for BusinessLine. Membership counts
overlap and therefore must not be added as distinct story counts.

A separate, unintercepted disposable Edge context selected every channel and
checked the displayed story's source URL against that receipt. It exercised
actual Save → Saved → reload → detail and320px containment, with no page errors.
Desktop/mobile and open-filter captures were inspected privately. These are
actual provider observations, not a fixed feed-size expectation or human design
acceptance. Real publisher screenshots are not included in the public repository.

The first live-check harness compared rendered headline text byte-for-byte.
A later direct comparison of the same source URL confirmed repeated publisher
spaces collapsed in rendered text, making that equality unsuitable.
The successful check uses canonical source-URL identity and awaits the selected
record. A separate intermediate diagnostic did not qualify channel membership;
it is not counted as a pass. Browser transport fixtures independently cover
cross-listed membership, persistence through save/reload and empty-channel
behavior; no fixture enters the running preview or its archive.

Gates for that earlier milestone:39 backend cases and formatting;24 frontend
unit cases, lint/types;17 development-browser cases, with the production-only
case explicitly skipped. Physical-device gestures, Safari, screen readers,
licensed market prices, public feed redistribution and human acceptance remain
separate gates. The active URL stays http://127.0.0.1:3101/; no new static
deployment is part of this source expansion.

## 6.5 A transport fallback must not become a provenance fallback

**Question:** if the browser cannot read an offered public feed, can static
hosting still provide useful personal reading without a hidden backend?
Here the browser tries the original endpoint, then one named public conversion
service for that same allowlisted URL. It never searches for a replacement
story, repairs a source date, changes identity or scrapes a paywall.

```mermaid
flowchart TD
  A[Exact reviewed RSS URL] --> B{Recent validated converted tab copy?}
  B -->|Yes| C[Reuse original observation; label stored]
  B -->|No| D[Direct credential-free browser request]
  D -->|Valid RSS| E[Direct source receipt]
  D -->|Browser network failure or own timeout| F[rss2json cached Atom for same feed]
  D -->|HTTP refusal or invalid content| G[Explicit unavailable receipt]
  F --> H{Feed identity, publisher, dates and safe text valid?}
  H -->|Yes| I[Converted source receipt; preserve direct error]
  H -->|No or service failure| G
  C --> J[India filter, exact-URL union, newest-first bounded reader]
  E --> J
  I --> J
```

The selected endpoint is `https://api.rss2json.com/v1/api.json` with only
`rss_url` and `format=xml`. Its [documentation](https://rss2json.com/docs)
describes optional authentication and Atom output; the unauthenticated default
returns ten entries. No key, account, custom count, subscription or proxy server
is provisioned. The [terms](https://rss2json.com/terms),
[privacy policy](https://rss2json.com/privacy-policy) and
[request-limit explanation](https://rss2json.com/plans) were reviewed December10.
The service caches publisher feeds, sees the feed URL/IP and ordinary request
metadata, and does not grant publisher-content rights. Requests omit cookies,
credentials and referrers; saves, local archives and private files are not sent.
Existing Mint/BusinessLine personal/noncommercial RSS terms still bound use.
This is not commercial redistribution clearance, guaranteed availability or
authentication of a converter's account of the publisher.

Only the `rss2json` input profile accepts Atom. Its root ID and exactly one
self link must equal the constructed converter URL. Each entry needs a unique
alternate article link on the correct publisher host and an explicit-zone
publication instant. `updated` is not substituted for `published`. Original
calendar,72-hour,1MB/250-row, plain-text and India checks still apply; enclosure
images and embedded HTML never execute. Imports remain a distinct unauthenticated
RSS-file profile. No article payload enters the static build.

Four source operations run concurrently. Direct and converter deadlines are
four/eight seconds, with a45-second browser-only parent budget; the local API's
20-second frontend budget is unchanged. Explicit HTTP failures, malformed XML,
invalid bytes and rejected records do not trigger conversion. Parent
cancellation cannot launch a fallback. A failed converter is not retried:
its error remains beside the original direct failure. The browser cannot infer
an upstream status from a CORS/network `TypeError`.

The service's cached upstream copy may be hours old. A five-minute personal-tab
reuse window avoids eleven new service calls on every full navigation. Reuse
retains the original observation and `rss2json` input while separately marking
the story stored. Neither a newly downloaded conversion nor its feed `updated`
time makes the news real-time. Free quotas, ten-entry truncation and this
additional external dependency are real costs of remaining serverless.

**Prediction6-A:** a converted story survives reload but the copy is reused.
Should its observation become the reload time? **Answer:** no. That would turn
cache projection into a fictitious fresh observation. The source receipt keeps
its earlier time and says the personal copy was not fetched again.

**Retry6-B:** direct access returns an observable HTTP403 rather than an unreadable
browser response. **Answer:** retain403 and do not request the converter.
A transport fallback is not permission to route around an explicit refusal.
The browser suite covers this boundary,429, changed feed identities, ambiguous
links, missing/duplicate publication dates, unsafe XML and unchanged tab receipts.
