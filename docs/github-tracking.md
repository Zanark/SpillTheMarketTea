# GitHub tracking adoption

Repository: Zanark/SpillTheMarketTea (public). Dedicated linked Project:
https://github.com/users/Zanark/projects/18.

Thirteen finite MT-NN workstreams map one-to-one to repository issues and Project
issue-items. Index 00 and perpetual ledger 99 are excluded. Local numbered TODOs
own public-safe managed issue bodies; comments stay untouched. Project status
uses actual discovered Todo / In Progress / Done options. BLOCKED stays open/Todo
with its reason in the mirrored workstream; it is not mapped to completion.

`tools\sync_tracking.py` is explicit local synchronization, not a daemon,
two-way editor or Actions credential consumer. Run through the development
manual's approved `with_github_token.py` runner. Without `--apply` it previews;
with `--apply` it verifies login, reuses stable marker identities, rejects
unexpected remote-body edits, writes backlinks, sets issue/Project status and
reads the result back. `TODO\tracking.json` stores non-secret IDs/body baselines.
Partial failures retain successful remote work for recovery, never delete issues.

No synchronization schedule or hosted PAT is installed. Backlinks are committed
and pushed with their coherent workstream checkpoint under the owner's explicit
commit/push authority. Git credentials and commit attribution remain separate.
