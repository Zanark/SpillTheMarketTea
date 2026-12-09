# 6. RSS sources: useful coverage without invented news

> Researched December8 and expanded/locally observed December9, 2026. This is a personal,
> noncommercial local newsreader, not a licensed public aggregation service.
> A working endpoint establishes transport access, not redistribution rights
> or a guaranteed real-time wire. Publisher permissions can change.

## 6.1 What is enabled, and why

The owner asked for more RSS choices, all enabled feeds by default, and a
quiet Brief. Two publishers have both an official feed directory offering
personal/noncommercial newsreader use and current, directly observed XML.
The app fetches only their offered metadata/short excerpts and links to the
originals. It does not retrieve full reports, images or paywalled bodies.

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
status or that those feeds do not exist. Static mode must display those failures
and offer browser XML-file import, not a hidden public proxy, `no-cors` opaque
response, local API dependency or a publisher-content snapshot in the bundle.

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
