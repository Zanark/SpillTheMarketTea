# Market Tea contributor contract

Read README.md, TODO\00_INDEX.todo, docs\README.md and affected source before
editing. Follow the development-documentation-manual. Keep numbered workstreams
and their eight required fields, stable GitHub issue/Project identities, detailed
causal journals and source-backed architecture decisions.

## Product invariants

- No fictional news or market observations in any application build, including
  GitHub Pages. Synthetic inputs are allowed only in isolated automated tests.
- Never label delayed, historical, stale or merely recently fetched data real-time.
- No unlicensed redistribution, broker-order integration or credentials in clients.
- The owner's December 8 storytelling correction permits a grounded AI writer.
  Keep inference server-side, opt-in through configuration and replaceable.
  Never invent reporting, imply model output is independently verified, or
  turn a directional hypothesis into a guaranteed price move. Original
  educational reference text remains distinct from current-news evidence.
- Missing/failed provider data stays unavailable with explicit provenance/errors;
  never silently substitute prices, instruments, stories or invented explanations.
- Protect source rights; disabled-by-default sources require a reviewed rights record.
- Local news defaults to all six reviewed Mint/BusinessLine RSS channels.
  Keep publisher/feed membership through exact-URL deduplication so a cross-listed
  story remains selectable in every originating channel. Do not fetch arbitrary
  user-entered feed URLs. Preserve publisher-specific provenance and legacy saves.
- Brief's normal view is story-first: simple Refresh, icon menu and collapsed
  filters. Keep receipts/limitations reachable without restoring diagnostic banners.
- No personalized investment advice. Investor Mode is educational context.
- Spill the Tea is not a generic concept slot. Share the source-gated editorial
  engine across swipe/detail readers; preserve exact attributed RSS evidence,
  qualifications and numeric units. Keep related concepts, ELI5 and Investor
  context separate. Never promote a preview, question or survey into a policy
  decision, or label RSS-based framing as a verified full-article narrative.
  Record classifier/template/rule versions and selected patterns; receipt time
  must not randomly change editorial patterns for unchanged source inputs.
- Reading modes have different depth, not just different headings. Tea is a
  short conversational news tidbit, without research advice or RSS scaffolding.
  ELI5 uses plain toy/friend/game analogies and explains unavoidable names.
  Investor Mode owns detailed context, original-report links, publisher excerpts,
  source limitations, references and receipts. Keep its extra detail out of
  Tea/ELI5. Analogies are illustrative, never fictional news observations.
- India is the default site-wide target market. US selection shows Coming soon
  throughout the app, preserves the Indian reader's choices and never relabels
  Indian content or fetches a pretend US feed. Current RSS coverage requires an
  explicit Indian-market reference; disclose that this bounded rule is not
  exhaustive geographic or financial-event classification.
- The minimalist swipe-reader redesign must preserve feature access, not remove
  functionality. Keep all existing destinations, search, topic filters, all
  explanation modes, source/provenance information, saves and theme controls
  reachable through visible navigation or an accessible menu. Retain the full
  agreed roadmap; clearly distinguish unavailable and not-yet-built features.
- Home interaction: one story at a time; right swipe advances, left swipe saves;
  vertical scrolling reveals explanations with Spill the Tea first. Provide
  equivalent visible buttons and preserve native vertical reading and zoom.

## Engineering

Next.js/TypeScript frontend; .NET modular monolith; PostgreSQL persistence path.
Domain stays independent of framework/provider SDKs. Keep API thin, source
adapters replaceable, financial values decimal, status/timestamps explicit.
Static export is a deployment mode, not a replacement backend.

Responsive semantic UI, visible keyboard focus, reduced motion and signed price
changes. Theme toggle stays directly on the navbar with sun/moon sunrise/sunset
motion and a smooth palette fade; reduced motion is instant and hydration must
not replay an animation. Never animate layout or swipe transforms for a theme change.
Test exact user interactions,
failure paths and production base-path navigation.

## Ownership and delivery

Shared Windows environment: isolate test processes/profiles/state and stop only
known owned helpers. Context stays ignored; sibling stores are read-only.
Use approved GitHub credential runner, verify Zanark login and both Git author/
committer. User authorized frequent coherent verified commits and pushes.
Publication requires evidence at the actual target, not a local-build claim.
