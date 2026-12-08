# 5. One story, every feature

> State: initial candidate implemented and locally hosted on port 3101;
> production export and device qualification remain open. The public Pages
> interface remains the original reading desk.
> Written December 8, 2026. No human usability or visual acceptance is claimed.

## Candidate implementation receipt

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

All six existing destinations remain in desktop navigation and the mobile
Sections menu; Brief/Saved also have bottom shortcuts. Source information,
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

Navigation contract: a compact masthead, prominent Brief and Saved destinations,
and a clearly named Sections menu containing every other section and source
information. A desktop navigation row may expose all destinations when it fits.
Mobile navigation must wrap or use the menu rather than a horizontally scrolling
strip. The existing rail is not a permanent requirement.

| Existing capability or agreed scope | Redesign access and invariant |
| --- | --- |
| The Brief | Home; one active story, with empty/loading/error alternatives |
| Markets | Named destination; retain quote slots and explicit entitlement status |
| Companies and Economy | Named section destinations and existing direct URLs |
| Learn | Named destination; preserve all concept entries and expandable context |
| Saved | Prominent destination; counts, remove, persistence and unmatched source links |
| Search | Clearly labelled control, possibly expanded from the masthead |
| Topic filters | Search/filter panel with visible selected state and reset |
| Spill the Tea, Explain Like I'm Five, Investor Mode | All three visible in order within the story; keep direct reader access |
| Original source and evidence | Source link plus readable provenance/limitations; not hidden by glass |
| Refresh and freshness | Discoverable status/refresh action with cooldown and explicit failures |
| Dark/light theme | Reachable control with sun and moon icons and persistence |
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
Compact masthead       Sections / Search / Theme
Source state and refresh
------------------------------------------------
One story
  Topic, original headline, source and index time
  Spill the Tea
  Evidence boundary and original source
  Explain Like I'm Five
  Investor Mode
  Provenance and primary concept reference
------------------------------------------------
Save / Next / Undo                  Brief / Saved
```

The diagram is hierarchy, not a rigid pixel-height specification. Normal text
zoom and short landscape screens must still allow all content to be reached.
Prefer one native vertical reading scroller over nested page/card scroll traps.
Use safe-area padding for bottom actions and viewport-aware sizing with fallback;
do not clip article content to make it appear to fit a screenshot.
Dynamic viewport units account for retracting browser toolbars, not automatically
the on-screen keyboard. Their updates are throttled and are not an animation
clock. Avoid `100vw` for a full-width shell when scrollbar width can cause overflow.

Source honesty is unchanged. Current content consists of original headlines and
index metadata plus related, prewritten educational concepts. It is not three
verified article-specific rewrites. The new presentation must say so. No
fictional headline, fake price, publisher image or fabricated summary may fill
an unavailable feed.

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
At the end, show completion with Undo, refresh and other sections available.

Separate three responsibilities:

| Owner | State and responsibility |
| --- | --- |
| TeaProvider | Validated feed, source state, refresh/cooldown, URL library and theme |
| Deck state | Current/remaining IDs, selection identity, one-step undo and action lock |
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

The owner requested recurring review. Alongside the existing 30-minute
architecture and 45-minute documentation schedules, a 30-minute design/frontend
review now inspects actual rendered states and makes focused improvements. It
must preserve feature access and data honesty, document actual changes and use
Verona when available. Stop build-scoped schedules when work is paused or complete.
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

Public documentation copies only original project prose and links to sources.
Private cross-project discussions and their screenshots are not redistributed.
