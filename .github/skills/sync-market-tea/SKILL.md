---
name: sync-market-tea
description: Open the prepared Spill the Market Tea reader and compare it with the live GitHub Pages RSS Brief. Use for Market Tea local-to-public comparison or publication preflight. Does not publish.
---

# Sync Market Tea

1. Use `open-market-tea` to resolve the current review checkout, reuse or start
   the prepared localhost reader and API, and verify Spill the Tea, ELI5 and
   Investor Mode. Preserve saved stories, archived material, editorial attempts
   and the durable Copilot budget. For a comparison-only request, skip opening
   the reader: reuse the healthy API or report it unavailable. Do not start
   preparation to manufacture a match.
2. From that checkout run `node tools\compare-public-tea.mjs`. It opens the
   actual Pages Brief in a fresh disposable browser and reads the local story
   list with a GET. Use the existing Playwright installation; Windows uses
   Microsoft Edge. Do not copy personal RSS tabs or retry publisher refusals
   through a new relay.
3. Report the observed time and counts: exact current source matches with Tea
   and ELI5 drafts, same URL but changed source text, matched without both
   drafts, public-only, and local-only. These are counts from the default Brief
   and the local API at inspection time, not promises of future coverage.
   The checker emits URLs and counts, never drafts or RSS excerpts. A failed
   scan means unknown overlap, not zero. Ready means available locally, not
   approved for publication.
4. **Do not push content from this checkout.** Pages has no prepared-story
   overlay yet. A matching URL does not grant rights or verify the local
   analysis. Do not export the local archive, raw API, publisher text/photos,
   model inputs, personal imports, or credentials. An eventual release should
   attach only reviewed original editorial with its provenance to matches on
   exact URL and unchanged source text. An unmatched, edited, expired, or
   unapproved story must keep its normal browser RSS experience. No model or
   localhost API belongs in the public runtime.
