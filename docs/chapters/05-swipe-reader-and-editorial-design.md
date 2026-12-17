# 5. One story, every feature

> State: initial candidate implemented and locally hosted on port 3101;
> the current photo/glass reader is also published and actual-target qualified
> on Pages; physical-device/human acceptance remains a separate gate.
> Written December 8; updated December 17, 2026. No human usability or visual acceptance is claimed.

For the current implementation, read [chapter 9's website glass reference](09-website-glass-ui.md).
It pins the cascade, parameters and test boundaries. The dated sections below
preserve the decisions and experiments that led there.

## December 11 candidate: move the controls, not the reading

The toolbar used to compete with the image before the first line of the story.
The current candidate puts feed selection, search, topic filters, Refresh and
preparation receipts in one grouped menu. RSS import expands inline: the menu
owns scrolling, so even a short viewport can reach the last import field and
then continue into preferences. Escape returns focus to the trigger; an
outside click closes the menu without consuming that click.

Save, Mark as read, Previous and Next remain in a viewport-fixed dock.
Trackpad and wheel scrolling on the Brief carousel move right to Next and
left to Previous, once per horizontal gesture. Vertical reading, stock badge
scrolling and the separate touch swipe-to-save gesture keep their behavior.
Count, Undo and Share sit outside the card. The card overlaps about one third of the
image; the composition moves up without pushing the image beyond the viewport.
The owner returned to subtle blur after rejecting dithering. The card opacity
slider runs from 0% to 100%, with defaults of 60% in dark mode and 45% in light
mode. A manually selected value persists across themes and reloads. At 0% the
base tint disappears, but blur and reduced-transparency overrides remain.
With a photo present, a theme-aware backdrop filter bounds its luminance
behind the glass to keep text readable without retinting the exposed photo.
Mode content scrolls natively without visible scrollbar chrome.

Bookmarks, navigation history and durable read state solve different problems.
`lib/reading-library.ts` holds separate IndexedDB records for prepared and
browser RSS stories; an older story keeps its original observation time and an
earlier-copy label when it is no longer in the latest response. A fresh copy
wins for the same source URL. The active response's ordering wins on timestamp
ties, so hydrating a copy cannot reorder equally dated fresh stories.

### A local story card, not a second publisher

The first 3:4 layout boxed the full Tea under the headline. After the owner
rejected that density and showed DeepSeaFoam's cover and numbered slides,
the export separated the poster from its caption. The owner later clarified
that the 1080 x 1440 poster should carry the actual Spill the Tea version.
It now uses all the prepared Tea paragraphs in reader order, without
rewriting or truncating them. The caption repeats the Tea and includes the
original headline, source link and any ready conditional stock effects. The
poster can show the first ready condition if it fits after the Tea. An unavailable analysis does not
mean a stock is unaffected: the receipt preserves its status and the image
does not substitute an effect.
The image footer contains only a small educational disclaimer. Source
links and the complete caption remain in the export, not in the footer.

Run `node tools/export-story-cards.mjs --channel msedge` from the repository
root while the prepared API is running. It creates a new ignored review
folder with up to three cards by default, captions and a `receipt.json`.
`--date YYYY-MM-DD` selects the publication day in India and `--limit`
accepts 1 through 20. For one exact `--story` URL, provide an optional
human-reviewed `--headline` (line break before the italic line). Otherwise
the publisher title is used verbatim. Oversized copy is skipped instead of
clipped or squeezed past the type-size limit. The receipt records the exact
poster paragraphs in `posterTea`. `--short-pour` explicitly requests shorter,
reviewed copy for that same exact URL; it never replaces the full Tea in
the caption. Prepared emojis are retained as part of the text.
The local website must also be running. The exporter captures its actual
masthead, preserving Times New Roman for the fixed lettering and freezing a
different loaded cursive `tea` face for each card until all 30 have been used.
Each PNG also blends a fresh procedural grain over the same dark-green
gradient. The exporter draws a new seed for every card, avoids reusing
seeds within a batch, and records the seed as `grainSeed` in the receipt.
Re-exporting a story draws again instead of deriving its grain from its URL.
It never fetches publisher images or requests generation. Review content and rights before
sharing; the outputs are not part of Pages.

For the full review batch, add `--all` instead of `--limit`. Open `index.html`
in the output folder for side-by-side PNGs, copyable full captions, source links
and omitted-story reasons. Each card displays the full local PNG path for the
upload dialog. Preview and download links remain relative; if you move the
folder, they still work together but the displayed paths show the export location.
In both preview and full-date exports, the compact layout can fit longer copy
or move the stock condition to the caption; if the full Tea still does not fit,
the exporter reports the omission rather than silently switching to a summary.
When revising an existing gallery, pass `--include-receipt` with the previous
same-date receipt to also retrieve completed cards that aged out of the
current feed. A failed lookup or an ineligible original is reported rather
than silently dropping the story.

The gallery puts each PNG in one headline-based topic group, with a separate
ticker and index directory that can link to the same PNG from several symbols.
The reader and poster use the same badge decisions, arrow shapes and square,
glowing badge CSS. Reviewed source mentions and ready direct/indirect
candidates are deduplicated. A dated, explicitly reported move is distinguished
from a possible effect, and an indirect candidate is not a source mention.
Reviewed aliases from the NSE equity and SME directories and BSE security
records also match the source headline and excerpt when analysis is absent.
For example, the jewellery selloff names Titan, Kalyan Jewellers, PC Jeweller
and Lalithaa. Each badge indicates the reported group decline, not an
individual 5% move. This is bounded entity matching, not a complete security
master or a claim about unnamed exposures or the full article.
On the poster, the chips show only the ticker or issuer label and direction
arrow. One small line under the group summarizes the badge context; the
gallery and its caption retain the detailed evidence and conditions. The
reader uses the same summary below its badge rail and keeps the individual
evidence available on click, including in browser RSS mode without the API.
Benchmark and reviewed equity aliases can match RSS even without the
backend's mention list. This does not give Pages the local edition's
direct or indirect analysis hypotheses. Both editions can leave unnamed
exposure unassessed; a badge is not a guarantee of complete coverage.
IPO issuer labels (for example `OYO IPO` for Oravel Stays) are neutral and
never pass for a trading symbol. Unmatched stories get no placeholder badge.
Attached publisher photos remain available from the source; the gallery
flags them as not cleared rather than copying them into social PNGs.

Social cards always use the dark frosted background, regardless of the
website's active theme. The material comes from soft background gradients,
not extra illustrations, a boxed text overlay or publisher imagery.
The news headline uses Times New Roman like the fixed masthead lettering;
the Tea and stock-effect paragraphs are justified.

## December 10 published baseline: the photograph is behind the unchanged card

Public delivery now includes this shared scene rather than the earlier solid
reader. Source `f947a4d`, successful run `48563483641` and Pages deployment
`8443201967` are independently read back. Actual public desktop-dark and
phone-light browsers show the publisher's same-story image, 1px midpoint
alignment and unchanged 898x588/350x612 cards; both renders were inspected
privately. Chapter 4 records delivery scope. In browser-only Tea, chapter 7's
exact bounded publisher excerpt replaces the rejected generic framing.

How can more of the original photograph remain visible without enlarging the
reading card? Move the photograph out of the card, rather than making another
image window inside it. The owner's latest concept explicitly supersedes the
header-photo-tabs placement and headline-only frosted pane described below.
The existing middle card keeps its width, viewport-derived height, padding,
native scrolling, rotor geometry and outside actions. The owner's subsequent
position correction lowers the card to start at the photograph's midpoint;
it changes vertical placement, not those dimensions. The page can therefore
scroll farther to reach the unchanged outside actions.

```mermaid
flowchart TD
    A[Currently selected story] --> B[One shared story scene]
    B --> C[Behind: original publisher photo and report link]
    B --> D[In front: existing frosted reading card]
    D --> E[Headline and supplied photo credit]
    E --> F[Compact glass tabs]
    F --> G[Complete selected explanation]
    A --> H[Next or Previous changes the scene photo]
```

*The selected story owns one background, not one image per tab or carousel
neighbor. This is a layer/ownership diagram, not a change to card dimensions.*

`StoryBackdrop` in `components/story-image.tsx` provides that stable scene to
both `StoryDeck` and `StoryReader`. Its photo extends to a maximum1360px,
bounded by viewport gutters. URL-scoped natural dimensions set its aspect;
height is capped at765px/70svh and width follows that aspect so masks meet the
actual photograph, not sharp letterbox boundaries. `object-fit:contain`
preserves the composition rather than forcing a small cover crop. The photo
alone is20percent dimmer. Multi-stop alpha curves ease through the first
24percent and final45percent vertically. The owner's later side-edge correction
adds an8percent feather at left/right, superseding the earlier vertical-only
choice. There is no photograph border, rounded frame or opaque headline plate.
The square foreground card supplies a24px backdrop blur and translucent
theme tint. The photo outside it stays clear. The compact tabs have a10percent
surface tint in the intermediate candidate; the owner rejected the resulting
solid-looking strip too. Current tabs instead reveal the parent glass with a
subtle transparent glint and no separate frosted tile. Only when pinned over
scrolling text do they gain a translucent reading tint and18px blur. A passive,
cleaned-up scroll listener detects the actual padded scrollport edge; assuming
the article's outer edge missed the sticky state by32px on desktop.
Headings remain start-aligned; explanation paragraphs, definitions and
quotations use the complete justified measure with a natural last line.

Only the selected story requests an image. Inert3D neighbors remain text-only,
and changing modes does not remount/refetch the photo. Next/Previous replace
the scene's image; a story without one or the end of the selection removes it
and its media-specific upper spacing.
The stable scene wrapper avoids remounting the whole deck just because media
availability changes. A URL-scoped load failure removes that backdrop while
retaining explicit in-card status, source credit and access to the report.
There is no invented substitute or second photograph.

The exposed photograph is a real keyboard-focusable external link to the
original report, not a click handler that competes with reading. Pointer
transparency on the ready-image deck's empty areas lets the exposed image
receive clicks; actual cards, navigation children, controls and preview
buttons explicitly retain their normal events. A separate visible report
link remains in the card. `aria-describedby` connects the image to its credit
even though those elements now occupy different layers.

### Materials need contrast, not just transparency

The research distinguishes Apple's foreground functional glass from standard
reading materials, and Fluent's contextual acrylic from an invitation to stack
opaque panes. This reader uses a project-specific frosted surface, not a claim
to reproduce native Liquid Glass refraction. MDN's backdrop-root rules also
explain why the mask belongs on the photograph, not the ancestor enclosing the
card/rotor: an ancestor mask can prevent the intended background sampling.

The first contrast check found4.333:1 for light-theme metadata. Extending the
check to include the full decorative glint also exposed a4.194:1 dark extreme.
Keep the photograph/card opacity unchanged: use stronger scene-scoped muted
text and reduce the dark glint from9to4percent instead. The regression now
composites black/white backgrounds with both glint endpoints and requires
at least4.5:1 for the headline/byline/date. Reduced transparency and forced
colors explicitly remove decorative blur/masking and use solid surfaces.

**Prediction05-Q-backdrop:** should the photo be mounted on all five rotor
faces so their next images are ready? No: inactive neighbors should not fetch
publisher media, and a rotating background would complicate the one-selected-
story invariant. Change the condition to a missing or failed current image:
remove the background, retain the text and explicit failure/source link;
never leave the previous report's photo behind.

Fifteen cases qualified the initial whole-backdrop implementation. After the
owner's brightness/position/side/tab refinements, fourteen affected cases pass
across the twelve-pass run and final three-pass rerun, with one overlapping
compact-tab case. The new case measures exact
card/stage/action dimensions and relative offsets with and without media at
1440/390/320px, plus alignment within2px of the actual photo midpoint.
It checks real dimmed/faded/through-glass pixels on both axes,
source mouse/keyboard access, mode lifetime,3D neighbor isolation, navigation,
portrait height bounds, transparent/resting and frosted/stuck tabs, detail and
accessibility/failure paths. The separate API-free production
export passes its direct/converted/rejected RSS-image case. Both exports and
lint/types qualify this source. Final actual desktop-dark/phone-light publisher
renders were inspected privately with the final clear tabs, no modifying browser
requests, page errors or tested page overflow; actual Next changes the photo.
These checks do not imply physical-device or human aesthetic acceptance.

Research reviewed December10:
[Apple Materials](https://developer.apple.com/design/human-interface-guidelines/materials),
[Fluent Acrylic](https://learn.microsoft.com/en-us/windows/apps/design/style/acrylic),
[MDN backdrop-filter](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter),
[Josh Comeau's frosted-glass explanation](https://www.joshwcomeau.com/css/backdrop-filter/)
and [WCAG contrast minimum](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
Source-specific rights remain unchanged; publisher screenshots stay private.
This is local candidate delivery, not a main/Pages promotion or a reviewed new
PDF/offline book/journal edition.

**Final December9 integration receipt:** separate API-origin and no-API static
exports pass53 prepared-reader and10 browser-RSS cases, alongside62 units and
lint/types. Eight prefixed routes and all thirty local font hashes/licenses
were read back from the isolated static server;151,708 font bytes match the
manifest. Actual1440x568 and390x568 source-panel renders were inspected:
bounded native scrolling, no phone horizontal overflow and no loopback API
requests/page errors. The isolated visual context intentionally blocked
publisher transport; the separate actual Pages-origin probe established the
eleven direct access failures. No test fixture is bundled as news.

**Later settings dismissal correction:** the RSS/search/topic disclosure now
closes on an outside mouse or touch pointerdown, including nonfocusable page
background. Listening in capture phase avoids depending on another control's
bubbling or focus behavior. Pointer input within the disclosure stays native;
outside actions are not prevented. Escape closes and returns focus to the
trigger. The listener is removed on unmount, and closing preserves selected
filters. Two desktop/phone regressions and the existing search/filter case
pass against the live preview, with lint/types; final release qualification
must include this later source change.

## December10 correction: modes are tabs, not stock disclosures

The owner found that ELI5 and Investor Mode looked like individual stock
disclosures. The first tab-shaped headings added too much decoration and still
duplicated each section name. That candidate was rejected. The replacement is
one compact, three-column tab row: Spill the Tea, Explain Like I'm Five and
Investor Mode. Only the selected tab has an underline. There are no additional
visible mode headings, outlined section boxes or new content padding.

`components/explanation-modes.tsx` owns the same interaction in Brief and the
detail route. Tea is the default; selecting another tab replaces the explanation
panel, not the story or outside actions. Native vertical reading/zoom continues
inside the selected mode. This supersedes Brief's older stacked ELI5/Investor
disclosures, without removing any mode, source receipt or conditional stock
reasoning. Tea retains its stock summary; Investor retains the full evidence.

The active tab is the single keyboard entry. Left/Right move between modes,
Home/End choose the first/last and each panel is labelled by its corresponding
tab. Inactive panel shells remain hidden; only the selected content is mounted.
Story identity owns the component lifetime: quiet same-story updates and a3D
view toggle preserve selection, while Next starts a new story in Tea. Opening
or changing modes never requests inference.

**Prediction05-Q-tabs:** should changing the3D view reset the selected mode?
No: that changes presentation, not story identity. Now change the condition to
Next story. The new story begins at its top in Tea rather than inheriting the
previous story's Investor scroll position.

Final qualification covers the58 prepared-reader cases across a57-pass full
run and one corrected3D fixture rerun, plus13 browser-only RSS cases, production
exports and lint/types. The old3D test tried to scroll a now-short standalone
ELI5 panel100px; the browser correctly clamped it to zero. It now establishes
and preserves the same100px offset in the long Investor panel instead. Actual
desktop/phone-emulated live renders were inspected, with no duplicate visible
mode headings, modifying requests, page errors or tested horizontal overflow.
Human aesthetic acceptance is not inferred from those checks.

## December10 preceding correction: blend only the photograph's top and bottom

This separate-photo placement is superseded by the whole-scene decision above;
the following records how the earlier vertical fade was developed.

The owner subsequently rejected the border and requested edges that slowly
fade into the background, only at the top and bottom. This supersedes the
padded-frame treatment described below, not header-photo-tabs-text order.
The current figure has no border, shadow, surface fill, rounding or wrapper
padding. A vertical transparency mask leaves the sides opaque and blends the
upper24percent and lower40percent into the actual background in either theme.
The owner's later phone-reader reference refines the initial short symmetric
fade into this longer, bottom-weighted dissolve; its onboarding controls,
photograph, overlaid title and screen framing are not copied. The existing
header-photo-tabs order stays explicit. Captions,
source links and explicit failures are outside the mask. Forced colors
disables the decorative mask.

A height-capped photo exposed a subtle failure: its percentage-height image
could extend below the visible window, hiding the bottom fade behind clipping.
Absolutely fitting the image inside the relatively positioned reserved frame
makes both fades belong to the visible crop. The browser regression samples
actual screenshot pixels of an isolated solid-color test image at1440/390/320px:
progressive top/bottom transparency, unchanged opaque side edges and no outer
frame. The first run failed on the missing bottom fade; the fix, not a weaker
assertion, makes the production-prefix image/tab cases pass.

The stock summary also needs local breathing room below its divider.
An explanation-wide zero-top-padding rule had cancelled that summary's inset.
A specific16px override restores the heading gap without adding padding to
every mode panel. The same browser case measures a12-24px gap.

**Prediction05-Q-fade:** would a gradient drawn over the photograph using a
fixed white color work in dark mode? No: it would reveal a white strip rather
than the real background. Transparency belongs on the photograph; credits
and failure notices must remain fully readable.

## December10 preceding correction: frame the source image before the tabs

The bordered treatment in this section is superseded by the later correction
above. Placement, source rights and shared image lifetime remain applicable.

The next request was to use the photographs that accompany the original report,
not decorate a financial story with unrelated stock photography. The first
candidate floated a small photograph beside the explanation on wide cards.
The owner rejected that placement and supplied Inshorts/news-reader references:
the photograph should be separate from the body, below the story header and
above all three tabs, with proper padding and framing.

Brief and detail now share that reading order at every width: header, framed
photograph, mode tabs, then the selected explanation. The full-width figure has
a quiet border, rounded corners, a lightly raised surface and12px inset;
cards at520px or narrower use8px. Container width still matters because the
optional3D card can be narrow even on a desktop. The explanation itself retains
zero added panel padding and never wraps around a photograph.

The image stays mounted while a mode changes. It is not three hidden image
copies, a background image behind text or a new nested carousel. The fixed
outer story stage and outside actions retain their geometry. The16:9 photo
reservation is capped at260px high on wide cards; `object-fit: cover` makes
that a centered editorial crop rather than stretching the image or adding
large side bars. The original report remains the route to the full photograph.
Missing images add no empty hero block.
The source's caption and photographer credit appear only when supplied, with
a quiet publisher-RSS delivery label and a link to the original report.

```mermaid
flowchart TD
  A[Same publisher RSS item] --> B[Exact image host/path and raster-format check]
  B --> C[Optional URL, caption and credit on the source record]
  C --> D[API or browser-RSS boundary validates again]
  D --> E[One figure shared by all three modes]
  E --> F[Header then padded full-width photograph]
  F --> G[Compact tabs then selected explanation]
  E --> H[Remote failure: explicit unavailable frame and source link]
```

The media reference is independent of the model's evidence. Adding a photograph
does not regenerate Tea or change a stock hypothesis, and existing records
without image metadata remain readable. Quiet same-story updates may add the
image while preserving the original response time, story position and selected
mode. Inert3D previews do not request photographs for four invisible neighbors.

**Prediction05-Q-image:** should choosing Investor move the photograph into
that panel? No: the image belongs to the story, before the mode navigation,
and must not remount or refetch when the explanation changes. Now change the
failure condition: the image server refuses a request.
The photo becomes explicitly unavailable, without substituting a generic chart
or changing the explanation, and the original report remains reachable.

The [source and image-use review](06-rss-sources.md#december10-image-use-review-references-are-not-a-photo-archive)
records the personal-newsreader limit, exact offered hosts, observed converter
shape and the distinction between an external RSS image reference and licensed
redistribution. Full galleries and photographs missing from an old archive
are not reconstructed.

## Candidate implementation receipt

**Latest December9 masthead corrections:** the owner kept the centered
Times-style newspaper name but rejected its heavy rules, duplicate navigation
and painted header strip. The header now blends into the green/blue wallpaper;
only lowercase cursive `tea` changes style. All six destinations belong in the
burger on desktop and phones. The sun/moon stays directly accessible.
India/US Coming soon reflects selected scope, not an invented market observation.

The original tea-and-newspaper mark is twice its preceding dimensions:
128x160 CSS pixels above700px and68x92 on phones. Desktop title size remains
104px; tablet type adapts around the larger icon. Edition is at the upper-left,
theme/menu at the upper-right, not on a separate row below the desktop title.
The shared header reservation is184px at1200px and wider,216px for701–1199px
and160px on phones. Native article scrolling and outside action spacing use
that same reservation rather than a second hard-coded header estimate.

![Local candidate's original newspaper masthead](../images/newspaper-masthead.png)

*Actual December9 local dark-theme banner after the doubled-icon/corner-control
correction. Only the app's original branding
and controls are included; the supplied publisher reference and report bodies
are not redistributed. The same hierarchy also supports the dark palette.*

The menu is a vertically stacked, viewport-bounded native scroller: destinations,
Reading preferences, then sources/repository. Market selection,3D view and
lettering motion have separate full-width44px rows; state sits at the right,
and the font explanation is a separate note. Previously the two buttons were
inline siblings and visually collided. A legacy small-screen offset also
positioned the panel unnecessarily far below its trigger. The new panel starts
8px below the trigger and retains keyboard Escape/focus and route-close behavior.

Nine focused browser cases cover the enlarged mark/corners at1440/768/390/320px,
all eight menu links and three distinct setting rows at1440/390/320px, and
progressive blur in both themes. The first320px attempt exposed an intrinsic
grid track growing wider than its available space; `minmax(0,1fr)` restores
centering without shrinking phone lettering. Actual menu and original header
pixels were inspected. Physical devices, Safari, screen readers and human
aesthetic acceptance remain separate.

### Depth and motion have distinct owners

The optional, remembered, default-off3D view rotates one common rotor, rather
than translating the active card while drawing unrelated flat previews.
Each real neighbor has a stable key and sits on a finite28-degree arc. At most
five faces are mounted; inactive articles are inert and hidden from assistive
technology, while separate labelled preview buttons navigate actual neighbors.
There is no wrapped first/last story or automatic story advancement.

For card width `w` and angular step `a`, tangent faces require radius
`r = w / (2 * tan(a / 2))`. At660px and28degrees that is approximately1323.56px.
A guessed smaller radius made adjacent planes intersect and their navigation
overlays intercept active Investor controls. Measure untransformed `clientWidth`,
not the perspective-transformed bounding box. Keep preserve-3d on rotor/slots;
overflow and frosting belong to leaf article faces, or CSS can flatten the scene.
The bounded neighborhood uses constant mounted-face space; replacing a response
still has the ordinary cost of processing its story list.

**Prediction:** what breaks if an expanded explanation changes stage height?
The outside Next target moves and adjacent geometry no longer shares a frame.
The answer is not shorter text: retain fixed viewport-adaptive stage dimensions
and native internal reading. Reduced motion completes rotor transitions without
animated travel; resizing or changing modes settles an in-progress operation.

### Blur must disappear before its layer ends

Making the header transparent did not remove the old whole-header16px
backdrop blur. That left a horizontal seam when the Markets heading passed
under its edge. The header itself now has no backdrop filter. Two noninteractive,
negative-z pseudo-elements apply4px and16px blur through independently fading
masks, both reaching transparency before their lower boundary. Text and controls
remain crisp. Reduced-transparency uses solid theme chrome; forced colors removes
the decoration. Rendered striped probes check recovering contrast and absence of
an abrupt boundary; actual dark/light desktop/phone heading captures were inspected.

### Changing handwriting without changing layout

Thirty licensed, same-origin `tea` font subsets load through a strict manifest.
Each has its OFL license and upstream revision receipt. The wordmark normalizes
measured ink inside a fixed SVG slot, cycling every500ms only after loading.
Pause/resume, hidden tabs and reduced motion stop cycling; a font failure is
visible rather than silently pretending thirty styles loaded. Native font
dimensions cannot be allowed to move the brand or reading card twice a second.
The full earlier qualification covered all thirty distinct loaded fonts and
the production base path; it is not evidence that every physical device has
been visually reviewed.

**Later December9 scrollbar correction:** the owner explicitly requested no
visible scrollbar. Brief now hides both standard and WebKit scrollbar chrome
without changing overflow, fixed-card height, native wheel/keyboard reading or
pan/zoom. The pane retains its accessible label and visible keyboard outline.
No reserved scrollbar gutter is needed, so the earlier narrow badge-gap
compensation is removed. The gradient-thumb design described below is history,
not the current interface.

**Tall-window correction:** the owner's screenshot also exposed unused space
below the actions once the stage reached its960px maximum. Remove that ceiling,
not the viewport-derived height or short-window minimum. The card now grows
with the available viewport while the existing action reservation leaves
bottom breathing room. A1360px-high browser regression checks a card taller
than960px,8–32px below the actions and identical geometry after Next.
The actual1440x1360 local reader now measures a1070px stage and16px below
the actions for both copra and AKSI; no scrollbar is visible even with the
headless browser's own hide-scrollbars flag removed. The private screenshot
was inspected. Native-reading/badge regressions and the new tall-window case
pass with lint/types; no human acceptance or physical-device claim is implied.

**December9 fixed-card correction:** the owner's paired screenshots showed a
long story making a taller card and moving Next below the next, shorter story.
The Brief now gives the carousel stage a viewport-adaptive but story-independent
height. Content scrolls natively inside the article; the outside action bar is
normal flow directly beneath the stage rather than sticky over the prose.
The end-of-response panel uses the same stage. Short stories do not shrink it;
long stories and expanded explanations do not enlarge it.

At that milestone, the reserved scrollbar gutter avoided text rewrapping where classic scrollbars
consume width. Chromium/WebKit used a narrow rounded theme-accent gradient thumb,
transparent track and no arrow buttons; standards-only browsers get a thin
theme-colored native bar. Forced colors restores native system styling.
The article is a labelled keyboard focus target with an inset visible outline,
and retains pan-y/pinch-zoom plus the existing text-selection/gesture guards.
New keyed articles start at scrollTop zero on Next, Previous, Save and Undo.

Fourteen focused browser cases and lint/types pass, including exact card/action/
page geometry across long/short stories, disclosures, exhaustion and recovery;
wheel/keyboard reading; comfortable full text;320px; enlarged text at a short
landscape height; reduced motion; and forced colors. The first run exposed the
new gutter taking enough width to clip ETERNAL at320px; a smaller badge gap
within that width fixes it without shrinking narrative type or weakening the
existing fit check. Unintercepted four-story desktop/phone reading retains
identical action positions and complete text with zero page errors/writer
requests. Actual dark-desktop/light-phone comparison inspected privately.
Physical touch, Safari, screen readers and human visual approval remain open.

**December9 writing correction:** Tea now renders its own 3-5 connected
paragraphs rather than the four event/cause/holder/watch notes. Those notes
remain in Investor Mode; ELI5 and source access stay separate. The owner wants
funny, accurate Gen-Z gossip, analogies and emojis, not a compulsory investor
conclusion. Chapter8 explains the new contract, source limits and actual
rejected samples. The comfort comparison below used four-paragraph stories
from the earlier writer; four is not a permanent narrative-length requirement.
Unintercepted desktop/390px checks now compare every rendered paragraph with
the actual v8 response, including the previously rejected saved HPE story.

**Earlier December 9 comfort correction:** the owner asked for less scrolling, then
explicitly rejected the first dense version as cramped. The final candidate
keeps a wider desktop surface and wrapping single-line byline where space
allows, but restores 18px narrative text, generous leading, paragraph gaps and
comfortable controls. Complete Tea remains readable in the native page flow;
long stories and phones still required page scrolling. That earlier milestone
did not introduce a fixed-height article or inner scroller. The later explicit
fixed-card request above supersedes its scroll ownership, not its comfortable
typography or complete text.

An isolated A/B comparison applies the original committed stylesheet from
`ed5f9d7` and the current stylesheet to each identical actual story. For three
narratives, card heights were 26-31% lower at 1440px and 14-18% lower at 390px/320px.
All four paragraphs remained exactly equal. These are sample card-height
reductions, not reading-time, universal one-screen-fit or comfort guarantees.
52 unit cases/lint/types and 14 related browser cases pass. Final desktop and
390px actual-news captures were inspected privately; device/human acceptance
and the existing production/PDF/offline publication gates remain open.

**December9 reversible carousel and count:** an outside Previous story button
now revisits every passed item in the current response, including from its end
screen. A visible current/total sits opposite it. Counts follow prepared,
selected-feed/search/topic results; an empty selection shows zero, and loading
does not guess. No automatic looping, persistent cross-refresh history or
bookmark deletion is introduced. The existing left-save/right-next contract,
one-step Undo and all explanation/source access remain intact.

The12 related browser cases and52frontend units/lint/types pass. An actual,
unintercepted seven-ready-story response supports repeated back/forward and
right-swipe navigation; the exit animation starts at the same180px displacement
as the held drag. No page errors or writer requests occurred. Desktop dark and
320px light captures were inspected privately with visible outside controls,
no page overflow and the reserved badge track intact. This is local agent
qualification, not physical-touch, screen-reader or human visual acceptance.
The production export and public Pages redesign gates remain open.

**December9 badge appearance and coverage:** the owner requested square badges
with colored glow and a solid arrow after the instrument name, then pointed out
that a real Sensex/Nifty/Eternal story showed none. The earlier ten-company
directory did not contain those identities; styling alone could not fix that.
The reviewed subset now includes both benchmark indices and ETERNAL. Shared
badges lead Brief, list, Saved and detail, outside the explanation tabs.
Green/red/grey use independent up/down/right triangles and accessible basis
labels, so color is not the only signal. Explicit reported moves remain
distinct from conditional AI interpretation; grey is not "unaffected."

The owner's later arrow-color correction is separate from badge text: triangles
must use a vivid shade of their badge's own color family, not inherit dark label
ink. A dedicated `--badge-arrow` token now supplies bright green, pink/red or
neutral grey-green, with theme-specific values. The actual light-theme red and
green arrows retain more than 3:1 contrast against their pale badge fills; dark
theme arrows use brighter highlights. Forced colors deliberately replaces these
decorative hues with the operator's system foreground, preserving shape cues.

The expanded appearance regression measures rendered SVG fill, directional hue,
brightness and at least 3:1 contrast in both settled themes across Brief, detail,
Markets and Saved. Its first run measured the existing palette fade mid-flight;
the corrected assertion waits for actual theme motion to finish, not a looser
contrast threshold. All three focused appearance/alignment cases and lint/types
pass. Actual AKSI light/dark phone badge crops were inspected privately with
no writer requests/page errors. This qualifies the final palettes, not every
animation frame or human visual approval.

**Floating depth, without a moving reading surface:** the owner subsequently
asked for badges that feel raised and could pop out of the screen. The shared
badge now combines a soft directional shadow, a thin colored lower edge and a
subtle upper-face highlight. A small resting lift creates depth on touch screens
without requiring hover. Hover and visible keyboard focus lift it slightly more;
pressing settles it back toward the surface.

Depth comes from transforms and shadows, not an enlarged layout footprint.
The fixed Brief track and category/headline anchors remain unchanged, as do
bright arrows, square corners and directional meaning. There is no continuous
bobbing animation. Reduced motion removes translation/scaling while retaining
static relief; forced colors removes decorative depth and keeps system ink.
Extra top clearance within the same52px track prevents the raised focus outline
from being clipped; keyboard focus lifts without horizontal enlargement.
Three focused browser cases and lint/types pass, including native keyboard
focus, hover, reduced motion, both palettes, forced colors and desktop/phone
header geometry. An actual AKSI phone comparison covers rest/hover in light
and dark without writer requests/page errors; its private contact sheet was
inspected. This is a qualified visual treatment, not owner approval or evidence
of a physical 3D surface.

The52px Brief track below is preserved. Compact spacing at the smallest phone
width fits the three requested short names together; long company names still
scroll rather than wrap or shift the headline. Focus remains visible, and
forced colors retains system-color borders/arrows without decorative glow.
The actual source story was reached without interception in the local reader;
final dark/light desktop and320px images were inspected privately. The four
badge browser regressions pass after compact-spacing changes, including every
reader placement and existing keyboard/gesture/header constraints. This is
agent qualification, not owner visual approval or full market coverage.

**Badge alignment correction:** the owner's paired screenshots showed a stock
badge pushing the category and headline down. Two exact-layout regressions
reproduced52px of movement at1280px and320px. Brief now reserves one52px grid
track above its category, whether or not a badge exists. No matched stock still
renders no badge element or message. Multiple badges scroll inside the track
rather than wrapping into extra header height; keyboard focus reveals each one.
Expanded conditions occupy a later row below the byline, not the headline's
reserved space. Badge-rail drags do not trigger story navigation.

The five focused browser cases and lint/types pass. They cover no/single/
multiple badges, a delayed writer-status badge, keyboard disclosure, Undo and
gesture isolation. An unmocked actual Atomberg story without a badge and an
HDFC-mentioned story have identical category/headline offsets within the header.
Three private desktop/mobile captures were inspected;320px containment and no
page errors were checked. Different headline lengths still naturally change
the prose height. No physical-touch or human visual acceptance is implied.

**Current local correction:** the default Brief is now story-first, with one
simple Refresh button, an icon-only menu and collapsed filter controls. Removed
the requested slogans, diagnostic/source banners, swipe instructions and bottom
footnote from the normal home view; moved receipts/rights to the story disclosure
and Sources page. All destinations plus India/US are inside the menu. Following
the owner's next correction, the sun/moon theme control is directly on the
navbar, not hidden in that menu. Brief has no duplicate footer/navigation dock.

At that December8 milestone, all six reviewed Mint/BusinessLine Markets/Companies/Economy feeds were included
by default. The filter panel offers one-channel selection, search and topics;
selection persists and preserves cross-listed membership after deduplication.
An actual unintercepted check exercised all six choices, actual saving/detail/
reload and320px containment. Private captures were inspected; this is not
human visual acceptance or permission to publish publisher content.

December9 expands the same selector to eleven channels with Mint Money,
Industry, Technology, AI and News. This changes neither the quiet default Brief
nor the publication requirement: source availability is not prepared-story
availability. The source catalogue and actual receipts are in chapter6.

Current gates:39 backend cases/format,24 frontend unit cases/lint/types and17
local-browser cases passed, with production-only export skipped. The short-height
menu is checked both with and without a reading dock. The review also retained
safe-area spacing for Brief actions and viewport-bounded filter scrolling.

**Previous local milestone, December8 14:36 IST:** actual Mint publisher RSS now
populates the reader, with brief attributed excerpts and publication times
separate from concept notes/observation receipts. Save/detail/reload and archive
readback were exercised against actual data without intercepted transport.
India is the default site-wide target; US selection persists and shows Coming
soon across every route without requesting news. All existing Indian features
remain reachable after switching back. A conservative Indian-reference rule,
not the publisher's nationality alone, scopes Markets/Companies/Economy records.
The actual response contained47 records; complete coverage is not claimed.

Current gates:39 backend cases/format,23 frontend unit cases/lint/types and13
local-browser cases passed. The latter includes short-height Sections scrolling,
publisher excerpts/archived detail and site-wide market persistence. Static export
explicitly skipped. This supersedes the older unavailable-source and API-detail
status below, which remain historical receipts. MT-04/05 are complete for the
bounded local slice; MT-13's device/human/publication gates remain open.

The `design/swipe-reader` worktree now implements a single active story,
vertically stacked Tea/ELI5/Investor context, visible Save & next/Next/Undo,
idempotent save-before-advance and explicit response exhaustion. Undo returns
to the previous story without deleting its bookmark; it does not restore an
exact within-story scroll offset. Search/topic changes reset the reading queue.
Provider refresh still unmounts the response rather than retaining stale cards.

Native pointer handling uses primary-pointer identity, intent/commit thresholds,
vertical-pan/pinch-zoom permission, browser-edge and interactive-target guards,
selection protection, capture and cancellation on pointer cancel/lost capture
and window blur. The initial thresholds are candidate values, not qualified
touch ergonomics. Mouse interaction and simulated cancellation are not physical
touch, Safari, browser-edge navigation or assistive-technology acceptance.

All six existing destinations remain in the icon menu at every size; other
routes also retain Brief/Saved bottom shortcuts on mobile. Source information,
repository access, search/topics, refresh/cooldown and sun/moon theme controls
remain reachable. Solid reading surfaces are separated from translucent
masthead/action chrome, with reduced-transparency/forced-color fallbacks.

Initial December 8 checks: lint and TypeScript passed; 22 unit cases passed. All nine
development-browser behavioral cases passed across the complete run and the
subsequent focused saved-route correction; the production-export case was
explicitly skipped. Actual-provider desktop/mobile captures showed unavailable
news, not test stories. Actual desktop route completion was checked for all six
sections, and the 390px menu/containment checks passed. No source success,
licensed quote access, Pages redesign publication or human acceptance is claimed.

**Recurring-review correction:** Next/Save/Undo now cancel any held gesture
before changing stories. Otherwise removing a captured DOM card did not clear
the component's pointer ref: releasing the mouse over its replacement could
skip again or save the wrong story. A real mouse-held plus keyboard-Next/Undo
browser regression failed before the fix and passed afterward. The subsequent
single development-browser run passed all 10 behavior cases, with the separate
production-only case skipped.

The implementation was pushed as `a97b5b87267f7a8f152a929c05937a88f9ecaaaa`;
the operation-cancellation and local API-origin corrections were pushed as
`1bc430aa86a97464f8cb03cd1845024126b51f83`. Both belong to
`design/swipe-reader`, not the published main-branch application. Managed issue
bodies and Project status were reconciled and read back for all 13 workstreams;
MT-05 and MT-13 remain in progress because their remaining gates are not closed.

## 5.1 The owner's direction

The home feed should present one news item, not a dashboard of competing cards.
Swipe **right for the next story** and **left to save**. Read vertically within
that story: Spill the Tea comes first, with the other explanations below.
There should be no horizontal page/feed scroll. These directions are deliberate;
do not reverse them to match a dating application's convention.

The later clarification is equally important: **nothing discussed is to be
removed**. Minimalism changes hierarchy and placement, not the feature set.
Bottom navigation, a conventional navigation bar or an accessible menu are
allowed. Existing routes and direct links must continue to work.

The desired material is an understated, attractive newspaper-like reader with
frosted-glass elements, not a Times New Roman-heavy broadsheet or generic
dashboard template. "Less AI generated" describes the owner's aesthetic
direction; there is no claimed authorship detector or objective prettiness score.

## 5.2 Information architecture without feature loss

Navigation contract: a compact masthead and labelled icon-menu action containing
every section, source information and market preferences, plus a direct navbar
theme control. The owner
explicitly rejected the permanent navigation row and market/status text on Brief.
Mobile navigation must wrap or use the menu rather than a horizontally scrolling
strip. The existing rail is not a permanent requirement.

| Existing capability or agreed scope | Redesign access and invariant |
| --- | --- |
| The Brief | Home; one active story, with empty/loading/error alternatives |
| Markets | Named destination; retain quote slots and explicit entitlement status |
| Companies and Economy | Named section destinations and existing direct URLs |
| Learn | Named destination; preserve all concept entries and expandable context |
| Saved | Menu destination/count; remove, persistence and unmatched source links |
| Search | Clearly labelled control, possibly expanded from the masthead |
| Topic filters | Search/filter panel with visible selected state and reset |
| RSS feeds | Collapsed filter panel; all reviewed channels by default or one channel; persistent selection and accurate cross-listed membership |
| Spill the Tea, Explain Like I'm Five, Investor Mode | All three visible in order within the story; keep direct reader access |
| Original source and evidence | Source link plus readable provenance/limitations; not hidden by glass |
| Refresh and freshness | Simple Refresh with cooldown; explicit failures, original receipts in disclosure/Sources |
| Dark/light theme | Direct navbar sun/moon sunrise/sunset control; smooth fade, persistence and instant reduced-motion alternative |
| Target market | Menu India/US selector; India default, US Coming soon throughout; preserve Indian state |
| Accessibility | Skip link, keyboard access, labels, focus, zoom and motion preferences |
| Behind the brew / repository | Menu or footer link, never silently deleted |
| Editions, newsletter consent, accounts, durable ingestion and future quotes | Retain roadmap and documented status; do not imply unimplemented features work |

This table is an acceptance inventory, not independent evidence that every
roadmap capability is implemented. Current navigation evidence is recorded
above; unimplemented product scope retains explicit status. The six destinations
are defined in `components/shell.tsx`; source
details also live at `/about/`. Search/filter/status controls currently live in
`components/reader-desk.tsx`. Local storage is owned by TeaProvider.

## 5.3 The reading surface

```text
Compact masthead       Sunrise/sunset theme | Icon menu: all routes / Market
Refresh                Filter icon: RSS / Search / Topics
Previous story         Current / total prepared stories
------------------------------------------------
Fixed-height story viewport, native internal vertical scrolling
  Topic, original headline, source and index time
  Spill the Tea
  Evidence boundary and original source
  Explain Like I'm Five
  Investor Mode
  Provenance and primary concept reference
------------------------------------------------
Save / Next / Undo
```

### Returning without losing the reading rhythm

The owner's correction was concrete: Next must not make a story unreachable.
The card order already existed, so the solution is a reversible cursor rather
than a second archive or a duplicate stack of article DOM. Previous is above
and outside the card, not hidden among its explanations. It can be activated
repeatedly with native keyboard controls; it retains focus while another
previous item remains available. At the first story it becomes disabled and
focus moves to that story's heading. Next, Save and Undo retain their existing
heading focus. Navigation brings the outside toolbar back into view instead
of scrolling only the headline past the new controls.

Next exits right and enters from the left. Save and Previous exit left and
enter from the right. The190ms exit and280ms arrival use bounded native Web
Animations, not an animation dependency, automatic rotation or cloned accessible
slides. The outgoing frame starts at the actual drag displacement before
releasing capture, avoiding a snap back to zero. A cancelled drag settles with
a short CSS transform transition; inset direction cues no longer change the
text's available width. Vertical pan/pinch zoom and interactive-target guards
are unchanged.

One operation owns the animation and action lock. Busy controls use
`aria-disabled` plus the semantic lock, preserving focus while rejecting rapid
duplicate input. The deck exposes its busy state and announces the resulting
position through the existing status. A successful save is persisted before
navigation; a failed write keeps the story and shows the existing error.
Reduced motion bypasses automatic motion, including when enabled mid-flight.
Unmount/filter replacement cancels the owned animation and callback so an old
completion cannot advance the new selection.

The first badge-layout run measured transforms during arrival, not resting
geometry. Waiting for the deck's real settled state restores exact equality
at1280px and320px; no tolerance was added. The first repeated-keyboard case
pressed Previous while arrival still marked it busy. The corrected test waits
for the enabled control, then verifies focus and repeated navigation. Separate
tests deliberately repeat input while busy and confirm that it cannot skip a
second card. Animation timings remain candidate parameters, not a measured
frame-rate or human-comfort guarantee.

### Reading comfort is a constraint

Less scrolling does not mean making every line smaller. The first proposed
16px mobile/17px desktop body and tighter paragraphs achieved a larger height
reduction, but the owner rejected the rendered result. The revised Brief uses
18px body text with 1.75 desktop/1.7 phone leading, a 24-26px opening paragraph
and a 30-40px headline. The desktop container grows from 860px to 980px while body
lines stay bounded; phones keep generous side padding. The byline can share
a row with its timestamp, but wraps normally when it cannot. These are current
Market Tea design choices, not universal typography guidance or human approval.

The fixed 52px badge track stays intact across zero/one/many badges; saving
space must not reintroduce the previous headline jump. All prepared Tea paragraphs
remain in order. ELI5, Investor Mode, provenance, Previous, count and the
original-sized action controls remain reachable. Long content grows inside the
reading pane rather than shrinking the text or moving the outside actions.

The layout also exposed a real browser interaction: a padding-started mouse
drag selected the nearby category as the card moved. The existing text-selection
guard correctly cancelled, making a deliberate swipe seem inactive. A native
trace showed the selection growing from "COM" to "COMPANIES". Container
whitespace is now nonselectable, with explicit native selection restored on
every content child. The guard itself is not weakened. The regression first
double-clicks a Tea word and verifies selection prevents navigation, then
clears selection and exercises deliberate right/left and cancelled drags.

The fixed-card fixture checks full text, type/leading and exact stage/action/page
geometry at1440px,390px and320px. It scrolls the actual pane with wheel/keyboard,
opens both explanation modes, moves between a long and short story, revisits,
saves/undoes and reaches the end without moving the actions. Each newly mounted
story starts at the top. A separate short-height case enlarges text and reaches
the next action by keyboard. None imposes one-screen prose fit. The earlier
actual-news A/B qualification remains historical, not proof of the new scroll
ownership or owner acceptance.

The stage uses `clamp(360px, calc(100svh - 290px - safe-area), 960px)` with a `vh`
fallback. These are local layout parameters, not a universal card size. Small
viewport units avoid resizing whenever mobile browser chrome retracts; an
orientation/window-size change can resize the card. The minimum keeps short
landscape reading usable, so those screens can still require outer page movement
to reach the controls. That is distinct from content-dependent jumping between
stories at the same viewport.

For example, the actual1440x1000 reading lane has a710px stage and the action bar
starts at y914. Copra's1005px and AKSI's967px content both scroll within the708px
inner viewport without changing those positions. At390x844, the stage is554px
and actions start at y758 for all four current stories, including exhaustion.
The actual browser also drags the native thumb without triggering a swipe.
The first headless screenshots hid native scrollbars; the isolated visual
launcher removes its hide-scrollbars flag before reviewing their real pixels.
Computed pseudo-element colors alone are not visual proof.

### Sunrise/sunset theme: reference and adaptation

The owner explicitly requested the Career OS sunrise/sunset interaction and a
direct navbar control. Read that project's actual scene, orbit mathematics and
palette-transition implementation as a read-only reference, rather than
guessing from its name. Adapted the small sea/sky/sun/moon scene to this reader's
restrained palette. The sun rises from the right and sets on the left through
a continuous counter-clockwise orbit. Stars/clouds crossfade over1200ms.

`components/theme-toggle.tsx` owns only transient orbital travel and its cleanup
timer. `TeaProvider` still owns the actual persisted theme, saves, market and RSS
selection. CSS fades colors/backgrounds/borders for the same1200ms; this app does
not import Career OS's full-page veil. It adds no overlay, animation package,
view-transition requirement, layout tween or swipe-transform transition.

CSS matrices discard complete revolutions. During a rapid click, recover the
visible angle inside the previous travel interval before choosing the next
counter-clockwise phase. This prevents a hard phase reset or direction reversal.
Hydration has no motion flag; reduced-motion users get an immediate switch.
High-contrast/forced-color mode replaces the decorative scene with a readable
current-theme label. At320px the ordinary scene remains accessible by its
dynamic button name without expanding the masthead.

Browser evidence checks an actual intermediate palette color and running orbit,
sunset keyboard activation, repeated retargeting, final phase, persisted reload
without animation,320px containment, reduced motion and forced colors. A separate
unintercepted actual-news Edge view and private light/mobile/navbar captures
were inspected without page errors. This is not a measured frame-rate guarantee,
physical-device qualification or human approval.

The diagram is hierarchy, not a universal pixel-height specification. Normal
text enlargement and short landscape screens must still allow all content to
be reached. The Brief article owns its native vertical reading; other routes
retain their existing page flow. Tab can leave the labelled pane, and short
screens retain outer page access rather than a globally locked body. Safe-area
sizing does not truncate content or require a JavaScript scrollbar replacement.
Dynamic viewport units account for retracting browser toolbars, not automatically
the on-screen keyboard. Their updates are throttled and are not an animation
clock. Avoid `100vw` for a full-width shell when scrollbar width can cause overflow.

Source honesty is unchanged. Current local content consists of original headlines,
bounded publisher RSS excerpts and publication/observation metadata plus related,
prewritten educational concepts. It is not three
verified article-specific rewrites. The new presentation must say so. No
fictional headline, fake price, publisher image or fabricated summary may fill
an unavailable feed.

**Later owner correction:** chapter7 supersedes the shared-concept presentation
above. Spill the Tea now has event-specific, source-gated RSS framing; concepts
are separate learning cards, and thin source material stays explicitly limited.
The original article itself is still not fetched or independently verified.

## 5.4 Editorial material, not ornamental chrome

Proposed visual direction:

- Warm neutral paper in light mode, quiet ink tones in dark mode, one restrained
  accent, thin editorial rules and generous whitespace.
- A strong, readable headline face with a restrained serif accent if useful;
  readable sans-serif interface/body text. Avoid excessive italic text and
  repetitive all-caps microcopy. No new remote-font dependency is required.
- Remove competition from oversized slogans, promotional panels, decorative
  stamps and repeated card wells on home, while keeping their real destinations
  and information reachable elsewhere.
- Use frost sparingly for navigation or the action dock. The long-form reading
  surface should prioritize stable contrast rather than placing all paragraphs
  on translucent plates. No noisy gradient wallpaper is needed to prove blur.
- Implement the solid treatment first, then enhance supported browsers with
  a translucent tint, `backdrop-filter`, a restrained border and soft shadow.
  Keep meaningful focus outlines distinct from decorative rims.

The full active glass-reference discussion was consulted. Its useful distinction
is **frosted diffusion versus liquid-inspired rims/reflections**, not two arbitrary
opacity presets. Its later corrections show that beautiful fixture dimensions
and passing tests are not owner acceptance. Verona's small-panel dimensions,
opacity values and native-window behavior are project-specific, not web defaults.

For this web app, CSS can blur only the available owned page backdrop, up to its
backdrop root. It cannot sample unrelated desktop windows. Do not copy native
Acrylic or Liquid Glass marketing claims, capture a screen to fake the material,
or blur foreground text with `filter: blur`. Rendered light/dark/busy-background
checks, readable text/focus and solid unsupported/reduced-transparency/forced-color
treatments are required. No idle animation loop is justified by glass.

## 5.5 Gesture architecture and alternatives

**Recommendation:** begin with native Pointer Events, a small pure gesture
classifier and the existing React state/provider. No backend, swipe microservice
or new dependency is required. Motion's drag support is a credible alternative
if animation requirements later justify it; its momentum, axis locking and
callbacks do not solve saving, source freshness or queue correctness for us.
Native HTML drag-and-drop and horizontal scroll-snap are not a match for two
different actions on opposite directions.

```mermaid
flowchart TD
    A[Primary pointer on eligible story content] --> B[Pending intent]
    B --> C{Vertical motion or browser cancel?}
    C -->|Yes| D[Native reading; no side effect]
    C -->|No; horizontal intent| E[Track horizontal displacement]
    E --> F{Release meets commit rule?}
    F -->|No or cancelled| G[Return card; no save or skip]
    F -->|Right| H[Next action once]
    F -->|Left| I[Idempotent save]
    I --> J{Save accepted?}
    J -->|No| K[Keep story; visible error]
    J -->|Yes| H
```

**Explicit assumption, not an owner quotation:** left-save also advances after
the save is accepted, giving a practical reading rhythm. The diagram makes this
assumption reviewable. Already-saved stories remain saved; never use the current
toggle operation as the left-swipe command.

Implementation constraints:

1. Declare `touch-action: pan-y pinch-zoom` on the intended interaction surface
   before a gesture. Preserve native vertical pan and zoom; `none` is not a
   shortcut. Check the scrolling ancestors' touch-action intersection.
2. Track pointer identity and primary-button state. Do not initiate on buttons,
   links, inputs, selectable controls or editable content. Respect text selection,
   additional pointers and browser edge navigation.
3. Distinguish undecided, vertical, horizontal and finishing states. Do not
   reinterpret an already vertical read as a save when the hand drifts sideways.
4. Commit on release, never pointerdown. `pointercancel`, lost capture, blur,
   unmount and a changed feed generation must clean up without a side effect.
   Capture only when appropriate; do not suppress a source link's normal click.
5. Visible labelled Save and Next buttons must invoke the same semantic commands.
   Keyboard shortcuts are supplementary, not the only non-swipe alternative.
6. Keep gesture displacement separate from semantic queue state. Do not re-render
   the whole application or write storage on every pointermove. Animation is
   presentation: reduced motion or a missing transition event must not stall or
   repeat a command.

Thresholds and timing remain **candidate parameters to qualify**, not published
human factors. Start with a minimum movement/dead zone plus dominant horizontal
displacement proportional to the card width. Reject small fast flicks rather
than making velocity alone sufficient. Tune on real touch devices with long
vertical reading, text selection and browser-edge gestures.

## 5.6 Queue, bookmarks and source lifecycle

Use the canonical source URL as identity, not an array index or headline. Keep a
bounded session queue and one active ID for the current feed generation; derive
matching entries from the existing validated feed. Search/filter changes form a
new selection and reset the reading position intentionally. Do not silently hide
all saved stories from home or wrap at the end and make old stories look new.
At the end, show completion with Previous, Undo, refresh and other sections
available. Previous returns to the last story; no extra card is counted.

Separate three responsibilities:

| Owner | State and responsibility |
| --- | --- |
| TeaProvider | Validated feed, source state, refresh/cooldown, URL library and theme |
| Deck state | Frozen response IDs, reversible cursor/count, selection identity, one-step undo and action lock |
| Gesture presentation | Pointer intent, displacement, cancellation and reduced-motion transition |

Bookmark commands need an idempotent `save`, distinct from the existing toggle.
Report accepted durable save, session-only save, capacity rejection and storage
failure honestly. A full library must keep the current story visible. A
session-only save must not announce durable success and disappear before the
reader can recover the source link. Do not mutate persistence from a reducer.

Undo should restore the immediately previous reading position, not silently
delete a bookmark. Removal remains an explicit existing Saved action. A one-step
undo does not justify retaining an unbounded headline history or replaying a
story after its source response has been invalidated.
Repeatable Previous is independent of that one-step Undo. It clears an obsolete
Undo pointer, revisits only this response and never removes a saved link.

The current provider intentionally clears feed data on refresh and after failure.
It refreshes successful visible sessions at five minutes. Therefore an initial
deck implementation must cancel gestures and clearly show refresh/unavailable
when the generation is invalidated, not resurrect a detached card from a ref.
It must also avoid index-based jumps when a successful response is reordered.
Keeping an old active story pinned during refresh would be an **intentional
future lifecycle change**, requiring explicit stale/error labelling and matching
policy/docs/tests; it is not already supported or silently approved by this design.

There is no need to change the .NET, source-rights or public Pages boundaries
just to implement the reader. A static export can run this interaction entirely
in the browser. Actual news access and entitled prices remain separate open gates.

## 5.7 Verification and periodic design review

Add focused tests for right-next/left-save, idempotency, exact one-story rendering,
vertical intent, diagonal ambiguity, cancellation, interactive descendants,
double-release/double-action protection, capacity/storage failure, queue exhaustion,
refresh invalidation and reduced motion. Verify source metadata is never created
by the interaction.

Retain the existing source-failure, navigation, search/filter, saved reload,
theme reload and direct root/project-prefix route checks. Verify every inventory
row above remains reachable on desktop and narrow mobile through the real menu;
assert no root horizontal overflow and no permanently obscured focus target.
Automated pointer dispatch is not proof of native touch scroll or browser-edge
behavior; real-device Safari/Chromium and screen-reader qualification remain
separate gates.

The owner's later +30-minute correction sets the active-development cadence to
60-minute architecture/design reviews and 75-minute documentation updates, with
45-minute Verona updates when available. Review actual
rendered states and make focused improvements that preserve feature access and
data honesty; document actual changes and use Verona when available. This
cadence is a work contract, not evidence that a scheduler is currently running.
Stop build-scoped schedules when work is paused or complete.
Do not manufacture code changes, commits or aesthetic claims just because a timer
fires.

## 5.8 Primary-source research receipts

These are platform/standard evidence, not proof this app has passed them:

1. [MDN touch-action](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/touch-action):
   native pan/zoom ownership, ancestor intersection and gesture-time restrictions.
2. [MDN Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events):
   shared input model, pointer identity, capture and browser cancellation.
3. [WCAG 2.5.1 Pointer Gestures](https://www.w3.org/WAI/WCAG22/Understanding/pointer-gestures.html):
   single-pointer alternatives; keyboard alone is insufficient.
4. [WCAG 2.5.7 Dragging Movements](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html):
   non-drag alternatives when a dragging interaction is used.
5. [WCAG 2.5.2 Pointer Cancellation](https://www.w3.org/WAI/WCAG22/Understanding/pointer-cancellation.html):
   release activation, cancellation and recovery.
6. [MDN backdrop-filter](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/backdrop-filter):
   partial transparency, owned backdrop and backdrop-root boundaries.
7. [MDN overscroll-behavior](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/overscroll-behavior):
   scroll chaining and boundary behavior, with support limitations; not permission
   to suppress all native browser navigation.
8. [Motion drag documentation](https://motion.dev/docs/react-drag):
   axis constraints, direction locking, momentum and callbacks for comparison.
9. [web.dev viewport units](https://web.dev/blog/viewport-units):
   large/small/dynamic viewports, scrollbar width and virtual-keyboard caveats.
10. [WAI-ARIA carousel pattern](https://www.w3.org/WAI/ARIA/apg/patterns/carousel/):
    explicit previous/next controls and avoiding inaccessible duplicate or
    automatically changing slides; consulted December9. This app retains
    article semantics and its reader-specific heading focus, not a claim of
    complete APG or screen-reader conformance.
11. [MDN scrollbar-gutter](https://developer.mozilla.org/en-US/docs/Web/CSS/scrollbar-gutter):
    reserving classic-scrollbar space versus overlay scrollbars; consulted December9.
12. [MDN ::-webkit-scrollbar](https://developer.mozilla.org/en-US/docs/Web/CSS/::-webkit-scrollbar):
    nonstandard thumb/track/button styling, the overriding standard properties,
    and usability cautions. The local decorative enhancement retains native
    keyboard/wheel/drag behavior and system-color fallbacks; it is not a general
    recommendation or a WCAG conformance claim.

Public documentation copies only original project prose and links to sources.
Private cross-project discussions and their screenshots are not redistributed.
