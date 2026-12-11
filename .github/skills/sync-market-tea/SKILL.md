---
name: sync-market-tea
description: Open prepared Spill the Market Tea locally and sync publication-reviewed exact matches to GitHub Pages, leaving other stories as RSS. Comparison-only requests never publish.
---

# Sync Market Tea

1. Use `open-market-tea` to resolve the current review checkout, reuse or start
   the prepared localhost reader and API, and verify Spill the Tea, ELI5 and
   Investor Mode. Preserve saved stories, archived material, editorial attempts
   and the durable Copilot budget. For a comparison-only request, skip opening
   the reader: reuse the healthy API or report it unavailable. Do not start
   preparation to manufacture a match.
2. For compare-only, run `node tools\compare-public-tea.mjs` and report the
   dated counts. For sync, run it with `--review` to capture current exact
   matches in the ignored `.local\public-tea-review.json`. Use the existing
   Playwright installation (Edge on Windows). A failed scan means unknown
   overlap, not zero. No local writer calls are made by the checker.
3. Review the original write-ups for public reuse, source grounding, literal
   publisher copying, unsupported claims and investment advice. Preparation
   and URL equality are not clearance. Use a separate ignored approval file
   `.local\public-tea-approved.json` containing only the exact digests of
   cleared entries. Do not blanket-approve a batch. If nothing is cleared,
   leave Pages unchanged and say why.
4. From a clean checkout based on verified remote `main`, run
   `node tools\compare-public-tea.mjs --stage public-tea-approved.json`.
   It rechecks the deployed queue and rewrites only
   `frontend\market-tea-web\lib\public-tea.json` with still-matching approvals.
   Inspect the exact staged diff. No raw API payload, excerpts, photo bytes,
   evidence quotes, personal imports, private state or credentials may ship.
5. If the reviewed bundle changed, validate it and commit only that bundle
   with verified Zanark author and committer. Verify Zanark GitHub login via
   the approved credential runner; push the commit by ordinary fast-forward
   to `Zanark/SpillTheMarketTea` `main`. Never force-push, publish unrelated
   changes or alter another checkout. Verify the Pages run for the exact SHA
   and read back the approved overlay on an actual matching public story and
   the RSS fallback on a nonmatch. A successful push is not a successful deploy.
