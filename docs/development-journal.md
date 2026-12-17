# Development journal

> Causal public engineering history. Private conversation and credentials excluded.

## 2026-12-17 - Let stock badges wrap instead of scrolling sideways

A crowded badge row made readers drag sideways to see every issuer. The
owner chose wrapping instead. The Brief still reserves space for a single
row, but extra rows push the source note and headline down instead of
clipping buttons or creating a horizontal scrollbar.

## 2026-12-17 - Carry the Brief's reading rhythm into story detail

Clicking a headline opened the full story using the same glass treatment,
but the detail surface had no inner padding. Its heavy headline started at
the edge and Share occupied a separate row. The detail card now owns its
responsive inset, uses a Georgia headline, and groups Save and Share by the
byline. It still scrolls as a normal page and preserves all reading modes
and source links.

## 2026-12-17 - Expire the copy, not the bookmark

The 72-hour feed rule already stopped older entries from arriving as fresh
news, but it did not govern copies retained for later reading. The owner
chose to keep the original links even when those copies expire. Both browser
editions now drop story content after 14 days, and the local API applies the
same cutoff to its archive. Publication time takes precedence over observation
time so reopening an older story cannot renew it. See the
[storage boundary](chapters/02-architecture-and-data.md) for what is deleted.

## 2026-12-17 - Explain the glass from the website backward

The owner liked the glass but wanted the implementation recoverable from the
project documentation before revising its teaching thread. A blur number
alone would have taught the wrong thing. The photo owns the fades, the
card owns tint and backdrop contrast, and fixed controls own their space.
The new [website UI chapter](chapters/09-website-glass-ui.md) follows that
division, pins the exact source, and separates the current one-third overlap
and internal panel scroll from the earlier midpoint and sticky-detector
experiments. This is source maintenance, not a new deployment or reviewed
rendered edition.

## 2026-12-17 - Give the Instagram footer half the room

The footer still advertised text already available in the caption. The
owner asked to remove that reminder and keep only a smaller educational
disclaimer. Removing the rule and dropping the disclaimer closer to the
edge cut the reserved area from roughly 102 to 50 pixels. On the new
Gadkari proof, the extra room lets the conditional stock note fit below
all three Tea paragraphs without clipping.

## 2026-12-17 - Put the Tea on the poster, not just in the caption

The Gadkari story made the mismatch easy to see: the reader showed the
three-paragraph Spill the Tea version, but the poster took its copy from
the reported-event field. The caption already had the right text. The
exporter now sends the same prepared paragraphs to both places. The new
Gadkari card keeps the three paragraphs and their emoji, with the stock
condition moved to the caption to make room. If the full copy still cannot
fit, the exporter reports the omission rather than quietly using a summary.

## 2026-12-17 - Give every Instagram card its own grain

The dark-green gradient unified the cards, but without texture variation
the backgrounds looked copied. Rather than change the palette for every
story, the exporter now blends a new procedural grain into the existing
background and records its seed. Three prepared-story posters kept the
same visual identity while showing different grain in the margins. Exporting
the first story again changed those background pixels, too. The old drafts
were left alone; the new previews are local and were not posted.

## 2026-12-17 - Return the local reader to main

The redesign had already landed on GitHub `main`, but the root checkout
lagged behind it. Its extra local commit contained the same historical review,
journal and generated declarations already present on GitHub. The root now
uses the shared history without publishing the local-only commit metadata.
The archive, caches and preparation ledger moved to the root; the reader kept
port 3101 so its browser-local saves and preferences retain the same origin.
GitHub Pages still deploys from `main`.

December 9/10 scenes have date-only precision; their within-day order is narrative,
not a timestamped timeline.

## 2026-12-12 - A stock story clears review but hits a browser test

The first reviewed overlay pairs the SpiceJet trading-suspension story with
its existing local write-up. Pages run 48964453998 stopped before deployment:
Chromium serialized the final theme rotation with a tiny floating-point
residual, while the test required a literal zero. The assertion now checks
all six matrix coefficients numerically against the same final rotation.

## 2026-12-12 - Make the README showcase fill the reading column

The phone demo was capped at 390 pixels while the other demos relied on their
intrinsic widths. The README now gives the banner and all six demos the same
content-column width, without changing the original assets or their aspect
ratios. It also links the four Market Tea workflows in the shared skill library.

## 2026-12-12 - Give the comparison a reviewed publication path

The comparison alone could not change Pages. The new overlay keeps publisher
RSS as the primary source and attaches approved original Tea, ELI5 and
Investor notes only when the current URL, timestamp and source digest match.
Private review candidates and approval digests stay outside Git. The publish
path reruns the live match before creating the public bundle; it does not copy
quotes, publisher images, source text or the local archive.

## 2026-12-11 - Compare prepared stories with the public RSS edition

The owner asked to keep unmatched stories as normal RSS while making local
prepared reading available on overlapping public stories. Pages already has
its own parser; the missing boundary is a reviewed editorial overlay, not a
second published news feed. The comparison skill reads the deployed Brief
and checks local source identity and draft readiness without exporting either
the publisher text or the drafts. Local readiness and publication approval
remain separate. No overlay or content was published in this step.

In the live comparison at 17:44 UTC, Pages showed 60 stories: 39 exact
source matches with prepared Tea and ELI5, 13 matching URLs with different
source text, and 8 without a local counterpart. The API returned 193 stories,
141 of which did not appear in that public queue. These are observation-time
counts, not permanent feed coverage or publication clearance.

## 2026-12-11 - Navigate Brief stories with horizontal scrolling

The owner asked for horizontal scroll to move between stories. A
rightward wheel or trackpad scroll now advances; a leftward one goes back.
The reader consumes one navigation per horizontal gesture so momentum
does not skip stories. Vertical scroll, zoom, badge rails and touch
swipe-to-save stay separate.

## 2026-12-11 - Set a separate default card opacity for each theme

The owner asked to extend the opacity slider down to zero and set the
displayed defaults to 60% in dark mode and 45% in light mode. Zero removes
the base tint without disabling blur or accessibility overrides. We store
only a manual override; the previous release always saved 60% even when
untouched, so old 60% entries now follow the theme default. Other saved
manual values are preserved.

The first Pages verification stopped on the photo contrast check: a lower
base tint let the darkest light-theme backdrops overpower text. The card now
adjusts photo luminance only behind the filtered glass, leaving the exposed
photo and the selected tint unchanged. The contrast regression covers the
theme defaults and zero tint.

## 2026-12-11 - Separate the reader button accents

The owner asked for more than one accent and pointed to the Instagram cards'
warm yellow. Save and Previous now use that gold in dark mode and a deeper
gold in light mode for contrast. Next remains the filled masthead green;
Mark as read keeps the green outline. No button behavior or badge colors changed.
The owner then asked to dim both colors. The controls now use muted green
and gold variants in each theme without changing the masthead or stock badges.

## 2026-12-11 - Match the story controls to the masthead

The owner asked for the website's green accents on the buttons. The story
controls now reuse the masthead green in both themes: Next has the filled
treatment, while Save, Mark as read and Previous use green outlines. Disabled
controls keep a neutral treatment. Reading and navigation behavior are unchanged.

## 2026-12-11 - Audit what a reader can identify without backend analysis

The owner asked whether every affected stock appears in both editions.
The live comparison found OYO and Atomberg issuer labels in both, but the
local edition alone had the conditional ABSLAMC candidate. The public
defence headline omitted HAL and BEL, and the Sensex headline omitted the
benchmarks because no backend mention metadata exists in browser RSS mode.
The shared reviewed matcher now includes those source-visible names. This
fix does not claim exhaustive indirect exposure or add public AI analysis.

## 2026-12-11 - Give the public reader the same compact badge hierarchy

The owner asked to update the public site after seeing the simplified poster.
The reader and exporter now share the one-line context. The reader keeps its
scrollable ticker rail and click-through evidence; browser RSS can surface
reviewed source identities without depending on the local backend.

## 2026-12-11 - Keep explanations out of the badge

The corrected jewellery card repeated the same qualifier four times. The
owner asked for ticker-and-arrow chips and one small line under the group.
The poster now separates these jobs without changing the existing badge or
story font rules. The gallery still retains the per-instrument explanations.

## 2026-12-11 - A missing analysis must not hide a named stock

The jewellery selloff card named four companies but showed none. The badge
union trusted the instruments supplied by an incomplete backend analysis
or a small source list. Auditing the headline and bounded excerpt uncovered
the same gap in airline, bank, corporate-action and watchlist stories. The
reader and exporter now recover reviewed exchange identities independent of
analysis status and keep group declines distinct from individual moves.
A previous gallery receipt can also recover ready archive stories rotated
out of the current feed during a revision.

## 2026-12-11 - Put the upload path beside the caption

The owner asked for the full path to each PNG in the gallery, so there is no
need to match a filename to the export folder while uploading. The displayed
path is absolute; previews and downloads still point to the neighboring PNG.

## 2026-12-11 - An IPO badge is not a ticker

The owner spotted that the OYO report had no badge and asked for the actual
square glowing treatment on the posters, without smaller text. The reader
and exporter now share the same badge decisions and visual rules. A known
issuer named in an IPO headline can be shown even before a ticker is verified;
it is kept outside the listed-instrument and price-move claims. The attached
Mint and BusinessLine photographs have source attribution, not cleared social
reuse rights, so the gallery points to their sources and the PNGs omit them.

## 2026-12-11 - Keep related uploads together

The next review request was to put related reports next to each other and
show the stocks on the actual images. Headline-based sections group repeat
coverage such as SpiceJet, the KG gas settlement and the Atomberg IPO without
merging publishers' reports. A ticker directory cross-links the original
cards instead of duplicating them. On the posters, the badges distinguish
source mentions from conditional interpretations; none is a live price move.

## 2026-12-11 - Put the whole Fresh Brew in one upload folder

The owner asked for every available story card and its caption in a single
local review gallery, to upload manually. The exporter now renders an
entire Indian publication date and keeps the PNGs beside one offline HTML
page. Longer stories get a compact layout before being skipped; stock copy
that does not fit remains in the full caption. The gallery surfaces
unavailable stories instead of dressing them up as finished posts.

## 2026-12-11 - Keep the frost, not the artwork

The light paper edition was not the intended direction. The owner clarified
that social images should always be dark and brought back the earlier soft,
frosted backdrop. Only the background and contrast palette revert: the
actual masthead, headline, rewritten Tea and no-extra-illustration rule
remain. The website's own theme switch is unrelated to the export.
The owner then requested the newspaper's Times New Roman for the headline
as well, and justified columns for Tea and conditional stock effects.

## 2026-12-11 - Keep the real masthead and give the short Tea a voice

The revised proof still had a made-up monogram. The owner wanted the
website's own header, Times New Roman for its fixed lettering and a
different cursive Tea face per post, with no extra figures. The exporter
captures the rendered brand from the local website instead of restyling
a substitute. The reference informs hierarchy and spacing, not palette:
the poster now uses Market Tea's own light paper, ink and masthead green.
The project remains 3:4 portrait, one story per 1080 x 1440 image.
The owner also wanted better Tea and fitting emojis. The same stock-split
proof opens with scissors and the useful distinction between getting more
shares and getting more money. Its full original Tea remains in the
caption. No prepared draft or website typography was edited.

## 2026-12-11 - Make the image a cover, not the whole article

The owner rejected the first social-card design and showed what the
DeepSeaFoam posts did differently: a big headline, a quieter italic line,
unboxed copy and room for one visual. The first Market Tea image had used
its available space to fit every paragraph. That technically preserved the
story but made the portrait read like a dense screenshot. The new proof
uses the same Navin Fluorine story with a reviewed short headline, the
reported beat and one qualified effect. The original headline, complete Tea,
source and conditions are still present in the caption. The illustration
is original, not copied from the reference or taken from the publisher.

## 2026-12-11 - A fresh local brew and its first share-card proof

The reader was no longer listening when the owner asked for today's news.
The existing local Copilot policy and counters survived the stop. Bringing
the API back on that policy admitted new publisher records and prepared
today-dated Tea without resetting the separate frozen batch. A fresh Edge
profile exercised the three reader modes; eight December 11 stories had
complete Copilot outputs in that response. Some later stories were still
pending and invalid writer outputs were reported rather than filled in.

With the earlier image work qualified, the first portrait-card proof could
use actual prepared stories. The references suggested a clear headline
hierarchy and quietly framed reading surface; none of their artwork or the
publishers' photos was imported. All three PNGs use complete Tea. Two had
ready conditional stock effects; the failed analysis on the other stayed
absent from the image and explicit in its receipt. No image was posted.

The public reader got the same updated controls, not the local stories.
The deployment ran through the API-free export gate; at the actual Pages
URL, the menu showed the new 60% opacity default while the browser fetched
publisher feeds rather than calling localhost. That keeps the two editions
visually aligned without pretending the static page has a story writer.

## 2026-12-11 - Give the top of the card back to the story

The first constraint was not to remove features just to make the screen look
cleaner. The owner wanted the feed controls, story count and Previous gone
from above the card, not gone from the app. A review of the older requests
also caught a stale direction: dithering had been an experiment, and the
owner explicitly preferred the earlier soft blur. The numbered workstreams
now distinguish that decision from the published midpoint layout.

The short-window browser test showed why moving controls into the burger
wasn't enough. The floating RSS panel extended past the bottom of the
viewport. Making import an inline disclosure gave the menu one scroll
surface for destinations, receipts, import and settings. The browser-only
suite passed against a fresh prefixed export. The prepared-reader suite
then exposed a second issue: an IndexedDB copy of an equally dated story
could change the ordering of the live response. The merge now keeps live ordering on ties.
Two further failures mattered when looking at the screen: the blank part
of the overlaid masthead was intercepting clicks on the source photo, and
an old mobile grid rule put Target market ahead of Card opacity despite
the opposite keyboard order. The empty overlay now passes pointer input
through, and the menu keeps its preference rows in reading order. Both
fresh production-prefix suites passed, with 60 prepared-reader and 19
browser-only cases. This is branch qualification, not a public release or
a completed device review.

The Instagram export is still behind the story-image work. The separate
frozen batch still has two withheld stories; none were regenerated for
this UI change.

## 2026-12-10 - Let the publisher's words be the fallback

The public reader still looked unlike the local preview. The owner supplied
the GitHub Pages URL and a screenshot: no photograph, the older solid card,
then a paragraph explaining that this was an ordinary RSS headline rather
than prepared AI. That paragraph was followed by the headline again and a
generic conversational hook. None of those additions supplied the missing
news. The owner explicitly allowed the original feed text instead.

Two different gaps had combined into one disappointing page. The image/glass
reader was already qualified on the design branch but had not been promoted
to the public target. Separately, the browser-only content path deliberately
rendered deterministic framing instead of its available publisher excerpt.
Publishing the visuals alone would have left that content defect intact.

The bounded correction leaves prepared local stories alone. In browser mode,
Tea now shows the actual admitted RSS excerpt, a quiet original-feed
attribution and the real original-report link. Source and freshness details
move behind a native disclosure, not out of reach. If the feed offers no
excerpt, its source link remains; there is no invented paragraph or second
headline to fill the space. The existing source and text limits stay intact:
this is an RSS excerpt, not permission to scrape or redistribute full articles.

All fifteen API-free browser cases pass against the production-base-path
export, including exact direct/converted text, headline-only behavior,
unsafe-markup exclusion, personal-copy receipts and the shared photo/glass
surface. A separate actual Mint conversion offers ten image enclosures for
ten records, confirming that the static photo path has real provider input.
That observation is not yet a public deployment: exact CI, publication and
fresh actual-target browser checks remain the next delivery gates.

The first promoted run, `48561634249` at source `5352cfb`, passed source/unit
and backend/format checks but stopped with 59 of 60 prepared-reader browser
cases passing. The contrast calculation returned `NaN`, not a measured low
ratio: it parsed a custom property's raw color spelling as if every build
kept RGB syntax. The correction asks the browser to resolve the swatch's
computed color before calculating the same glint extremes. The required
4.5:1 contrast and all visual assertions remain unchanged; no failed artifact
was published.

The local Turbopack attempt could not resolve Next through the isolated
worktree's ancestor dependency layout. Rather than install over a live
reader's dependencies, the correction was checked with the established
isolated Webpack export and its exact backdrop regression, which passes.
The next Linux run remains responsible for complete Turbopack qualification.

The corrected release, `f947a4d`, cleared that Linux gate: 153 backend tests,
60 prepared-reader browser cases and all 15 API-free RSS cases pass, alongside
the source/unit/type/format checks. Run `48563483641` publishes exact Pages
deployment `8443201967`. Fresh browsers then read the actual public URL, not
the local export. Both desktop-dark and phone-light show a real publisher
photograph behind the unchanged frosted card and the exact supplied feed
excerpt, without the old filler. Their source links, three modes, saved story
and reload still work; eight routes respond successfully. Both private
renders were inspected. That closes the requested public delivery, not the
remaining physical-device, human design/tone or rendered-book acceptance.

## 2026-12-10 - Move the photograph, not the reading card

The frosted treatment initially solved the wrong problem again: it put the
headline on an opaque pane and left only a strip of photograph visible. The
owner rejected that strip and the solid-looking tabs, then supplied a clearer
concept: the photograph belongs behind the entire reading card. A final
constraint made the boundary unambiguous: do not change the middle card's size.
The image should occupy more background and follow the story being read.
Clicking the photograph must still open the original report.

Moving the photo into a shared scene made that composition possible without
stretching the reader. The existing card blurs and tints the photo underneath;
the exposed photograph stays clear and initially faded only vertically. Natural aspect
preserves more of its composition than the preceding forced cover window.
Both Brief and detail share the mechanism, with the supplied credit and
visible original-report link in the foreground. Next and Previous change
the background, while a missing or failed image removes it instead of leaving
another story's photograph behind. Hidden carousel neighbors do not fetch
their images. The three compact modes remain available through translucent
tabs, and explanation prose now fills the justified reading measure.

Research into Apple materials, Fluent acrylic and actual CSS backdrop behavior
helped separate a readable frosted surface from a second opaque headline pane.
It did not prove that any translucent color was readable. A conservative
contrast check found4.333:1 for light metadata; including the full decorative
glint exposed a4.194:1 dark extreme too. Stronger muted text and a quieter dark
glint fix those failures without hiding more photograph. Solid accessibility
fallbacks remain explicit, rather than relying on blur to make text legible.

Qualification also caught mistakes in the new test itself. Two additional RSS
fixtures omitted the required excerpt field and were correctly rejected.
Later, a failure assertion accidentally matched three Tea hooks after the
remembered3D view was restored. Supplying valid isolated records and selecting
the active card fixed the harness; production validation and the contrast
threshold were not weakened.

Fifteen affected prepared-reader cases qualified that first whole-card result.
The owner's next screenshots refined the composition again: dim only the photo
by20percent, make the upper/lower dissolve smoother, lower the card to begin
halfway down the image, and soften the left/right cuts too. URL-scoped natural
dimensions now drive a bounded photo frame, avoiding sharp letterbox edges
under its masks. Longer eased vertical fades and small side feathers blend
the real photograph into the page without touching text brightness. The card
keeps its existing width/height; lowering it means normal page scrolling may
be needed to reach the outside actions.

The mode strip still looked like a filled tile even with a small nominal alpha.
A private actual-render comparison confirmed that borrowing the parent frost
and removing the second pane gave the transparent result requested. A faint
glint remains. When the strip pins above scrolling text, it gains only the
additional translucent tint/blur needed for reading. The first sticky detector
mistook the article's outside edge for its padded scrollport; actual inspection
showed a32px difference. Detecting the correct edge fixes the regression rather
than dropping its sticky-readability assertion.

The refined result qualifies fourteen affected reader cases across the
twelve-pass run and final three-pass rerun with one overlapping compact-tab
case, the separate
API-free direct/converted-image case, production exports and lint/types.
Those include unchanged card/stage/action dimensions and relative gaps,
the requested midpoint alignment, actual fade and
through-glass pixels, clickable and keyboard-accessible source media, no-image
and failed-image transitions, all modes and native swipe/selection/reading.
Actual desktop-dark and phone-light publisher renders with the final tab tint
were inspected privately. Their cards remain898x588 and350x612 respectively
at the sampled viewports; these are observations, not new sizing constants.
Actual Next changes the photo with no modifying browser requests, page errors
or tested horizontal overflow. Existing services, writer state and spending
policy remain untouched. Human visual/device acceptance, rendered book/journal
editions, public Pages promotion and the deferred Instagram work are not
claimed by this local visual change.

## 2026-12-10 - A reference makes the dissolve less abrupt

The owner supplied a phone-reader example where the photograph gradually
disappears into the reading surface, rather than ending as a separate panel.
The first borderless fade was still short and symmetric. The refinement
lengthens the upper blend to24percent of the visible photo and the lower
blend to40percent, leaving the center clear and the sides opaque. It borrows
that treatment, not the reference's photograph, onboarding controls or
overlaid headline; the requested header-photo-tabs order stays unchanged.

The image regression now also checks partial transparency well inside the
lower image, where the previous short fade was fully opaque. Both focused
production-prefix image/tab cases, lint and TypeScript compilation pass.
Fully decoded actual publisher-photo crops were inspected privately in
desktop dark and phone light. Only frontend presentation changes: no API
restart, browser-initiated writing, cache-wide regeneration or Pages promotion. Human
acceptance and reviewed rendered documentation editions remain separate.

## 2026-12-10 - Let the photograph dissolve into the page

Giving the photograph its own place was right; enclosing it in a border was
not the look the owner wanted. The next correction was precise: remove the
border and let only the top and bottom slowly fade into the page. The new
image keeps its position above the tabs, but loses the raised surface,
rounding and wrapper padding. Its sides stay crisp while transparency blends
the other two edges into whichever theme is underneath.

The first regression made the top fade look convincing while exposing that
the bottom did not fade at all. The photo was taller than its height-capped
window, leaving its lower gradient beyond the clipping boundary. Fitting the
actual image to that reserved window fixed the visible result. Screenshot
pixels now check both progressive fades and unchanged side edges; merely
finding a gradient in the stylesheet would have missed the defect.

Another screenshot identified a quieter irritation: the stock-impact heading
sat directly below its divider. A broad rule removing explanation padding
also removed the summary's breathing room. A local16px correction restores
that gap without making the three mode panels bulky again. The final
production-prefix image/tab checks pass with lint and TypeScript compilation.

Separate desktop-dark and phone-light browser contexts also load fully
decoded actual publisher photos, retain image identity across modes and keep
the outside stage/actions fixed without modifying requests, page errors or
tested horizontal overflow. Both measure17px from divider to heading; private
captures show the photograph and scrolled stock-summary states. Waiting for
only an image's natural width initially captured a partially decoded phone
photo; awaiting actual decoding corrected the inspection harness, not the
application. Publisher-photo evidence remains private.

The owner also wanted Tea to feel more expressive. The writer had asked for
only a few emojis, so new-draft guidance now distributes relevant reactions
through the hook, story and ending instead of saving one token emoji for the
last line. Sensitivity, factual precision and uncertain stock implications
outrank the suggested count. Existing prepared prose is preserved, not
silently embellished or removed for regeneration.

The updated writer passed39existing Copilot cases and formatting before its
separate API artifact replaced only the known owned API. Complete stopped
state was backed up; the reusable session, caches and190already recorded
calls were retained without renewing spending. The existing reader process
stayed running. This activates guidance for new input, not a claim that every
cached or recovered batch has acquired emojis. Public Pages and Instagram
remain untouched; human aesthetic/tone acceptance and reviewed rendered
book/journal editions remain open.

## 2026-12-10 - Give the photograph its own place

The first photo layout solved the wrong visual problem. It carried the right
source image, but placed it inside the explanation flow, floating beside the
words on a desktop. The owner wanted the opposite: a distinct image below the
headline area and above the three tabs, with enough framing to look deliberate.
The supplied Inshorts and softer article-reader references clarified that
separation without asking us to copy their branding or sample news.

The photograph now occupies that same position in Brief and detail. A modest
inset, quiet outline and rounded image window give it its own surface. The text
uses the full reading width again; the tabs remain compact and do not gain
another set of headings. Wide photographs fill a height-capped, centered crop;
the original report still opens the full source composition. Long stories and
small screens continue through native vertical reading, not shortened prose or
a resized outside action bar.

Actual inspection caught one more visual defect: the height cap allowed the
image window to shrink narrower than its outer frame, leaving a large empty
area on the right. Giving both the link and image window an explicit full width
removed it. The regression now checks balanced left and right insets as well as
the exact header-photo-tabs-text order at1440,390and320pixels.

The final prefixed production export and its two focused image/tab cases pass
alongside lint and TypeScript compilation. Fresh isolated desktop and phone
contexts also load actual publisher photos, retain the same image through mode
changes, preserve outside geometry and native wheel reading, and reach the
detail route without modifying requests or page errors. The screenshots remain
private because displaying an RSS reference is not permission to redistribute
publisher photography. No API restart, allowance change or Pages promotion was
needed. The owner separately requested local Instagram cards, then explicitly
deferred that work until after this correction; none are claimed as delivered.
Human design acceptance and reviewed rendered documentation editions remain
separate gates.

## 2026-12-10 - A photograph should belong to the story

With the explanation tabs finally quiet, the owner wanted the original report's
images woven into the reading experience. The feed adapters had deliberately
kept only headlines and bounded text, so this was not just a missing CSS rule:
the photograph's source association had to survive ingestion, archive lookup
and both deployment modes.

The existing feeds supplied the narrower answer. Direct publisher RSS included
story-specific media references; the conversion service carried its sampled
Mint image as an Atom enclosure. Those references can travel with the original
story without fetching its full report or pretending to own its photographs.
The image is requested directly from the publisher, accompanied by the
supplied credit when present. The existing personal/noncommercial use boundary
stays explicit. No image library, generated visual or article-gallery scraper
was added.

The layout follows the room the card actually has. On wide cards a modest
figure sits beside the prose; on narrow cards it moves above it. That also
handles a desktop with3D view enabled, where viewport width alone would choose
the wrong layout. One figure survives tab changes, with no added panel padding,
and a failed image keeps a small unavailable frame rather than a broken icon
or an unrelated replacement.

The first new static-media test reached the converted image successfully but
looked for a made-up status label. The actual interface still said "RSS via
rss2json (cached conversion)"; the assertion was corrected to the established
copy rather than changing the application to satisfy it.

The local API was then replaced with the separately built candidate after a
stopped-state backup of its archive and complete writer state. The saved
continuous policy and spent calls were not renewed: the first readback retained
125 calls. That response contained199 prepared stories and194 offered image
references, a moving sample rather than a promise that every article has a photo.

Fresh desktop and phone browser contexts loaded the actual BusinessLine
arecanut story and its offered photograph. The wide figure sat beside the prose;
the phone figure stacked above it. The complete Tea remained identical to its
prepared source, and changing modes did not refetch the photograph or move the
outside actions. Brief and detail used the same reference. Both final captures
were inspected privately, not added to a public showcase.

The inspection itself needed three corrections. JavaScript normalizes an
explicit HTTPS443 port that the API's URI serializer retains, so compare the
same normalized URL rather than declaring two spellings different sources.
The theme control already lives outside the menu: opening that menu again
only obstructed the tabs. Finally, wait for the palette transition before
calling a phone capture light. These were harness errors, not reasons to force
clicks through overlays or relax the real interaction checks. Public deployment,
physical-device and human visual acceptance, and new reviewed book/journal
editions remain separate work.

## 2026-12-10 - Three modes do not need six headings

Once stock reasoning became visible, another hierarchy problem was obvious.
ELI5 and Investor Mode looked like the individual expandable stock rows above
them. The owner asked for tabs. The first attempt added tab-shaped headings
and boxed sections while preserving the stacked reader, but the owner rejected
the appearance, then specifically asked for tab labels only and subtle spacing.

The correction removes that attempt rather than decorating it again. Brief
and the detail reader now share one understated tab bar with an active
underline. The content does not repeat the tab's heading. Tea opens first;
ELI5 and Investor remain one click or an arrow-key movement away. Paragraphs,
stock conditions and original receipts are unchanged. Vertical reading happens
within the selected mode, with no new panel padding or moving outside actions.

One existing test needed a meaningful adjustment. Its ELI5 panel had previously
sat below a long Tea narrative, so it could scroll100pixels. As a standalone
short tab it could not; the browser correctly returned zero. The test now uses
the long Investor panel and proves100pixels exists before checking that3D
preserves it. The failure was not hidden by weakening the scroll assertion.
Actual local desktop and phone-emulated renders show the compact version, not
the rejected boxes. That is an inspected result, not a claim of owner approval.

## 2026-12-10 - A blank badge row was hiding unfinished work

The owner brought back a specific story: Pavan Kapoor's appointment as foreign
secretary. The reader had Tea, but no stock badges and no useful explanation of
possible market connections. Another agent had supplied a long conditional
watchlist. The correction was not “put those names on the card.” It was to make
the application do the reading, explanation and stock reasoning together.

The first discovery changed the diagnosis. No analyst had concluded there were
no implications. The independent stock pass had never finished: it waited for
every Tea story in a moving collection to be ready, while both purposes shared
an already exhausted six-call allowance. New arrivals kept moving that finish
line. A pending result looked almost indistinguishable from an empty one.

The repair gives analysis its own route through already-published stories and
puts its status beside Tea. A completed narrative no longer promises a completed
market assessment. When analysis arrives, a quiet read updates that same card
without moving the reader or renewing the story's observation time. A failed
background check keeps the dated card visible, shows the error and stops
automatic retries until a deliberate refresh.

The real Copilot trial then found two problems that fixtures had not exposed.
The model wrote conditional hypotheses but mistyped the article's long cache
fingerprint. The publisher correctly refused the mismatch. Short batch labels
now travel through the model; the complete fingerprints stay in the application.
Every new batch also retains its raw response, so a later batch cannot erase
the evidence needed to understand a rejection.

The next rejection was smaller but just as consequential. The official NSE
name used an ampersand where the model wrote “and.” Both sides of the reader
now recognize that conjunction without accepting a different ticker or
discarding other name words. Replaying the saved result, rather than buying
another answer, finally produced ONGC, IOC and HAL on the requested story.
Each is an indirect, low-confidence, unclear-direction hypothesis with a
specific condition and countercase. None is presented as an appointment-driven
rally or a confirmed contract.

Fresh desktop and phone-emulated browser contexts opened the actual story,
read its existing Tea and ELI5, and inspected those badges and Investor details.
The isolated trial used six recorded calls in total, preserving the failed
first three; the successful replay used no seventh call. A dedicated persistent
Copilot conversation is now supported, but it does not create subscription
quota. The explicit continuous application policy preserves the running usage
count and provider limits instead of silently renewing six calls on restart.

The subsequent activation backed up stopped API/writer state, imported only
the reviewed appointment analysis and explicitly preserved the six spent calls
when selecting the ongoing application policy. The owner's reader remained
available. Actual desktop and phone-emulated browsers read that original story
through its exact URL; a later similar Pavan headline in Brief was not treated
as the same article. The worker subsequently reached100 ready analyses while
new narratives were still arriving. Invalid outputs remain unavailable, not
success-shaped substitutes. The earlier finite edition, its two withheld stories
and its separate usage history remain untouched. Human editorial acceptance,
broader live-output review and refreshed reviewed PDF/offline editions remain
open; neither a schema pass nor this manuscript update closes them.

## 2026-12-10 - The static reader finally has an automatic route

The next request was not to improve the manual workaround. The owner wanted the
public site to collect RSS by itself, trying another publisher if necessary.
The local edition already had its reviewed writing; a public visitor should not
need that machine or a downloaded XML file just to see a headline.

The research found two different exits. CNBC-TV18 and CNBC could be read directly
from the real Pages browser origin, but working transport had not settled their
reuse terms. A public RSS converter could read the existing Mint and BusinessLine
channels instead. That was the smaller change: keep the sources, change the route
and tell the reader exactly what crossed it. All eleven converter requests
returned ten entries with the expected feed identity and publisher links.
A Mint Markets comparison preserved all ten matching titles and publication
instants. The equivalent BusinessLine original-feed comparison returned403;
it was left unverified, not pushed through with a different browser identity.

The new path still tries each publisher first. Only an unreadable browser
request or its own timeout can try the named converter; a visible refusal or
invalid source is not an invitation to get around it. The converted XML passes
the original text, host, date and India checks. A feed's update time cannot
become an article's publication time. The service and its cached nature appear
in the source panel and reading receipts, together with privacy and coverage
limits. No publisher content was copied into the website.

Navigation created another small trap. Asking for eleven conversions whenever
the reader opened Saved would waste requests without improving the news.
A five-minute tab copy now keeps both the source's transport and its original
observation time. Reuse says it was not fetched again. The service can still
be stale, limited or down; static hosting has not made those dependencies vanish.

Two new test mistakes reflected real interaction rules rather than product bugs.
Save & next deliberately removes the current card, so a test must open Saved
before trying to read it again. The RSS control is on Brief, not Saved.
Correcting those journeys and one complete-error-text assertion retained the
requirements. Another actual-browser harness wrongly treated the app's harmless
HEAD navigation checks as writes; the corrected check still rejects API calls
and modifying requests.

The isolated export then collected54 admitted stories in fresh desktop and
phone-emulated browsers. All eleven sources succeeded; ten had India-admitted
stories and one honestly remained empty. Every feed choice, all three reading
modes, receipts, Save/reload and theme worked, and navigation did not spend
another conversion request inside the tab window. Both actual renders were
inspected privately.

The public deployment then earned the same claim at its own address.
Sourcec5c53b2 passed run48421567608, including131 backend cases,55 prepared-reader
and13 static-reader browser cases, before deployment8425015172 succeeded.
Fresh public desktop and phone-emulated browsers collected the same54 admitted
stories automatically, kept all feed choices/modes/receipts and saved/reloaded
without another conversion inside the tab window. Eight public routes returned200;
both target renders were inspected privately. A separate actual local-reader
regression still passed at both widths with196 current prepared cards.
The198 reviewed archived stories remain in place, with no renewed inference
allowance or promise that future arrivals are prepared. The converter's age,
coverage and availability limits remain part of the reader, not hidden debt.

## 2026-12-10 - The edition reaches the reader without losing its history

The reviewed folder was finally ready to use, but copying its files over the
application would have solved the wrong problem. The job had frozen200 stories;
the live archive now held464. The reader also had older valid explanations and
a separate analysis cache. Delivering the new writing could not mean replacing
that history with the smaller snapshot.

A private importer first faced12 isolated copied-state checks: changed inputs,
active ownership, interrupted maintenance, replacement failure and recovery.
The real running API also correctly blocked activation. Only after its exact
owned process was stopped did the importer take complete backups and merge the
198 accepted entries. The old37-entry cache became229 entries, with the known
rejected older Fed assertion removed rather than allowed to return through
compatibility. All464 archive records, unrelated valid cache entries, analysis
and both spending records survived. The reader process and user storage stayed
in place.

The restarted API then had to prove that these were readable stories, not just
files on disk. Every frozen URL was checked:198 returned the exact reviewed
draft, source and model receipt; the two invalid outputs remained explicit404s.
The old API still showed6/6 and the stopped batch110/200. No opening or swipe
started another model call.

The actual reader was exercised at desktop and phone-emulated widths. Its
corrected SAIL explanation agreed across Tea, ELI5 and Investor Mode; search,
topics, navigation, all feed choices, outside dismissal, saves/reload and
provenance remained reachable. One first test was wrong: it looked for AI
provenance inside the generic reading receipt. The source showed two distinct
receipts, and the corrected harness checked both instead of weakening the
requirement. Both browser runs passed, and both actual screenshots were
inspected privately. Publisher-story captures were not added to the public
README.

The count in Brief was already changing. The first runtime check saw197 ready
and three pending; the later browser runs saw196 and four as RSS arrivals
changed the current window. That is not loss of the198 delivered archive
stories, and it is not permission to promise every future story prepared.
Two frozen results still fail the contract. The local edition is usable,
not magically complete or continuously replenished. Native models remain
parked, Verona remains unreachable without attempted recovery, and neither
human tone acceptance nor reviewed book/journal PDF editions is implied.

## 2026-12-10 - The last two spaces stay empty

The resumed writer reached198 completed stories, but the report still called
the remaining two pending. Their journals told a different story: each had
already spent its three attempts. There was no next attempt to wait for.
The runner now carries that original failure into an ordinary resume instead
of offering a queue that cannot move. Two regression cases preserve both the
reason and spent allowance; all32 focused batch/runner cases and formatting
pass. The real report changed to198 ready, zero pending and two failed without
another model call.

Completion still did not mean the writing was ready for the reader. Reading
the52 new or corrected source/draft pairs exposed four more problems: an
offer's maximum became a fixed amount, old expectations sounded current, and
SAIL's stake percentage still acquired the wrong denominator. Those four were
withheld with their existing attempts intact. Three later corrections passed,
but SAIL needed one more turn: Tea and ELI5 explained the company's total
equity correctly while Investor Mode still described a percentage of the
government's holding. Its final permitted retry made every mode agree.

There are now198 exact accepted entries, bound to the sources and drafts
actually read, after110 of the same200-call allowance. The earlier
storage-failed answer was recovered from its journal unchanged, not bought
again. The two missing stories still fail the literal quotation contract;
rewriting their anchors by hand or erasing their retry history would make
the folder look fuller without respecting the preparation boundary.

This is a qualified partial edition, not all200 stories finished. Its next
step is controlled activation: preserve the entire live archive, old valid
cache entries, stock-analysis cache and exhausted6/6 API allowance, then
check the actual reader. At this checkpoint the new edition has not yet been
imported. No shared Verona manager or replacement head has been started to
hide the unavailable narration.

## 2026-12-10 - Stop the writer before opening its notebook

The isolated writer eventually stopped rather than finishing the edition.
At02:18 IST its report held177 ready,19 pending and four failed results, with
82 of its200 calls reserved. Three failures were invalid model outputs; the
fourth was a cache-storage error. That fourth story already had a completed
draft in the recovery journal. Throwing it away and asking the model again
would pay twice for work we still possessed.

The cache was nowhere near its byte or entry limits. A Windows fixture showed
how an ordinary reader could block replacement of a file, making the review
process itself a plausible source of interference. That was not proof of this
particular failure: the original error did not preserve its underlying OS code.
A delete-sharing reader experiment failed too, so it was removed rather than
described as a fix. The simpler rule is now explicit: take the job's ownership
lock before inspecting its mutable cache, and do that review only after the
writer exits.

Inspection exposed a second, quieter trap. The six reused stories were ready,
yet their current request keys did not appear in the seed cache. They had been
written by a permitted older CLI revision. A new no-inference inspection reports
the actual compatible cache key separately, leaving the preceding attempt's
failure report and allowance alone. Its177-ready/23-absent result does not make
the four earlier failures disappear; it answers a different question.
Thirty focused regression cases and formatting pass.

Reading all177 initially completed source/draft pairs brought the held set
to31. One of the six reused drafts asserted that an announcement was still
ahead of the reader, when its source supported only a reporting-time
expectation. The other five preserved their qualifications. The maintenance
helper was first exercised on isolated synthetic files, including locked and
interrupted cases, then used under exclusive ownership on the real stopped job.
It retained exact originals and reasons, removed only the31 held drafts, and
kept the82-call usage and every existing retry count. The rejected seed's
current request had zero attempts in this job; its older provenance remains
preserved rather than relabelled.

The same job resumed with146 cached stories and54 missing. That is the next
leg of preparation, not a finished reader: corrections need another source
review and the active API still has not received this cache. The older API
allowance remains6/6. Verona is still unavailable, and no shared audio manager
or replacement head has been started.

## 2026-12-10 - A correct quote can still support a wrong story

The batch writer was filling its isolated folder successfully, but a completed
JSON file was not the outcome the owner asked for. They wanted the right Tea.
Reading the generated paragraphs beside their exact source excerpts exposed a
different failure boundary: an annual comparison became month-to-month, an
optional feature acquired a mandatory opt-in, and a percentage stake in a
company became a percentage of the seller's own holding. The quotes were real;
the sentences attached to them did not always follow.

The first 102 new source/draft pairs have now been read across Tea, ELI5 and
Investor notes. Twenty-one drafts are held for correction, not approved for
the reader. These include smaller but consequential shifts: a future offer
described as opening "today," a positive opening invented from a later intraday
high, and an apparent numerical contradiction manufactured from two readings
that might describe different moments. Keeping the conversational voice does
not permit those changes to the underlying facts.

The repair must not become a hidden clean slate. Original batch files remain
evidence. An exclusive, backed-up job review can remove only identified cached
drafts, clear their completed journal payloads and retain their spent attempts,
timestamps and original allowance. The next batch carries a bounded correction
note beside the unchanged source; the note is not additional reporting.
An interrupted-review marker blocks resume before inference until the partial
maintenance operation has been recovered. The first new test was accidentally
placed inside an anonymous response object; the compiler caught that placement,
and moving it to the class boundary restored the intended regression. All 28
focused batch/runner cases and solution formatting now pass.

At 02:07 IST the independent mechanical report showed 135 contract-admitted
stories, 64 pending and one invalid-output result withheld, with 57 of 200 calls
reserved. Those are not semantic acceptance counts. The original API allowance
remains separate; no job cache has been activated and the running reader has
not been restarted. Preparation and review continue. Verona narration is
unavailable: the local endpoint is unreachable and its recorded owner exited.
No shared manager, audio process or replacement head was restarted to conceal
that failure.

## 2026-12-10 - A folder the writer can finish

After the showcase work, the owner asked for the collected stories to become
proper local Tea: batch files in, Copilot output out, no questions while they
were away. The reader still had six completed stories and194 waiting behind
the old six-call pause. Treating a restart as permission to erase that counter
would lose the very usage history we had worked to preserve.

Instead, a separate console job freezes the current200-story collection and
a copy of the valid cache. It owns a new finite allowance for this explicit
request, an isolated account-selector profile and every input/output file.
The existing reader keeps working; neither its mutable files nor its old
budget change. Valid siblings can survive a failed batch, and a resume must
find the same source hashes and remaining allowance rather than invent a clean
start. A provider failure stops the job instead of trying the same broken
account across an entire news queue.

The first test fixture asked for a lowercase excerpt field while the actual
transport uses `Excerpt`; correcting the fixture made all five new cases pass.
The first real wrapper launch then hit PowerShell's read-only `HOME` variable.
Renaming the local selector to `profileRoot` fixed that before any model was
invoked. Additional guards reject altered limits and incomplete profiles even
on a cache-only resume. Seven runner cases and the combined26-case batch/runner
regressions and formatting pass.

The real job then reused six entries and began returning complete three-story
batches. Early source/output comparisons preserved a hiring forecast rather
than calling it completed hiring, kept a broker's rating as an opinion and
explained a thin source without inventing its missing reasoning. These are
small agent-reviewed samples, not approval of every future paragraph. The job
is still preparing its frozen edition here; admission into this isolated cache
is not yet publication to the running reader or to GitHub Pages.

## 2026-12-10 - A proper front page, before the title

The owner asked for a nice banner as the very first thing in the README, then
explicitly asked that work continue without questions while they slept.
Added an original paper-and-sage vector banner before the Markdown title:
Times-style name, lowercase italic tea, the existing tagline and our own
newspaper/teacup mark. The newspaper is decorative artwork, not a fictional
edition or current market observation. No publisher artwork, remote font,
generated news, script or new inference was needed. The six actual-interface
GIFs remain below it. A follow-up made the intent sharper: absolute minimum
README text, with the banner itself as the heading. The image now sits inside
the single accessible heading, without a repeated text title or tagline.
Removed the long setup disclosure and historical screenshot section from this
front page; existing operations/book chapters, old image assets and Git history
retain their roles. Tiny GIF captions, reader/docs/roadmap links and one honest
RSS-import note are all that accompany the artwork. This changes documentation,
not the running reader or its prepared-story allowance.

## 2026-12-10 - Let the README move

The owner asked for every change to be pushed and the README to become
"completely GIF heavy." The old front page was still mostly setup instructions,
with screenshots of the first desk. I moved a six-loop visual tour to the front:
the handwritten newspaper name, day/night palette, complete burger, expandable
learning notes, honest source failures and the phone-sized reading routes.
Detailed local preparation instructions remain available, folded rather than
deleted. The old desk images remain explicitly historical.

A prettier demo could not justify publishing someone else's feed stories or
inventing a headline. These are fresh recordings of the actual public interface
at source `1a25500`, using original artwork/educational notes, an empty Saved
shelf and the browser's real unavailable-feed states. There is no transport
interception, imported publisher content or local API. The carousel clip shows
the preference switch, not a fictional populated carousel. The phone recording
is touch-enabled Edge emulation, not a physical-device claim.

The first opening frames caught a low-contrast transient, so I retook only the
masthead and phone clips after allowing the actual interface to settle. Shared
palettes and unchanged-frame coalescing keep six real loops to 1,679,667 bytes.
All encoded frames decode, every README image reference resolves locally and
GitHub's GFM renderer accepts the document. Sampled decoded contact sheets were
visually inspected; this is not exhaustive frame-by-frame or human acceptance.
The source/hash/duration manifest travels with the GIFs.

The original running checkout also held two unpublished December 8 diary/review
entries. They are preserved below with their actual dates instead of being
silently left behind. Next's generated development-route declarations stay local;
the running checkout and its app processes were not rewritten for this task.
No new inference, app implementation change or fresh application deployment is
implied by this documentation showcase.

## 2026-12-10 - A public page could read a personal feed

The replacement hosted run passed, then the static artifact actually reached
Pages. That was not the final check. The anonymous URL still had to load its
routes, original branding and all thirty licensed handwriting assets without
calling the developer's local API. Eight routes and every font/hash/license
passed against the deployed bytes. The release identity is `1a25500`,
run 48378667716 and deployment 8419588957, not a later documentation commit.

Direct publisher requests still failed in these browsers; their exact
CORS/network cause was not independently established. Instead of hiding that
behind a proxy or shipping a copy to everyone,
I used the explicit personal-file path with one actual BusinessLine Economy
download. An early attempt was correctly refused while requests were active.
After waiting, the 49,405-byte file produced forty admitted stories in both a
fresh desktop browser and a touch-enabled phone-sized browser. Their displayed
headline matched the source XML; all three modes, the full menu and saved-story
reload remained usable.

The owner's latest correction survived the actual target too: clicking or
tapping outside settings closed it without losing search, and Escape returned
focus. Both real rendered states were inspected privately, with no page error,
page overflow or loopback API request. This is a working browser-only personal
RSS reader, not automatic eleven-feed coverage or authenticated imported
provenance. No new Copilot call was used; the local allowance stayed six of six.
Physical-device and human acceptance, broader model-quality review and refreshed
reviewed PDF/offline book/journal editions remain separate from this release.

## 2026-12-10 - The release had to survive another machine

The first promoted source passed all55prepared-reader cases locally, but its
GitHub Chromium run passed53and rejected two visual checks. At320px, the final
badge extended1.3125pixels beyond its rail. A theme test also sampled an unchanged
background while the icon was animating. Neither failure justified publishing
an unverified artifact or adding a tolerance that hid the original requirement.

The narrow rail now uses slightly tighter horizontal gaps, retaining badge
padding, text size, arrows and the requested space below it. Its test also uses
a portable Arial fallback and measures both bounds in one browser frame after
resize settles. The theme case samples the actual palette and orbit transitions
at half their own durations, rather than assuming a120mswall-clock wait lands
inside both animations. It still requires both transitions to be running and
the sampled color to differ from both endpoints.

The same run spent10minutes44seconds fetching36MBof Linux browser dependencies.
That observation also exposed the separate static job's ten-minute deadline as
insufficient. Verification and static jobs now have bounded30-/20-minute
ceilings; neither browser gate was removed. The isolated rebuild first exposed
an unrelated qualification-environment boundary: Turbopack would not resolve
shared dependencies outside its inferred snapshot root. An explicit ancestor
root was added only to the two ignored validation snapshots, not the application
configuration or active reader. Both rebuilt artifacts then passed their full
55-/10-case production suites, plus source lint/types. A fresh hosted run is
still required; local success does not erase the first Linux failure.

## 2026-12-09 - The old stories needed their original identity

The batch upgrade had preserved every cache byte, but the reader initially had
no completed stories. The installed Copilot CLI had advanced to1.0.124 while
reviewed narratives still identified1.0.122 or1.0.123. Because that revision is
part of the source fingerprint, an unchanged file was not enough: the new
reader was asking it a different question.

The repair is deliberately narrow. It checks the current identity first, then
two explicitly reviewed older auto/balance revisions, recomputes the original
source fingerprint and validates the whole result. It never rewrites an old
receipt, accepts a changed excerpt or gives one HPE URL another URL's narrative.
The actual HPE archive contained multiple slugs for the same article number;
only an exact matching source qualifies. A combined follow-up probe aborted
on404 without recording which URL failed, so its initial attribution to AKSI
was not established. Subsequent individually identified requests, rather than
that assumption, became the release evidence.

All118backend tests and solution formatting passed before the controlled
activation. The real API then returned six completed current stories, and each
exact URL looked up successfully. Separate archived AKSI, copra and matching HPE
requests also returned200; HPE kept its original1.0.122 receipt. Both caches and
the durable six-of-six allowance remained byte-identical to their recovery
copies. No replacement story or new inference was purchased. This restores
reviewed cached reading, not automatic readiness for the194pending sources or
permission to restart preparation.

## 2026-12-09 - The settings should get out of the way

The owner's screenshot showed the RSS, search and topic panel still covering
the reader after they clicked elsewhere. It was an ordinary native disclosure,
not a light-dismiss popup: moving focus was not enough, particularly when the
outside target could not take focus at all.

The correction closes it on outside mouse or touch input without swallowing
that action. Inside searches and filter choices remain usable; reopening keeps
the current choices. Escape closes it and returns to the settings trigger.
Desktop and touch-enabled phone regressions deliberately click nonfocusable
edition text, then check preserved search and a Next click that both dismisses
the popup and advances the story. Those two cases and existing filtering pass,
with lint/types. The first combined production rerun exposed an older test
that still expected settings to remain open after Next, plus a timing-sensitive
theme midpoint assertion. The former now explicitly checks closure and reopens
the picker before changing feeds; the theme case passed unchanged when focused.
The subsequent complete prefixed production rerun passed all55reader cases,
and the separate browser-only RSS artifact passed its10cases. Hosted delivery
still requires the actual publication/readback gate.

## 2026-12-09 - Files can be ready without buying another call

The owner wanted a visible pipeline: collect stories, write an input file,
process a batch, write an output file, then validate each result separately.
It was not permission to renew the already exhausted Copilot allowance.
When offered a bounded new batch or no calls, they chose none.

That choice changed the migration itself. After qualifying the backend, I
stopped only its identified local helper, backed up the archive and both
caches, and started the new binary against the same content root. Its durable
budget began at six calls already consumed out of six. Real source collection
then staged two complete stories in a25,212-byte input within the configured
four-story ceiling and prompt bound. No model launched, no output appeared,
and no story-attempt journal was created. The cache bytes remained intact.
Follow-up readback exposed a different gate: the newest window had no ready
stories and known archived lookups returned404 despite healthy process/source
receipts. Preserving bytes had not established usable compatibility. The exact
identity/default boundary was investigated rather than spending on replacement
stories or silently changing the cache.

The interesting failure boundary is now a sibling, not the entire batch.
One invalid result must not discard a valid neighbor, and a crash after a
completed output must not buy the same work again.110 backend cases cover
those rules with real files and a fake command; they do not establish the
quality or latency of actual multi-story model output. That remains deliberately
unmeasured rather than quietly spending against the owner's decision.

The two frontend modes were qualified separately too:53 production prepared
reader cases and10 browser-only RSS cases. My first API-suite command omitted
the export's base path and reached the wrong root. Supplying the same prefix
to the runner corrected the actual mistake without changing an assertion.
The static reader's source panel also stayed contained and natively scrollable
in short desktop and phone windows while the burger remained usable above it.
Hosted publication and refreshed reviewed book/journal editions are separate
remaining receipts at this scene's cutoff.

## 2026-12-09 - The menu had become a pile of controls

The newspaper name had grown, the last word could change handwriting twice a
second, and the optional3D reader finally rotated real neighboring cards.
But the owner's next screenshot exposed something much simpler: the burger
looked unfinished. The3D and lettering buttons sat beside each other as inline
elements, with their explanatory note and market selector below. Everything
was technically reachable; it was not properly listed.

I separated destinations, reading preferences and source links. Each preference
now gets its own full-width row with a44px target and a right-aligned state.
The font note belongs below its control, not between two crowded buttons.
The panel scrolls inside short windows and opens directly below the burger;
an old phone-specific offset no longer sends it another64px down the page.
Escape returns focus, and following a destination closes it.

The preceding correction was equally specific: double the tea-and-newspaper
icon, not the whole name, and lift the edition and theme/menu to the sides.
Desktop name type stays104px. The icon doubles to128x160 CSS pixels, with
68x92 on phones; intermediate widths adapt without losing native reading space.
The first320px check found a4.7px centering error caused by the grid's implicit
minimum width. Giving that track an explicit zero minimum fixed the actual
layout rather than relaxing the check. Nine focused cases then passed, and
I inspected the actual phone menu and original-branding-only header crop.

The earlier header refinements also taught a more visual lesson. Removing its
painted background had left the old blur active, so passing headings hit an
abrupt horizontal seam. Two feathered backdrop layers now fade before their
edge, while the lettering stays crisp. Thirty licensed local font subsets use
measured ink inside one fixed slot, avoiding a header that jumps twice a second.
None of these checks means the owner has accepted the finished appearance.

## 2026-12-09 - A browser is not the local feed collector

The owner asked to publish the redesign and make the static version a useful
RSS reader without a local parser. The first important check was not another
successful server download. A fresh browser on the actual GitHub Pages origin
tried all eleven configured Mint/BusinessLine feeds; every browser fetch failed.
Those failures establish browser access restrictions, not nonexistent feeds.
An HTTP200 from the local collector cannot make a cross-origin response readable.

This sets an honest boundary for the static redesign: parse readable RSS in
the browser, show explicit failures, and support personal XML-file import
without a hidden proxy or a published copy of publisher feeds. Automatic
retrieval of all eleven is not something these results justify promising.
The owner separately approved replacing local one-story Copilot calls with
persisted batch input/output and individual validation. Those implementations
and the requested deployment were still in progress at this scene's cutoff;
no new inference allowance or successful Pages release is being implied here.

## 2026-12-09 - Give the paper a masthead

The owner's finance-newspaper reference changed the header's direction.
Instead of the small coffee-mark app bar, they wanted the recognizable weight
and hierarchy of a newspaper. I used an original centered serif name, fine
horizontal rules and a compact strip of section links, not the reference
publisher's logo, stories or advertising. Light mode reads like warm paper;
dark mode keeps the same ink-and-rule hierarchy in the existing palette.

Desktop now shows the six principal destinations directly. Phones keep the
centered name and the familiar menu, with market selection, sources and every
destination still inside it. The animated sun/moon control remains on the
navbar. No invented edition number, date, ticker or financial observation was
needed to make the header feel like a paper.

There was a practical consequence: a taller masthead must not undo the owner's
just-corrected bottom spacing. I made the header and card share one responsive
height reservation, and accounted for it in the short-window menu too. The
actual desktop and phone cards still keep their actions in place through
Next, with small bottom gaps and no visible scrollbar.

Fourteen affected browser cases and lint/types pass. Actual light/dark desktop
and light phone reading produced no writer requests or page errors. I inspected
the header comparison and full phone view. The first banner-capture selector
also matched the article's header and stopped explicitly; scoping it to the
semantic site banner fixed the harness and kept report content out of the
public documentation crop. The source book and README include only our own
rendered masthead, not the supplied newspaper image. Human aesthetic approval,
physical-device and production-export gates are still open.

## 2026-12-09 - More channels, without pretending a feed is a finished story

The owner asked for at least five more RSS feeds. Simply collecting URLs would
have been easy; the useful change was finding offered feeds that were both
working and current within the existing personal-use boundary. Mint Money,
Industry and Technology worked immediately. Three proposed BusinessLine
additions returned403, so I left them alone rather than trying another identity
or scraping their pages. Mint Insurance returned XML but its newest sampled
item was too old for this reader's current-news window. Mint AI and News supplied
the remaining two current channels.

I added those five to both the compiled backend and browser catalogue. News
already had a legacy archive allowance; promoting that same URL preserves old
saves rather than introducing a second identity. Cross-listed stories keep all
their feed memberships, and choosing a channel still filters the existing
response rather than making another provider request.

The operating change mattered too. Editing the picker alone would have left
the running API fetching six channels. After qualifying an isolated build, I
stopped only the identified owned API, backed up its archive and two caches,
and replaced it with the eleven-feed build using the same state. A reviewed
shared six-call allowance bounds additional Copilot preparation and analysis.
No native model, public deployment or publisher-rights expansion is involved.

The first actual receipt reported all eleven feeds available and200 eligible
stories, the existing cap. Only one cached story was immediately ready; the
other199 still needed complete Tea and ELI5. More incoming news can push older
stories out of the current window without deleting their archive. That is why
working source coverage and readable-card count are separate claims, and why
an empty new selection must stay honest instead of showing invented content.

The later real-browser check found four ready cards, including a new Money
story whose original link matched the receipt. The other four new choices
correctly showed no matching prepared stories, and the chosen News filter
survived reload. Reading and filtering made no writer requests or page errors.
The shared six-call allowance is exhausted now; the remaining queue is paused,
not quietly promised to finish. Source refresh continues independently.

## 2026-12-09 - Keep the scroll, lose the scrollbar

The owner followed the fixed-card change with a simpler direction: do not show
the scrollbar. I removed the decorative thumb and its reserved gutter rather
than hiding overflow or changing the card height. The reading pane still uses
native scrolling, its accessible keyboard focus and the existing pan/zoom
contract. The narrow badge-gap compensation is no longer needed.

The owner's next screenshot exposed another constraint: the960px maximum
stopped the card growing on a tall window and left a large strip below the
buttons. I removed that ceiling while retaining the viewport calculation,
short-window minimum and bottom action space. This uses the available height
without changing typography or making different stories resize the frame.

The actual tall reader now leaves16px beneath the buttons, with a1070px
card that stays the same through copra and AKSI. I checked the screenshot
with the test browser's automatic scrollbar hiding disabled, so the clean
edge comes from the interface itself. Opening and moving through the real
stories made no writer requests or page errors. The focused reading, badge
and tall-window cases pass alongside lint/types.

The prior visible-thumb screenshots and drag qualification remain historical
evidence, not a depiction of this revised interface.

## 2026-12-09 - The next button should not chase the story

The owner's paired screenshots made the problem concrete. A long copra story
filled a tall card; the following, shorter HPE story pulled the card's bottom
and Next button upward. Keeping the type comfortable had solved the earlier
density complaint, but natural content height made the controls a moving target.
The new request deliberately changes that earlier page-flow choice: keep the
card size steady and scroll inside it when necessary.

I separated the carousel stage from the amount of prose it contains. The stage
now takes a viewport-adaptive height, and the article inside owns native vertical
scrolling. Expanded ELI5, Investor Mode and source receipts stay in that same
pane; the action bar remains outside and beneath it. The end screen uses the
same space. There is no text clamp, smaller body type or duplicate story copy.
Newly opened and revisited cards begin at the top.

The scrollbar is a quiet rounded accent gradient with a transparent track,
rather than a bulky rail and arrow buttons. It remains a native scrollbar,
with keyboard focus, wheel and thumb dragging; system colors use native styling.
The first geometry run found a cost of reserving its width: ETERNAL extended
about two pixels beyond the320px badge rail. A slightly smaller badge gap fixes
that without squeezing the prose or relaxing the existing fit assertion.

Fourteen focused browser cases plus lint/types pass. They cover long/short
stories, all navigation/save/undo/end transitions, expanded modes, native
reading, enlarged text in a short landscape viewport, text selection, swipe
guards, reduced motion and system colors. Actual four-story reading also keeps
the action bar at the same position throughout desktop and phone responses,
with complete text and no page errors or writer calls.

There was a separate visual-testing trap: the first headless captures hid the
native scrollbar even though its computed styles were present. Removing the
test launcher's hide-scrollbars flag let me inspect the actual themed thumb
and drag it without advancing the story. The final dark-desktop/light-phone
comparison was inspected privately. Physical touch, Safari, screen readers and
the owner's aesthetic approval remain separate gates; no backend generation,
service restart or public deployment was needed.

## 2026-12-09 - Let the badges stand away from the page

After correcting arrow colors, the owner wanted the badges to feel as though
they floated above the page and might pop out of the screen. More glow alone
would only make them brighter, not give them a visible relationship to the
surface underneath.

I added a small colored lower edge, a soft cast shadow and a restrained highlight
across the face. The badges have depth at rest, including on phones. Hover or
keyboard focus lifts them a little further; pressing brings them back toward
the page. No idle bobbing or new animation library was needed.

The important constraint was the reader, not the effect. Transforms preserve
the existing reserved badge row and headline position. Reduced motion keeps
static relief but removes the lift/scale; forced colors keeps the operating
system's simpler foreground and border. Bright matching arrows and square
corners remain. The raised focus ring also needs room inside the scrollable
badge track: extra top clearance keeps that outline visible without increasing
the track height, and keyboard focus does not enlarge the badge horizontally.

Three focused appearance/alignment cases and lint/types pass. An isolated
actual-news phone reader captured AKSI at rest and on hover in both themes;
the comparison was inspected with no writer calls or page errors. This verifies
the implemented treatment, not the owner's final aesthetic approval. No model
generation or service restart was required.

## 2026-12-09 - The arrows were borrowing the wrong ink

The owner wanted the arrows to be bright versions of the badges beneath them,
not black or nearly black. The badge backgrounds and glows already knew their
direction, but the SVG triangles inherited the same text color as the label.
That made light-theme arrows dark even when their badge was clearly green or red.

I separated arrow color from label ink. Dark badges now have bright green or
pink/red highlights, and light badges use vivid matching green/red with readable
contrast against the pale fills. The neutral triangle stays in its own muted
color family. The operating system's forced-color mode still owns its foreground;
decorative color must not defeat that accessibility choice.

The first expanded browser check caught the existing theme fade halfway through,
not the settled light palette. Waiting for the actual motion flag to clear kept
the new brightness/hue/3:1-contrast checks meaningful without weakening them.
Three focused appearance/alignment cases and lint/types pass. Actual AKSI badge
crops were inspected in both themes in an isolated phone reader, with no writer
calls or page errors. Geometry, disclosure and stock-direction meaning did not
change; no additional model generation or service restart was needed.

## 2026-12-09 - The missing badges were asking the wrong question

The owner brought back the AKSI Aerospace proposal: a planned ₹100crore
Telangana facility, with more than750jobs expected over three years. Did we
really think no stocks could be affected? We had not reached that conclusion.
The app had only failed to find a name in its small instrument directory.
An empty row was concealing the difference between no match and no analysis.

I kept source-name matching, but stopped asking it to perform economic
reasoning. A separate backend Copilot pass now considers competition, suppliers,
demand and other transmission channels. It can name equities outside the
article, then checks the exact symbol/company pair against the official NSE
equity directory. Every hypothesis has to explain its mechanism, necessary
condition and a concrete way it could fail or be immaterial. Finding the
company on the exchange does not verify that mechanism.

The first real AKSI pass still returned no candidates. It treated absent
contracts and product details as a reason not to propose anything. That was
the same useful distinction the owner had been asking us to make: a hypothesis
is conditional precisely because execution and sourcing are not established.
After correcting that instruction, Copilot proposed Dynamatic Technologies
as a possible competitor and MTAR Technologies as a possible component supplier.
Both are indirect, low-confidence ideas. AKSI would need to build the facility,
overlap the relevant products/customers or award suitable outsourced work.
Different products, in-house production, other suppliers or small scale could
erase either effect. No AKSI relationship was discovered or claimed.

Official company pages corroborated the broad aerospace-manufacturing
capabilities during this review, not the proposed economic effects. The normal
runtime does not perform that independent company research: it labels business
context as unverified AI background. Copilot retains no shell/web tools. This
is conditional discovery from a headline and RSS excerpt, not a fully researched
investment report or a prediction of the next price move.

## 2026-12-09 - A simple explanation must explain the story

While that work was underway, the owner pointed to ELI5's message about hearing
only the name of a game. The following refusal said we lacked enough detail.
It was honest about the old keyword template, but useless for understanding
the actual news. Tea was being generated; ELI5 was still falling back through
a different deterministic path.

I made ELI5 part of preparation itself. Every new ready card now needs two or
three short, source-anchored paragraphs explaining who did what, unfamiliar
terms and any helpful everyday comparison. A proposed facility can be compared
with planning a workshop, but the explanation must return to AKSI, the amount,
the expected jobs and the three-year period. It cannot stop at the imaginary
workshop. Tea keeps its separate gossip voice; Investor keeps its notes.

The owner also reiterated that Tea must feel like a proper, funny gossip story.
The first five refreshed samples remained too caution-heavy. A later HPE ELI5
used a calculator analogy that blurred a wider product range with more units.
It was regenerated, not quietly treated as an acceptable explanation. The new
contract keeps important qualifications while discouraging repetitive warnings,
and asks for natural slang, subject-specific jokes and a story-shaped payoff.
This is an editorial direction, not a claim that the owner has approved the tone.

Fourteen bounded development calls covered the analysis/writing attempts.
Five reviewed story entries and the reviewed AKSI analysis were imported only
with the old owned API stopped; the old state and build were preserved. The
new isolated API used one additional shared-budget call, then paused. Tea/ELI5
and stock analysis share the same process slot and allowance, so adding another
worker cannot silently double remote usage.

The actual desktop and phone readers now traverse five current stories and
the older saved HPE version with their exact prepared Tea and ELI5 paragraphs.
AKSI shows compact red/down DYNAMATECH and green/up MTARTECH hypotheses above
the story, including detail and Saved views; Investor exposes the conditions
and countercases. The old HPE observation receipt stays unchanged. There were
no browser writer requests or page errors.93backend cases,57frontend unit
cases/lint/types and eight affected browser cases pass independently; actual
AKSI desktop/phone images were inspected privately.

The remaining limits are real: the inputs are thin RSS, a listing is not a
verified commercial link, and no small sample can guarantee humour or factual
quality for every future story. Human tone acceptance, broader semantic/device
and production checks, public rights and reviewed PDF/offline book/journal
editions remain open. No native model or public deployment was activated.

## 2026-12-09 - Tea was working, but it still was not Tea

The HPE story finally arrived with a completed narrative, yet the owner called
it out for sounding like an analyst's report. Their preferred version sounded
like a funny friend explaining corporate drama over coffee. The correction
was specific: natural slang and emojis, useful everyday comparisons, connected
storytelling and an entertaining ending. "Keep the facts serious, make the
delivery unserious." The problem was no longer connecting the writer. It was
what we had told the writer to be.

The old instructions explained much of the result. They demanded80-140words
covering what happened, why, shareholder relevance and what to watch. Even a
more cheerful rewrite would still march through those four jobs. I separated
the actual Tea from those notes. Tea now has its own3-5paragraphs; the formal
event/cause/holder/watch material stays available in Investor Mode. The default
read no longer has to end with homework for shareholders.

The owner's example was a voice reference, not a new news source. Our actual
HPE RSS excerpt said the locally manufactured compute portfolio was doubling
and networking opportunities were being evaluated. It did not supply the
example's server percentage, four networking areas or AI-boom explanation.
Those details could not be imported just to make the answer livelier. The
new explanation uses a cafe menu to distinguish more product choices from
twice as many units, and a group chat to explain networking while preserving
its still-under-evaluation status.

The first four real Copilot samples passed the structural checks and still
sounded too restrained. I rejected that batch and strengthened the voice,
including subject-specific jokes rather than a single obligatory slang word.
The next review found a different failure: a GDP narrative silently gave a
forecast a full-year period that the source had not supplied. Its JSON and
quote anchors were valid. Its meaning was not. I rejected that sample too,
made the independent-period rule explicit and regenerated only that story.
The revised version keeps the forecast separate from the dated actual figures.

Nine development calls and one deliberately budgeted background call used the
existing remote Copilot account. Four reviewed results were merged into the
preserved cache while the old owned API was stopped. The new API used separate
build output and the original archive, then paused after its one additional
attempt. Neither the parked native model nor public hosting was reactivated.
Changing prompt identity prevents the old analyst-style cache from quietly
standing in for the new Tea.

The actual saved HPE story now shows the new paragraphs while keeping its
original15:12IST publication and16:01IST archive observation. Reopening it did
not pretend to refresh the news. Separate desktop and phone browsers traversed
the four currently prepared stories, revisited Previous, opened both HPE
variants and checked the exact original excerpt in Investor Mode. Their Tea
matched the API paragraph for paragraph, with no browser writer calls, page
errors or horizontal overflow. The final HPE desktop/phone images were inspected
privately.80backend cases,53frontend unit cases, formatting/lint/types and eight
affected browser cases pass independently of that actual-source check.

This is a delivered writing correction, not the owner's approval of every
sentence or a guarantee of future humour and accuracy. Thin RSS may warrant
less than the normal200-350words; padding is not better reporting. Broad factual
review, physical-device and production qualification, public source/inference
rights and reviewed PDF/offline book and diary editions remain open.

## 2026-12-09 - Less scrolling was not permission to make it cramped

The next request was to reduce the up-and-down travel needed to read a card.
I first tightened the padding, headline and narrative considerably. It did
make the cards shorter, but the owner immediately corrected the result:
"na it feels to cramped now, please keep it comfy". A smaller screenshot was
not the actual goal. The reader still had to feel comfortable.

I kept the useful width on desktop and let the publisher and timestamp share
a row when they fit. Then I brought back larger narrative text, breathing room
between paragraphs and comfortable controls. The final body is 18px on desktop
and phone, with generous leading. Long stories remain long enough to read:
there is no clipping, shortened Tea, fixed-height card or second scrollbar.
ELI5 and Investor Mode stay available beneath the complete narrative.

Testing found a less obvious consequence of changing the layout. A deliberate
padding drag began selecting the category as the card moved. The reader's
selection guard then cancelled the swipe, exactly as it was supposed to for
someone copying text. A native pointer trace made the cause visible: "COM"
grew into "COMPANIES". I made only the container's empty space nonselectable,
explicitly retaining native selection in its content. The regression now
selects a real Tea word before checking the protected state, then clears it
and verifies the deliberate swipe.

For the final comparison I used three actual prepared stories, applying the
previous committed stylesheet and the revised one to the same mounted content.
Card heights fell 26-31% on the 1440px desktop and 14-18% on 390px/320px phones,
while all four paragraphs stayed exactly equal. That smaller reduction than
the rejected dense version is deliberate. It is not a promise that every
story fits one screen or that the owner has accepted the final appearance.

52 unit cases, lint/types and 14 related browser cases passed. Actual Previous
and Investor access remained intact, with no writer requests or page errors.
Final desktop and 390px images were inspected privately. Physical-device,
screen-reader and owner acceptance, production export and reviewed PDF/offline
editions remain open; the public Pages desk is unchanged.

## 2026-12-09 - Next no longer means gone

After the instrument badges, the owner wanted to return to a story they had
passed, with an outside back button and a proper left/right carousel feel.
Then came a second small but important request: show how many cards are in
the Brief. The reader already kept its response's ordered URLs; it had only
exposed one-step Undo. Reusing that order made repeatable Previous possible
without another archive or a growing copy of the news.

I kept the existing gesture meanings. Right still advances; left still saves
before advancing. Previous gets its own visible button above the card, beside
the current/total count. At the end it returns to the last story, and the total
never grows an imaginary extra card. Changing the feed, search or topic begins
a new selection; this is not yet a permanent reading history.

The motion needed more care than adding a class. A released card should leave
from where the finger or mouse has taken it, not snap home before flying away.
The exit now captures that transform first. Incoming and outgoing directions
reverse for Previous, while a lock prevents an impatient repeated action from
skipping another story. Failed saving still means no navigation. Reduced motion
uses the same commands immediately, and enabling it during motion settles the
owned animation rather than leaving the reader busy.

The first checks also exposed assumptions in the older tests. Exact badge
geometry was being measured while the new card was still rotating and scaling;
the corrected check waits for the real settled state and keeps exact equality.
The first keyboard case pressed Previous while the control was explicitly
busy. Waiting for availability made the intended repeatable-focus check honest;
a separate case deliberately repeats input during motion and confirms it is
ignored. Filter changes during a paused outgoing animation cancel the old
callback and reset the new count.

All12 related browser cases and52frontend units/lint/types passed. A separate
browser used the actual prepared news response, not intercepted fixtures: seven
stories were available at that observation, repeated back/forward worked, and
the right-swipe exit started at the same180px displacement as the drag.
Desktop dark and320px light captures showed both outside controls without page
overflow. No writer request or page error occurred. Real touch, Safari,
screen-reader and owner visual acceptance remain open, as do the existing
production-export and reviewed PDF/offline-edition gates. No public deployment
is part of this slice.

## 2026-12-09 - The missing badges were not just a styling problem

The owner wanted square, softly glowing stock badges with arrows after the
names. Then they pointed to the earlier real-story screenshot: why were SENSEX,
NIFTY and ETERNAL all missing? The old directory held ten companies and none
of those identities. A better border could not display something the source
matching had never recognized.

I expanded the reviewed subset to17equities and two benchmark indices, keeping
index identity separate from company identity. That distinction also changed
what the writer receives: a benchmark has readers tracking it, not shareholders
of an imaginary company. The subset is still incomplete; it does not establish
which unnamed companies are economically exposed to every story.

The arrow needed its own distinction. A headline reporting a rise is evidence
of that dated observation, not proof the price will rise next. The new badges
prefer an explicit reported move and say so in their accessible labels and
disclosures. Otherwise the existing conditional interpretation remains. A grey
right arrow means unclear, not unaffected. Earnings growth alone cannot turn a
share-price badge green.

Live qualification uncovered another problem before this slice could ship.
Three of six Copilot attempts had valid final answers, but the CLI had first
emitted empty reasoning-only messages. The adapter counted those as answers
and rejected the real ones as duplicates. I narrowed the correction to empty
unphased messages after tool checks; malformed phases, tools and genuinely
duplicate answers still fail. The next bounded run published the requested
story with its new instrument metadata without weakening narrative validation.

The first light-theme screenshot was taken during the palette transition and
was not evidence of final light styling. Waiting for the actual animation to
finish fixed the qualification, not the theme. The320px capture also showed
ETERNAL clipped in the existing horizontal rail. Compact small-phone spacing
now fits these three short names together while retaining scrolling for longer
company names and the fixed52px header track.

The final actual reader showed SENSEX, NIFTY and ETERNAL above the category,
all with source-reported-up arrows. It retained four Tea paragraphs and the
exact Investor excerpt, with no writer requests or page errors. The last
captured receipt had nine ready stories; changing publisher headlines can
invalidate a previously ready entry while preparation is paused.79backend
tests/format and52frontend units/lint/types passed. Five affected browser
cases passed, followed by the four badge cases again after compact spacing.
Desktop dark/light and mobile captures were inspected privately, not published
as licensed news artwork. The voice and broad semantic reliability remain
unaccepted; an exact source anchor still cannot guarantee a well-phrased
distinction between an index level and a point change. No new Pages deployment
or reviewed PDF/offline edition is claimed.

## 2026-12-09 - The model answered correctly; the terminal broke its answer

The next instruction was practical: park local models, use Copilot for now,
push the work first, and remove what had been installed. I pushed the ready-first
checkpoint as `ebc0dc9` before touching the native installation. Then I removed
the exact owned runtime and remaining model directories:4.44GiB across57files.
The source archive and generated-story cache survived unchanged through cleanup.
The native research stayed in source; the running model did not.

Copilot authenticated through the existing OS keychain after the new private
profile was given only the existing account selectors. That success was useful,
but it did not mean a story could be delivered. The first news attempts failed.
Looking at the actual model-visible message showed that my stdin assumption
was wrong: the ordinary prompt had not brought the schema and source with it.
I changed the input to one explicit, bounded argument instead of guessing at
what the model had received.

The next failure was more surprising. Copilot's own event log contained a
complete, valid story, while the app still rejected invalid JSON. Its
human-readable terminal output had wrapped long lines inside quoted strings.
The model's answer and the bytes consumed by the application were not the same
thing. Stripping line breaks would have hidden that boundary problem and risked
changing evidence. The fix was to consume the CLI's machine event stream and
require a finished final message, completed turn and successful result before
running the existing strict story validation.

The corrected run finally prepared six real stories without failures. The
reader opened and advanced completed Tea without asking the writer to do more
work. Investor Mode retained the original excerpt, and the new receipt made
an important tradeoff clear: the app is local, but Copilot inference is remote
and uses the account's quota. After six attempts the worker paused visibly in
the receipts rather than spending indefinitely. A restart resets that budget;
it is not a daily or monetary cap.

The final backend gate passed77tests, with49frontend unit tests, lint/types and
five affected browser cases. An additional browser session used actual news,
not fixture responses, checked the first two stories and original excerpt,
and inspected desktop and320px views without page errors or writer calls.
Earlier selector ambiguities had been corrected separately; that is not
retrospectively one clean full-suite run. The six generated stories were also
compared with their supplied source text. That small check does not settle
the larger question of writing quality or factual reliability, and the owner
has not accepted the voice. The local Copilot path now works; broad review,
hosting rights/costs and refreshed PDF editions remain separate work.

## 2026-12-09 - The story should be ready before the reader arrives

The owner sent the part of the reader that still defeated its purpose: the
Tea heading followed by "Brewing the story..." Connecting a model had made
generation possible, but it had put the wait directly in the reading experience.
Opening the app was still asking the reader to wait for its central feature.

I moved preparation behind publication. A server-owned worker collects the
reviewed RSS metadata, reuses compatible cached narratives and generates missing
ones serially. Only completed, contract-validated stories enter the reader;
the news response carries their Tea, rather than asking the browser to request
it separately. An actual API read returned four completed stories in134ms while
152others remained pending and a timed-out generation stayed unpublished.
The66backend tests and47frontend unit tests passed, with formatting/lint/types.
The old browser fixtures had not yet been migrated, so this was not end-to-end
acceptance or a finished delivery.

Then the owner changed the immediate runtime choice: park the local model,
use Copilot for this personal local app, push the current work first, and remove
the installed native server and weights. That is a deliberate change in scope,
not a claim that the earlier local inference never worked. At this checkpoint
the Copilot adapter is still to be built. The native source and research remain
as future options; the requested runtime cleanup follows the pushed checkpoint.

## 2026-12-08 - Finally connecting the writer, and discovering that JSON was the easy part

The owner came back to the same missing feature: Tea still said the writer was
not connected. That was the central promise of the app, not an optional polish
item. The next step had to be an actual story appearing in their reader.

The earlier resource snapshot had become stale. More RAM was available, and
correct public model paths worked without credentials. The apparent missing
runtime had another explanation: GitHub's latest-stable endpoint selected an
assetless release, while the actual CPU builds were in the release listing.
I pinned the runtime and licensed weights and checked their hashes locally.

The first4B model answered, but that was not the breakthrough it appeared to
be. Its JSON omitted required quote anchors. Constraining the schema fixed
that problem and exposed the more important one: the model guessed a company's
industry and invented a timeframe. A second review by the same model did not
reliably remove unsupported claims. A newer4B trial confused a sale of existing
shares with dilution. Those trials stayed outside the user's archive. I removed
the expensive blind review pass rather than calling it a factual safeguard.

The bounded larger-model trial used Qwen3.5-9B with a three-bit quantization,
four low-priority CPU threads and a private native server. The final prompt
keeps partial sales distinct from full exits and missing evidence distinct
from evidence of no effect. None of that makes model prose independently true.
Investor Mode still owns the original excerpt, report and interpretation receipt.

The live reader now asks for missing Tea automatically for its active story,
not every card in a list. A failed request stops and leaves an explicit retry;
revisiting a completed story reuses its cache. I also removed an integration
trap: the browser treated the old prompt version as the only valid protocol,
which would have rejected the new writer despite a valid evidence structure.

In an isolated real browser, an actual HDFC Bank departure story finally
produced all four paragraphs without interception or substitute input.
Generation took77.5seconds; the following cache read took24milliseconds.
A real BusinessLine share-sale story took49.7seconds and did not invent
dilution. The CPU cost is visible: this is not instant first-time writing.
A5.93GiB model working-set sample with2.36GiB free system RAM is evidence from
this shared laptop, not a promise about a cheap server.

The full local gates passed60backend cases,47frontend unit cases and23browser
cases, plus formatting/lint/types; the production-prefix case remained
intentionally skipped. The new retry test first matched Next's route announcer
as well as the actual error; scoping it to Tea corrected that test ambiguity.
The first ad-hoc browser probe also selected an uninstalled bundled Chromium;
using the repository's installed Edge channel fixed the harness, not the app.

The remaining tension is writing quality, not a disconnected runtime.
These few stories do not establish broad factual reliability or the owner's
approval of the voice. The local model and API now stay available through
repeatable startup helpers, preserving the existing archive. No paid provider,
external inference, public deployment or reviewed PDF edition was added.

## 2026-12-08 - A badge should not move the headline

The owner sent two reader screenshots: the no-stock card began higher than the
card with an HDFC Bank badge. The badge was correctly above the category, but
its conditional presence added a whole row to the reading layout. Advancing
between stories changed where the eye had to find the headline.

The new layout checks reproduced52px of movement on desktop and narrow mobile.
Instead of inserting a dummy badge, Brief now reserves one CSS grid track.
The badge component still returns nothing when there is no recognized stock;
the category and headline simply keep their positions. Several badges remain
in that same track with native scrolling and keyboard access. Expanding their
conditions puts readable detail below the byline rather than above the title.
The badge rail is excluded from story-swipe handling so exploring it cannot
accidentally advance the news.

Both new layout cases pass, alongside the existing leading-badge and swipe
safeguards: five targeted browser cases in total, plus lint and types. The
checks include delayed badge arrival, three named stocks, keyboard access,
disclosure, Undo and dragging the rail. Actual unmocked Atomberg and HDFC-
mentioned stories have equal category/headline anchors; private desktop
no-badge/badge and320px captures were inspected without page errors or page
overflow. Different headline lengths still take their natural space.
The live review receives this correction; no new model, Pages deployment,
physical-touch qualification or human acceptance is claimed.

## 2026-12-08 - The gossip was still a summary, and then the writer was missing

The owner tried the India-US relations story and rejected the result. A lively
header and a publisher excerpt were still a summary; the intended Tea should
connect what happened, why, conditional relevance for shareholders and what
comes next. This changed the architecture rather than merely the adjectives.
The later instruction explicitly permitted an AI writer, superseding the
original no-runtime-AI restriction while retaining the prohibition on invented
reporting. ELI5 and detailed Investor Mode kept their separate jobs.

I added a server-side model boundary, four-beat evidence contract, explicit
generation action and versioned cache. Named-company badges now lead swipe,
detail and list cards. No recognized company means an empty space, not an
assessment error. Green/red describe a conditional possibility; grey does not
promise that a stock is unaffected. The ten-company reviewed subset is not
complete market coverage.

The first integration exposed my deployment mistake: the frontend had the
writer call before the running backend had its endpoint. The owner saw a
non-JSON404instead of a story. Building the new API in isolated artifacts and
switching the owned process corrected that mismatch. The honest result was
then JSON `not-configured`, not successful prose. A working endpoint is not a
working model, and a fixture-generated narrative cannot close that gap.

To make the app independently hostable, the new build script snapshots public
working source, builds the frontend separately from the active preview and
places it in the published .NET API. One local process can now serve the UI
and actual data without a Node production server. The first snapshot refused
the public environment-example filename; excluding that template preserved
the environment boundary without reading or copying secrets. Native release
qualification exercised eight HTML routes, same-origin API calls,160actual
stories including14with recognized companies, exact source evidence and320px
containment. Dark desktop and light mobile captures were inspected privately.

The model itself remained the unresolved part. A read-only resource snapshot
found2.9GiB free RAM and87%CPU load on this shared machine. That did not provide
a safely qualified margin for the4B experiment plus context/workspace.
The attempted model metadata/card URL also returned401; no credentials were
requested and no general platform outage was inferred. No model was downloaded,
no paid API activated and no other application's processes were stopped to
make room. Build page workers were reduced to two; the app's architecture is
ready for a prepared runtime, but no real narrative, speed/cost result or
owner tone acceptance exists yet.

The backend passed59tests and formatting; frontend46unit cases, lint and types
passed. The integrated browser attempt passed19cases, skipped its production-
export case and failed a narrow Learn navigation assertion during concurrent
build. The same case then passed unchanged in isolation; its cause was not
established. The earlier saved-archive assertion was genuinely stale: it
expected publisher text in absent AI prose. It now checks the exact excerpt
in Investor Mode instead of weakening evidence preservation.

After the final app edits, a fresh integrated run passed all20development
browser cases, with only the production-prefix case intentionally skipped.
The earlier navigation failure remains part of the record, not a diagnosed
bug. The final package independently served the eight real HTML destinations,
161actual stories in its later receipt and JSON `not-configured` with no
narrative. An initial smoke probe used nonexistent `/story/`, `/sources/`
and `/read/` paths; the actual detail destination is `/stories/` and returned
200. Only the bounded5103qualification helper was stopped. Issue17 and all17
Project memberships/statuses were verified; the writer workstream stays blocked.

The requested review URL remains3101with its separate5100API; when the tool
host no longer retained the earlier processes/listeners, verified absence
before restoring those owned services and their original archive. No Pages
deployment or main promotion occurred. Verona's last speech failed at the
audio-device/Spotify-ducking boundary; it was not replayed or repaired.
The canonical chaptered book and this diary source are current for this
milestone, but reviewed PDF/offline editions remain outstanding. MT-17 stays
blocked on actual inference and its qualification, not marked complete because
the surrounding software compiles.

## 2026-12-08 - Editorial engine and the three-depth correction

The revised editorial specification exposed a real model/presentation mismatch:
both readers showed prewritten concept.tea rather than a source-specific read.
A Fed headline could therefore receive index education. Built a shared bounded
event classifier, strict policy-action gate, full excerpt evidence records,
stable versioned patterns and a Fed/India association. Retained all qualifiers
instead of extracting a conveniently affirmative fragment. Receipt time is not
an editorial input; refreshing cannot jitter the selected voice.

The first version still put source disclaimers, quotation chrome, general
effects and research questions in Tea. The owner clarified: Tea is a quick
story/gossip, ELI5 is toys/friends/games, Investor Mode is the detailed destination
for effects, original reporting, RSS and receipts. Corrected the hierarchy,
not just the labels. Tea now contains an event opening and the short actual
publisher text; ELI5 has its own explicit illustrative play scenarios; Investor
owns attributed excerpts, original links, context, research, references and
diagnostics. Home collapses the latter two; detail retains keyboard tabs.
Source access moved into Investor Mode, superseding the earlier every-mode link.

No article body or independent verification source exists in this slice.
Tea therefore preserves supplied excerpt wording rather than pretending to
produce a novel verified full-article rewrite. Play examples are explanations,
not fictional news observations. No generative API, full-article scraper,
backend migration or static deployment was added. Chapter7 details this limit.

Final lint/types and43 unit cases passed. The full20-case browser attempt
passed16 and skipped one production-only case. Three failures were diagnostic:
an excerpt locator also matched hidden Investor content; quiet-view counting
included hidden receipts; six route loads plus return navigation exceeded a
30-second whole-test limit while US remained correctly selected. Scoped the
excerpt, tested visible clutter and allowed60seconds for the multi-route case.
The three exact cases then passed. This is coverage across the final attempt
and targeted correction, not a fictional all-green single rerun. Earlier root
--grep argument forwarding found no tests; direct workspace invocation fixed it.

Unintercepted isolated Edge read an actual BusinessLine open offer in all three
modes, with exact source-field preservation, toy-shop ELI5, original report,
v2 receipts, no page errors and320px containment. Actual desktop/dark Tea and
ELI5 plus mobile/light Tea captures were inspected privately. Verona0015/0016
completed fresh implementation/correction updates; this is playback evidence,
not proof the owner heard or approved the tone. Human editorial acceptance,
fuller licensed sources and physical-device qualification remain open.

## 2026-12-08, 15:15 IST - Six actual feeds, quiet Brief and sunrise/sunset navbar

The owner rejected the Brief's permanent market/navigation labels, slogans,
source diagnostics, swipe instructions and bottom disclaimer. Removed that
clutter from the default home instead of deleting underlying capability:
simple Refresh, icon menu for all routes/market/sources, collapsed RSS/search/
topic panel, story receipts in disclosure and Sources. Actual failures remain
visible. Added a quiet-default regression and retained short-height native menu
scrolling; corrected the action dock's safe-area override and filter-height
fallback during the scheduled rendered/architecture review.

The owner also asked for all available RSS channels by default and a choice of
individual feeds. Read BusinessLine's official directory and personal-use
terms; its Markets/Companies/Economy XML returned current records. Enabled those
three alongside Mint's three. Kept CNBC-TV18 disabled despite working current
XML because redistribution/newsreader rights were not cleared; did not bypass
Financial Express/Business Standard access denials or enable stale Moneycontrol.
Chapter6 preserves exact enabled URLs, source/rights/access distinctions and
the remaining candidates.

Exact-URL deduplication must preserve all observed channel memberships.
Otherwise a story first seen in Markets disappears under Companies. Added the
membership union through source/domain/archive/API/browser validation. The RSS
picker projects the retained response without another network request, defaults
older preferences to all and survives synchronous save-before-next/reload.
Unavailable/empty channels never substitute another feed.

An actual combined receipt returned151 distinct Indian-scoped stories,30
invalid/old exclusions and90 out-of-scope feed rows; all six feeds were available.
A disposable unintercepted Edge context selected every channel by source-URL
membership, saved and reopened actual news through Saved/reload/detail and
checked320px containment with no page errors. Private desktop/mobile/filter
captures were inspected. The first headline-text equality harness failed; a
later direct comparison of the same URL confirmed repeated publisher whitespace
collapses in rendered text. The passing check uses canonical source identity
and awaited state. An intermediate diagnostic is not counted as qualification.

The next owner correction was explicit: light/dark must be on the navbar,
with the Career OS sunrise/sunset effect. Read that project's actual reference
as read-only. Added a compact sea/sky scene, continuous counter-clockwise sun/
moon and1200ms palette fade. This reader uses CSS color transitions rather than
copying Career OS's full-page veil. Rapid changes recover the visible orbital
phase; reduced motion switches instantly, hydration does not replay a sunrise
and forced colors retain a visible text label. No new dependency, layout tween
or swipe-transform animation was added.

Final frontend lint/types and24 unit cases passed. The integrated browser
suite passed17 development cases with one production-only case explicitly
skipped; the new tests inspect intermediate colors/running orbit, keyboard
sunset, rapid toggles, persistence,320px/reduced-motion/forced-color behavior.
Backend39 cases/format passed after the source/archive changes. A separate
actual-news light mobile rendering had no page errors or horizontal overflow;
navbar/mobile images were inspected privately. These are not physical-device,
screen-reader, performance or human-acceptance claims.

Verona job0012 completed the quieter actual-feed update through the existing
shared head. Candidate remains3101 with API5100; the original desk/main/Pages
are not replaced and no new static deployment is performed. MT-15 records the
finite reviewed-source selection slice; ongoing MT-08/13 gates remain open.
This entry records local implementation/qualification before the following
tracking reconciliation and authorized branch commit/push.

## 2026-12-08, 14:36 IST - Actual local news and site-wide market scope

The owner prioritised a complete local vertical slice with actual data and no
new static deployment. GDELT had not supplied a usable feed in earlier checks.
Probed offered RSS sources instead: Mint channels returned current records;
Business Standard denied access and was not bypassed, Moneycontrol's sample was
old, and ET's terms restricted aggregation. Read Mint's official RSS terms:
personal, noncommercial newsreader use only, not public redistribution approval.
No full article/paywall scraper, API key or fabricated fallback was added.

Implemented a fixed-source RSS adapter with bounded XML/streams, DTD rejection,
publisher/date validation, short attributed excerpts, parallel channel requests,
explicit partial failures and a one-minute cache retaining its original receipt.
The API now writes fetched metadata before returning it and exposes stored-detail
lookup without ever fetching the caller-supplied URL. Its bounded JSON archive
uses an exclusive process lock and temporary-file replacement; corrupt/oversized
storage fails explicitly. This dependency-free local prototype keeps the
IStoryArchive replacement boundary. It is not PostgreSQL or power-loss durability.

Connected the actual home window, publication bylines, excerpts, source receipts
and saved-detail reopening. An unintercepted disposable Edge context exercised
actual headlines, Save/Saved/detail/mode/reload and API archive readback. The
publisher excerpt is distinguished from existing deterministic concept notes;
none of those notes becomes an article-specific factual summary.

The owner then explicitly required India by default and a whole-site India/US
selector, with only Coming soon for US. Added backward-compatible persisted
market preference and a shared-shell route gate; US mode stops/aborts source
requests and does not relabel Indian content. Replaced general RSS News with
Economy and added conservative headline/excerpt Indian-market indicators.
Out-of-scope rows are distinct from invalid/old rows. The actual scoped response
returned47 articles,28 scope exclusions and30 rejected/old rows, all three feeds
available. Actual320px India/US views had no page errors or horizontal overflow.
These counts are one receipt, not fixed feed assertions or exhaustive coverage.

All39 backend cases and formatting passed; frontend lint/types,23 unit cases
and13 local-browser cases passed, with one static-export case explicitly skipped.
The archive browser regression initially reloaded before Saved navigation
completed; awaiting the actual URL fixed the harness, not the application.
The short-height Sections menu regression also passes after waiting for native
scroll completion. Physical touch/Safari/screen readers, production hosting and
human design acceptance remain unverified. Actual-data captures stay private.

Verona progress job0011 completed through the existing shared head; no voice or
head settings changed. Requested schedule intervals are now architecture60m,
documentation75m, Verona45m and design60m. The earlier public desk/main runtime
remain untouched; the local candidate is still the active port3101 lane.

## 2026-12-08, 13:45 IST - Reconciled delivery lanes and operating instructions

The review fixes were committed and pushed as
`1bc430aa86a97464f8cb03cd1845024126b51f83` on `design/swipe-reader`;
an independent GitHub ref readback matched. All 13 issue backlinks, managed
bodies and Project memberships/statuses were reconciled. The finite API and
swipe workstreams remain in progress; the public application was not promoted.

Documentation reconciliation found an important operational mismatch: the
candidate's new CORS policy was described, but the API command still selected
the older main checkout. Corrected the command to the candidate source and
made the optional API's startup/restart boundary explicit. Production-export
instructions now select a separate snapshot/output lane and clear the live-dev
test override, rather than risk building over the active review's `.next` or
mistaking another development run for export qualification.

Added concrete reader/save/Undo/queue instructions, current commit receipts
and ledger evidence. Removed an obsolete latest-narration failure claim from
the operating guide; playback must be judged by each terminal result, not a
permanently cached status. A fresh actual-source browser check at 13:41 returned
the local page successfully but no stories: its explicit fetch failure remains
separate from the passing isolated transport regressions. None of these
documentation changes establishes production, device or human qualification.

## 2026-12-08, 13:29 IST - Reproduced cross-boundary review fixes

The recurring codebase/architecture review compared the tracked inventory and
current implementation with the handbook-derived source, feature-preservation
and modularity contracts. It found two concrete integration problems, not a
reason for an architectural rewrite.

A native held mouse drag could survive a keyboard Next operation because its
React ref outlived the replaced article DOM. Mouse release then acted on a
different story. Added a failing regression, cancelled the gesture before each
semantic Next/Save/Undo, and extended the case to keyboard Undo and unchanged
bookmarks. This is operation-owned cancellation, not a blanket prevention of
native vertical reading or selection.

Separately, the API still allowed only the original port3100 origin although
the owner reviews development on3101. Both new origin cases failed. Added only
the exact localhost/127.0.0.1 spellings on3101, preserving GET-only access.
Original origins and unrelated-origin/port rejection are covered too. These
in-memory integration checks do not prove an external provider is available.

All24 .NET cases and formatting passed. Frontend lint/types,22 unit cases and
all10 development-browser cases passed in one run; production-only hosting
qualification was explicitly skipped rather than claimed. The live preview
remains separate from main/Pages, no user browser profile was driven, and no
fictional records were added to its data path.

## 2026-12-08 - Live local editorial candidate

Created an isolated `design/swipe-reader` worktree rather than changing the
source loaded by the owner's existing port-3100 app. Implemented the first
single-story reader, compact feature-preserving navigation, stacked concept
explanations and restrained paper/glass treatment. Source failures still render
as unavailable; no stories, prices or article summaries were invented.

The owner then explicitly requested a local app kept current as changes land.
Started the candidate on http://127.0.0.1:3101/ in persistent development mode,
with automatic updates. Its source and mutable Next output are separate from
the original lane; ancestor dependencies are shared read-only. Actual HTTP200,
the new home, six completed desktop routes and the 390px Sections menu/viewport
were checked in a disposable Edge context. Real source retrieval still failed.

Save-and-next persists a URL before advancing and does not toggle an existing
save off. A full library or failed storage write leaves the current story in
place with an explicit warning. Undo changes navigation, not bookmarks. Refresh
continues clearing the old response, so a detached swipe queue cannot masquerade
as fresh data. Pointer intent preserves vertical reading/zoom and cancels on
pointer cancel/lost capture/blur.

Initial development-browser execution found a real headline hit-area problem:
clicking between inline link lines could hit only the heading. Making the
headline link block-level corrected the actionable region. Other corrections
were to test assumptions: await the actual Saved URL before reload, allow
development Strict Mode's aborted setup request while still requiring exactly
one timed refresh, and clear the preceding vertical drag's text selection before
testing a new deliberate swipe. Native selection remains protected in the app.
An initial root npm argument-forwarding invocation found no tests; reran the
focused check through the workspace script with correct forwarding.

Lint/types and 22 unit cases passed. The full development-browser rerun passed
eight behavioral cases; the corrected saved-route case then passed separately,
covering all nine. The production-export case was explicitly skipped rather
than treating a development server as static-hosting qualification. No physical
touch/Safari/screen-reader qualification or human acceptance is implied.
Fresh Verona jobs0006 and0007 completed;0005 remains a separate recorded failure.
The redesign is locally reviewable, not yet a new Pages deployment.

## 2026-12-08, 12:31 IST - Published design contract and delta-aware review

Committed and pushed the coherent publication/design documentation milestone as
5e328da5e54e71c80efe14ee032917478116becc. Independent GitHub ref readback matched.
The new MT-13 maps to issue13 and its Project item; all thirteen mappings/statuses
were read back. Application source was not changed; Next's generated development
declarations remain outside the commit.

At the recurring review, the full 48-file first-party tracked inventory had zero
committed source/configuration/test changes from the reviewed c67d84d baseline.
Re-examined the interaction's provider/storage/navigation boundaries rather than
pretending another full suite had run. Recorded the idempotent-save, response
invalidation, navigation parity and explanation-evidence requirements that must
be satisfied before shipping the new home. No new baseline code fix was
established. Research and a review schedule are not a completed swipe interface.

The requested scheduled Verona update reached completed playback with the
design progress and feature-preservation state. No listening acceptance is
implied.

## 2026-12-08, 12:14 IST - Editorial swipe direction without feature removal

The owner replaced the home dashboard direction with one vertically readable
news story: right goes next, left saves, Spill the Tea comes first and the other
explanations follow below. They then requested newspaper-like editorial polish
with restrained serif use and frosted-glass elements. Finally they made feature
preservation explicit: simplify access, never remove the discussed capabilities.
The existing published reading desk is therefore a historical baseline, not
the accepted final design.

Recorded the complete feature-access inventory, proposed navigation, native
Pointer Events architecture, source-generation boundary, idempotent-save and
undo semantics, typography/material direction and exact qualification gates in
chapter 5. Added MT-13 rather than rewriting the completed original-slice history.
Left-save-and-advance is an explicitly documented implementation assumption,
not an invented owner confirmation. Source-refresh behavior is deliberately
unchanged in this design: retaining an old active card would need a separate,
honestly labelled lifecycle change.

Read primary MDN, WCAG and Motion guidance and consulted the complete active
glass reference. Important constraints: preserve native vertical pan/zoom,
commit on release, offer visible Save/Next alternatives and blur only the owned
backdrop. Frosted panels are not native desktop Acrylic or optical Liquid Glass.
A 30-minute design/frontend schedule was added alongside the existing review
and documentation cadence. This entry records design/research, not shipped UI.

The twelve existing issue backlinks and Project states were read back
successfully after the publication-status reconciliation. Verona's earlier
audio-device failure was followed by two fresh, separate requests: the public
prototype update and the new swipe-research update both reached completed
playback. This is not evidence that the user heard or approved either update.

## 2026-12-08 - First public deployment and actual browser receipt

The executable milestone was committed/pushed as
`c67d84dcf3ac15c495049e0d580441dd3c00431d`, with verified Zanark author/committer
and required trailers. Exact hosted run
https://github.com/Zanark/SpillTheMarketTea/actions/runs/48003197911 passed its
Ubuntu verification and Pages publication jobs. Deployment 8370831769 read back
success for that source commit at https://zanark.github.io/SpillTheMarketTea/.
All eight anonymous HTML routes and all root-referenced JS/CSS assets returned
200. Separate root-path production export and seven-browser-case execution also
passed, closing the second local deployment shape.

The real public Edge smoke check did not retrieve news: its source request
failed with net::ERR_FAILED and no accessible HTTP response. This is not proof
that the browser saw the server-side 429 or that CORS alone caused the failure.
The UI correctly transitioned to unavailable with no story/price substitution.
The 390px page remained contained, Learn navigation worked and no page-level
JavaScript errors were observed. Actual desktop/mobile screenshots were reviewed
and added to the README with explicit failure-state captions.

The first screenshot attempt incorrectly waited for an exact text locator that
did not include its nested status detail; it captured loading too early. The
receipt was not accepted as a completed source check. A subsequent meaningful
check waited for the status element's terminal text before capturing evidence.
Neither early loading nor a passing HTML fetch was called successful live data.

The hosted run emitted a Node20 action deprecation warning while successfully
running affected actions on Node24. This remains a maintenance observation, not
a concealed failure. A separate local reader was started on
http://127.0.0.1:3100 and returned HTTP200. The short-lived API/preview/browser
verification helpers were stopped; the requested local reader and Verona
manager/watch remain separate explicitly owned runtimes.

## 2026-12-08, 12:01 IST - Verified local reading slice and first review

The initial research/tracking milestone was committed and pushed as
`d58245c2a246ea23b394a56aa96e1ddb8f296410`. All twelve workstreams acquired
verified issues, Project 18 membership/status and local backlinks. A repeated
preview reused those identities.

Implemented the Next.js static reading desk with the handbook's six
destinations, three keyboard-accessible related-concept modes, current-response
search/topic filters, source links, local link bookmarks and sun/moon theme
controls. No story fixtures or price observations are shipped. GDELT terms and
its browser API were reviewed; metadata is not a license to copy articles.

Built the optional .NET modular backend: independent domain/application,
replaceable bounded source adapter, thin API, OpenAPI and explicit entitlement
failure. Financial persistence/ingestion remains unimplemented; no scaffolding
is represented as a completed database system.

First browser execution found a real hydration failure on saved-page reload,
and two test selectors accidentally included Next's route announcer. After
fixing ownership and selectors, a mobile containment test exposed the root
grid's min-content overflow. The next run passed all seven cases after the
responsive-grid correction. A capacity warning previously disabled persistence;
the new remove/add regression now passes. These failures are retained in the
review record instead of being overwritten with a ceremonial success report.

Current local results: lint/TypeScript/static export pass; 19 frontend unit
cases, seven production-browser cases and 18 .NET tests pass; .NET formatting
passes. Desktop, reader and mobile screenshots were inspected using isolated
test metadata, not misrepresented as live observations. The first 30-minute
whole-codebase review additionally caught the ResponseHeadersRead body-deadline
gap; linked cancellation and stalled-body/caller-cancellation tests corrected it.

Actual loopback health, OpenAPI and categories returned 200. Actual news returned
503 SOURCE_RATE_LIMITED after roughly 12 seconds; prices returned 503
MARKET_ENTITLEMENT_REQUIRED. Neither failure was filled with invented data.
Guaranteed-real-time news/market service remains unqualified.

Prepared pinned least-privilege CI/Pages workflow and enabled workflow-mode
Pages. No deployment run/public-route success has yet been asserted. The
Verona head is joined and idle, but its latest playback failed with Spotify
ducking Windows device error 31. No shared volume changes, replay or fabricated
spoken completion were made.

## 2026-12-08 - Foundation and requirements correction

The repository started with only a short README. The supplied 364-page handbook
defines a no-generative-AI Indian finance reading product and a modular-monolith
architecture. Initial work reviewed that specification, the development manual,
official static-export/accessibility/platform documentation and StonksSniper's
read-only continuity.

Before implementation the owner rejected the proposed fictional-data demo.
That changes the first slice: we must resolve actual source access, freshness
and redistribution, and expose unavailable states rather than invent content.
A fresh HTTP request alone does not make a price real-time.

Dedicated GitHub Project 18 was created and linked to this repository. The
30-minute architecture-review and 45-minute documentation cadences were set for
the active build. Verona manager startup and membership succeeded; readiness
and first spoken completion are still pending at this entry.
