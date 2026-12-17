# 9. Frosted glass that stays readable

How do you put an unpredictable photograph behind a reading surface without
making the text, navigation, or source link unpredictable too? Market Tea's
answer is to give the photograph, the frosted material, the ink, and the
controls different owners. This chapter explains how to reconstruct the public
website's material system, not how to export its separate Instagram posters.
The source cutoff is [`e139d9a`][source]. Values below are observations of
this implementation, not defaults for every project or a new browser audit.

## Build the scene before tuning the glass

```mermaid
flowchart TD
    A[Page palette and ambient light] --> B[Selected story scene]
    B --> C[One direct publisher photo with edge masks]
    C -->|Pixels sampled behind the surface| D[Card backdrop blur and photo tone]
    D --> E[Card tint plus optional edge glint]
    E --> F[Sharp heading, credits, tabs and prose]
    B --> G[Independent fixed reading actions]
    A --> H[Unfiltered masthead text over feathered backdrop layers]
```

*Figure 9.1. Painting and ownership, not DOM nesting. The photo is a sibling
behind the card, not an image inside each panel; the dock doesn't move with the
story.* Read the diagram bottom-up when debugging text that looks blurred: the
ink should never be part of the filtered backdrop.

| Layer | What Market Tea paints | What it must not own |
| --- | --- | --- |
| `.editorial-shell` | Isolated ambient layer behind the page: fixed, noninteractive pseudo-element with green at 12%/25% and blue-green at 85%/72%; both radial gradients fade by 55%, then `blur(55px)` softens the composite. | No foreground text, pointer targets, or story identity. |
| `.story-scene` / `StoryBackdrop` | Isolated stacking context and one active source photograph at `z-index:-1` inside the scene. Shared by Brief and detail. | No per-mode photos, copied publisher assets, or invented fallback imagery. |
| `.swipe-story` / detail `article` | Supported browsers sample the background with `blur(24px) saturate(.9)` and a photo-only tone filter. Alpha belongs on the fill; square Brief geometry and a restrained top glint distinguish its edge. | No parent `opacity`, foreground blur, or change to the story's dimensions just because its image changes. |
| Masthead | Transparent, borderless newspaper grid. Two noninteractive pseudo-elements filter only what's behind it; brand and controls remain sharp. | No opaque header strip over the image; no transparent element blocking hits through the empty masthead. |
| Dock, menu, Share | Dock is denser than the reader; menu is solid and independently scrollable; Share is a solid dialog with its own darkened backdrop. | No requirement that every surface share one blur, alpha, or fallback rule. |

Build the solid, readable version first. `backdrop-filter` softens pixels
behind a surface; `filter: blur(...)` on the surface softens its content.
`opacity` on the container composites text, focus rings, and children too.
A background color with alpha changes only the paint. Keep blur, tint,
highlight, and masks separate so a preference can disable one without
quietly disabling the others.

## A photograph that fades into the page

`StoryBackdrop` keeps the last natural height/width **for the same image
URL**; a different URL initially uses `9/16`. It renders a direct `<img>`
with lazy loading, asynchronous decode, no referrer, no drag, and a
publisher caption/credit where available. Both the exposed photograph and
credit link to the report. A rejected or failed image is explicit and
releases the photo-dependent offset; absent media does not produce a fake
picture. Changing modes does not create a new photograph. Test effective
readiness with `img.decode()`: `data-image=ready` alone is not a decode
receipt.

```text
maximum width = min(1360px, viewport width - 32px)
ratio         = natural image height / natural image width
photo height  = min(765px, 70svh, maximum width * ratio)
actual width  = min(maximum width, photo height / ratio)
```

The centered figure uses
`object-fit: contain` and top alignment. At viewport heights up to 650px,
Brief instead caps the image at `32dvh` and the aspect-derived height.
The photo has no frame, fill, rounding, padding, shadow, or forced cover
crop. `brightness(.8)` dims **only** the image.

| Mask | Percentage : alpha, in source order |
| --- | --- |
| Vertical | `0:0, 4:.06, 8:.22, 12:.50, 16:.78, 20:.94, 24:1, 55:1, 62:.94, 69:.78, 77.5:.50, 86:.22, 94:.06, 100:0` |
| Horizontal | `0:0, 2:.15, 4:.50, 6:.85, 8:1, 92:1, 94:.85, 96:.50, 98:.15, 100:0` |

Intersect the masks (`mask-composite: intersect`, WebKit `source-in`).
The top dissolves over 24%, the bottom over 45%, and each side over 8%.
These are *alpha* stops: painting a gradient to black gives a dark
border rather than revealing the actual page. Sizing the photo itself
keeps the mask from falling in an empty letterbox.

Brief starts the card `photoHeight / 3` below the photo top. It can raise
the whole scene by `max(-.3 * photoHeight, -mastheadHeight)`. Detail moves
the photo up `.3 * photoHeight` and sets article lead space to
`photoHeight / 30`, preserving one-third separation. A transparent deck
wrapper releases pointer events; the card, real controls, and preview
buttons opt back in. The empty masthead similarly releases hits in Brief.
The exposed photo still needs a real focus target, not merely a visible
region behind a transparent click blocker.

## Frost, tint, glint and tone are four controls

| Token or effect | Dark | Light |
| --- | --- | --- |
| Page / solid surface / ink | `#181b19` / `#202421` / `#efeee8` | `#f4f2eb` / `#fffef9` / `#242b25` |
| Photo-scene muted ink | `#f2f4ec` | `#253121` |
| Base card color and default alpha | `rgb(0 0 0 / .60)` | `rgb(255 254 249 / .45)` |
| Brief glint color | `rgb(211 237 222 / .015)` | `rgb(255 255 255 / .65)` |
| Photo tone ceiling parameter | `.38`, brightness | `.35`, brightness between two inversions |

The Brief glint is a 135-degree gradient transparent by 48%, plus a
one-pixel inset top highlight. Detail uses the tint and filter without
the Brief's gradient. Lower tint lets more of every background through;
blur reduces detail but doesn't make the brightest pixel dark enough for
light ink or the darkest pixel bright enough for dark ink.

For chosen tint alpha `a`, dark uses
`brightness(min(1, .38 / max(.01, 1 - a)))` in the backdrop pipeline.
Light inverts, applies `brightness(min(1, .35 / max(.01, 1 - a)))`,
and inverts back. `.01` avoids division by zero and the `min` prevents
amplification. This bounds the offending extreme *behind the glass only*.
It is a palette-specific RGB treatment, not a WCAG luminance equation
or a guarantee for every arbitrary image, font, or color combination.

**Worked example:** at dark 60% tint the multiplier is `.38 / .40 = .95`.
At light 45%, the inverted channel multiplier is `.35 / .55`, about
`.636`. **Changed condition:** move from light 45% to 0%. The multiplier
becomes `.35`; the user-selected fill becomes transparent, but the photo
tone operation, blur, and subtle highlight are distinct effects and can
remain. The exposed portion still uses only the photo's original
brightness and masks. At 100% the base covers the backdrop.

The range control is 0–100 with integer steps and a visible readout. The
provider normalizes to `--card-opacity` on the document root. An unset
preference follows the theme default, while an explicit zero stays zero
through a theme change or reload. The v3 format records only the override;
the old v2 autosaved value of 60 is treated as unset, and validated v2
non-60 overrides survive. Don't use a truthiness check to restore this
setting. Lack of filter support, reduced transparency, and forced colors
are independent of what the user saved.

## Padding, type and control density

**Masthead.** Fixed words use Times New Roman/Times at regular weight,
up to 104px, line-height 1 and tracking `-.055em`. Only the `tea`
accent uses a rotating self-hosted script set, not the body or buttons.
The normal desktop grid uses `8px … 4px` padding and at least a 24px
inline inset; phone insets are 16px. The general header adds a row for
controls at 701–1199px and at widths up to 700px. Brief sizes the masthead
with `clamp(96px, 16dvh, 164px)`, then uses 64px on short screens.
With mask and backdrop support, two pseudo-elements fade behind the
header: 4px blur held to 45%, transparent by 100%; 16px blur held to
20%, transparent by 85%. The paper/cup mark uses dark `#84bda4` or
light `#286b50`. The brand's subtle shadow keeps it legible over imagery;
it is not an instruction to shadow every text run.

| Reader part | Normal layout | Narrow or short behavior |
| --- | --- | --- |
| Brief card padding | 36px inline; block `clamp(10px, 2.5dvh, 28px)`. | 22px inline up to 600px; `10px 16px` at heights up to 650px. |
| Detail card | `clamp(16px, 4vw, 36px)` inline; `clamp(20px, 4vw, 40px)` block. | Georgia headline `clamp(26px, 4vw, 42px)`; publisher and Save/Share row wraps independently of the headline. |
| Opening and headline | 22px after opening; topic label has 14px separation; Georgia regular `clamp(30px, 3vw, 40px)` / `1.25`, `-.035em`, with 18px bottom margin. | 18px opening inset up to 600px; 24px headline in short Brief. |
| Byline and photo credit | Byline wrap gap `4px 12px`; credit gap `0 12px`, 16px bottom margin, 11px/1.55, 44px link target. | Wrap cleanly; keep the link keyboard reachable instead of hiding the credit. |
| Tea and hook | Segoe UI body, 17.1px/1.75, 18px paragraph separation; hook 24.7px/1.45. | 17.1px/1.7 and 22.8px/1.45 hook on narrow cards. |
| Explanation typography | Justify `p`, `dd`, and `blockquote` in the panel, normal last-line alignment and auto hyphenation. The impact separator gets a 16px top inset. | Never justify labels, headings, buttons, or tabs. Test actual long words and zoom. |
| Three mode tabs | Equal columns, 8px gap, minimum 44px per control, 14px label, 2px selected underline, visible inset focus. | 12px labels in narrow/short states; preserve targets, not just visible text. |

Reserve a minimum space for one badge row before the title. When badges
do not fit, the group grows vertically so every badge stays accessible
without horizontal scrolling. The source note follows the last row. The badges have
square edges, directional ink, modest shadow, a top highlight and glow;
they are not miniature blur panels. The compact context line preserves
access to details without repeating them in each badge. Story actions use
muted gold for Save/Previous and green for read/Next; that palette is
separate from how stock movements are encoded.

## Fixed controls, independently scrolling prose

Brief uses a viewport-height flex shell (`100svh` fallback, then `100dvh`)
and `min-height:0` down the available-height chain. Reserve space for the
controls before sizing the story, not after a long article pushes them
down. The primary dock stays fixed 8px above the bottom safe area. It is
at most 932px wide normally, 660px in depth view; the layout reserves
88px at the bottom, or 140px at widths up to 1100px where secondary
controls move above it. The dock uses a much denser `.88` theme tint and
16px blur when supported. The menu has a solid surface, width
`min(332px, 100vw - 32px)`, 12px padding, and one bounded native
scroll area. Place the receipt and RSS import inline, so a short
viewport doesn't hide them in a nested absolute panel.

Brief's heading can scroll within its own height cap (55%, or 45% in short
mode). The mode bar now sits outside the independently scrolling
explanation panel; don't copy the previous geometric sticky detector.
`ExplanationModes` listens passively to the visible panel and sets
`data-stuck` from `scrollTop > 0`. At rest the bar borrows the parent glass:
a 6%-white glint, no separate backdrop filter and no filled tab tiles.
After scrolling it blends 70% of the card tint with transparent and filters
behind its own surface at `blur(18px) saturate(.9)`. The panel uses a 12px
mask at each edge, 12px/16px block padding, and 16px scroll padding.
Hidden scrollbar chrome does **not** turn off scroll. The three tabs
expose roving focus, arrows/Home/End, associated tabpanels, and only the
active content. Preserve native wheel, keyboard, text selection, vertical
pan, and pinch zoom. Detail shares the visual modes but not the Brief
panel listener.

Reduced transparency removes decorative ambient/feather layers, masks
where scoped, and glass filters, with solid reader, tab and dock surfaces.
Forced colors restore system ink/surfaces/focus, remove decorative brand
and title shadows, and simplify the optional 3D scene. Reduced motion is
a different preference: the sun/moon control uses an explicit 1200ms
palette change, not a transition on geometry or swipe transforms, and
reduced-motion users get an immediate switch. The Share dialog has a
separate `.5` dark / `8px` blur `::backdrop`; verify auxiliary surfaces
on their own before making an app-wide fallback claim.

## Verify the material, not just the declarations

1. Read the tests below and the [operation and release chapter][ops].
   Use an isolated profile/build and the production base-path run; don't
   drive or rebuild the user's live reader.
2. Decode contrasting photos. The backdrop regression checks 1440/390/320px,
   0–2px one-third alignment, original report reachability, stable card
   width, 8px dock clearance, credits, no referrer, and explicit errors.
   Screenshot samples check the top, bottom, both sides, and pixels
   **behind** the card. The masthead has a separate progressive-blur
   screenshot check.
3. Check contrast using actual computed tint/filter/glint over extreme
   backdrops. The backdrop test targets at least 4.5:1 for headline,
   byline and date in the covered cases. A cross-host run produced `NaN`
   from raw custom-property serialization; the repaired test resolves a
   computed swatch rather than treating a parse failure as contrast.
4. Try 0%, default and 100% tint, changing themes and reloading; verify
   forced colors, reduced transparency, reduced motion and the unsupported
   effect path separately. Test short portrait and landscape, enlarged
   text, focus order, image failure, and long text in each of the three modes.
   Check menu boundaries and page overflow; don't call a screenshot alone
   an accessibility pass.

**Historical boundaries.** A framed body image, filled tab tiles, dithered
surfaces, overly dense type, visible scrollbars, and midpoint overlap were
earlier trials, not the current recipe. Legacy chapter 5 retains that
history; refer here for the final cascade. The lower light tint exposed a
roughly 2.84:1 case; the fix changed only what shows through the card, not
the slider contract. Prior receipts qualify selected actual captures and
automated scenarios, not all physical devices, Safari versions, assistive
technologies, or GPU budgets. Prepared localhost and browser RSS Pages
share the material but not identical content or stock-analysis capabilities.

**Try it before reading the answer.** A portrait photo is capped and the
image appears to stop abruptly inside an otherwise soft scene. What should
you check before increasing blur? **Answer:** Inspect decoded natural ratio,
the painted image rectangle, and the width/height caps, then sample mask
pixels. If the mask is on a letterbox, stronger blur merely conceals the
geometry problem. Similarly, solve unreadable text at 0% with a tested
backdrop/ink treatment, not by silently moving the slider.

## Source and evidence map

| Claim | Where to verify at the cutoff |
| --- | --- |
| Palette, layers and responsive cascade | [`app/globals.css`][css], lines 14–17, 98–197, 228–307, 309–365. Later Brief selectors override earlier height, sticky and padding rules. |
| Same-story image, source link and decode lifecycle | [`components/story-image.tsx`][photo]; shared by `swipe-reader.tsx` and `story-reader.tsx`. |
| Keep the tab bar visually clear until prose scrolls | [`components/explanation-modes.tsx`][modes]; CSS lines 154–168 and 298–307. |
| Defaults, override persistence, migration | [`components/tea-provider.tsx`][prefs], `CARD_OPACITY_DEFAULT`, storage reader, root CSS-property writer; `shell.tsx` range. |
| Palette motion, badges and focus | `components/theme-toggle.tsx`, `app/stock-badges.css`, `app/globals.css` lines 54–82 and 250–279. |
| Checks, failure cases, historic deployment scope | [`reader.spec.ts`][reader-tests], [`browser-rss.spec.ts`][rss-tests], [chapter 4][ops], [chapter 5][history], and the [development journal][journal]. |

[source]: https://github.com/Zanark/SpillTheMarketTea/tree/e139d9a1e1183600003ed59303a98018822901ab
[css]: https://github.com/Zanark/SpillTheMarketTea/blob/e139d9a1e1183600003ed59303a98018822901ab/frontend/market-tea-web/app/globals.css
[photo]: https://github.com/Zanark/SpillTheMarketTea/blob/e139d9a1e1183600003ed59303a98018822901ab/frontend/market-tea-web/components/story-image.tsx
[modes]: https://github.com/Zanark/SpillTheMarketTea/blob/e139d9a1e1183600003ed59303a98018822901ab/frontend/market-tea-web/components/explanation-modes.tsx
[prefs]: https://github.com/Zanark/SpillTheMarketTea/blob/e139d9a1e1183600003ed59303a98018822901ab/frontend/market-tea-web/components/tea-provider.tsx
[reader-tests]: https://github.com/Zanark/SpillTheMarketTea/blob/e139d9a1e1183600003ed59303a98018822901ab/frontend/market-tea-web/tests/browser/reader.spec.ts
[rss-tests]: https://github.com/Zanark/SpillTheMarketTea/blob/e139d9a1e1183600003ed59303a98018822901ab/frontend/market-tea-web/tests/browser/browser-rss.spec.ts
[ops]: 04-operations-and-delivery.md
[history]: 05-swipe-reader-and-editorial-design.md
[journal]: ../development-journal.md
