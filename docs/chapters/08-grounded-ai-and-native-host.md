# 8. A writer boundary is not a working writer

**Question:** how can Tea become a lively story without inventing why an event
happened, and without making Copilot CLI part of the application?

Read chapters2 and7 first. By the end, distinguish a source receipt, generated
interpretation, actual model readiness and a self-hostable application package.
This chapter covers the December8 implementation, not accepted model quality.

## December9 direction and in-progress checkpoint

The owner rejected the per-story "Brewing" wait, then explicitly parked local
models in favor of Copilot for the personal local app. Native setup below is
historical research; do not reinstall or restart it as the default. Copilot is
the selected next adapter, not an already working runtime in this checkpoint.

`PreparedNews` and `NewsPreparationWorker` now collect source metadata independently
of a browser, reuse compatible persisted narratives, and withhold unfinished or
invalid stories. Each published article includes its completed four-beat receipt.
The frontend renders that embedded result rather than starting model requests.
Source/model/prompt identities still control cache reuse. Transient failures have
bounded delayed retries; invalid output is withheld. Original report links and
timestamps remain independent of model output.

Backend66tests and formatting passed; frontend47unit tests, lint and types passed.
An actual pre-migration API read returned four ready narratives in134ms, with
152pending and one timeout withheld. Browser fixtures still describe the former
on-demand writer and have not yet been migrated or qualified. The owner requested
this checkpoint be pushed before stopping/removing the installed native runtime
and model; cleanup and Copilot integration are subsequent work, not claimed here.

## 8.1 The change in direction

The owner rejected the India-US relations example: a conversational header
followed by a publisher excerpt still felt like a summary. They explicitly
permitted redesign around AI. Tea must connect what happened, why, conditional
relevance for holders of named companies, and what to watch next. This
supersedes the original no-runtime-AI restriction, not the ban on invented news.

The boundary is ordinary server-side HTTP. A local OpenAI-compatible runtime
can implement it; Copilot CLI, a logged-in chat or a subscription is not an
inference entitlement or a process to launch per article. ELI5 remains an
illustrative toy/game explanation; Investor Mode retains source evidence.

```mermaid
flowchart TD
    A[Reviewed RSS metadata] --> B[Backend-owned archive]
    B --> C[GET editorial: inspect status/cache only]
    B --> D[Active story POST: local origin and request header]
    D --> E[Single inference slot and 120-second deadline]
    E --> F[Replaceable server-side HTTP model adapter]
    F --> G[Complete JSON and source-anchor validation]
    G --> H[Bounded source/model/version cache]
    H --> I[Shared Tea and conditional stock badges]
    C --> I
    E --> J[Explicit unavailable, timeout or busy response]
    G --> J
```

*Figure08-01. The server owns source selection and inference. Opening a card
reads cached status and automatically requests missing Tea once. Lists do not
start inference for their cards. A failed gate does
not route to a template disguised as a generated story.*

## 8.2 Four beats, several different claims

`NarrativeDraft` contains happened, why, shareholder, watchNext and impacts.
The event must be reported. Cause may be reported or unknown, not inferred.
The remaining beats can be source-anchored interpretation or explicit unknown.
Each non-unknown beat needs one to three exact source substrings; an unknown
beat has none. Combined text is bounded to280words and individual fields have
character limits. The prompt asks for flowing prose without four headings.

An exact quote check proves only that an anchor occurs in the title/excerpt.
It does **not** prove entailment, factual accuracy or that generated prose
preserved every qualifier. Prompt instructions and a JSON validator cannot
guarantee that a model never hallucinates. Generated interpretation is labelled
in Investor Mode; the original excerpt/link remains independently accessible.
Live-model adversarial review and tone acceptance remain required.

Named stocks come from a ten-company official-NSE-reviewed subset, not a
complete security master. Whole-name/symbol boundaries avoid some ambiguous
matches; bare "Reliance" is deliberately not enough. This is mention detection,
not exposure analysis. Every supplied company gets one conditional impact;
the model cannot add peers/tickers. Green/red mean potential upside/downside,
grey means unclear/not assessed, never unaffected. Empty coverage renders no
badge wrapper. Badges precede category labels on swipe, list and detail cards;
their conditions and accessible labels remain reachable.

Brief reserves a fixed badge track even when that component returns no DOM.
This keeps category/headline positions stable when badges arrive or stories
change. Extra badges scroll within that track; expanded conditions remain
readable below the byline. See chapter5's badge-alignment receipt.

## 8.3 Identity, concurrency and failure

The SHA-256 cache key includes original title/excerpt/URL, publisher, publication
time, primary feed, provider endpoint, model, declared revision, prompt version
and reviewed-stock version. Observation/receipt time is excluded: refreshing
an unchanged source is not a reason to pay for another narrative. A changed
excerpt or model revision is a different result.

The browser shares at most256 source-keyed status records. It makes GET requests
when an ungenerated story becomes active. A configured `not-generated` response
triggers one POST with `X-Market-Tea-Editorial: 1`; failures stop and expose an
explicit **Brew this story** retry. Unmounting aborts owned work. Unconfigured
status is rechecked on a later activation rather than cached forever.
The API accepts configured fixed loopback reader
origins and reads only archived Indian-scoped URLs. It does not fetch arbitrary
URLs supplied by the browser. A missing archive record is404.

One backend generation slot returns429when busy instead of building an
unbounded queue. The complete model operation has a120second deadline. The
adapter rejects redirects, oversized responses above48,000bytes, partial
completion, tool-call termination and malformed/extra JSON fields. The browser
also bounds its response to64,000bytes and deadlines to20/125seconds.
No retry loop is installed. Endpoint configuration is server-owned: HTTPS,
or loopback HTTP; no embedded credentials/query/fragment.

The cache retains at most256 entries/four MB, with exclusive single-process
ownership and same-directory replacement. Corruption/permissions failures
surface explicitly, never reset silently. This is prototype JSON persistence,
not a multi-instance database or a power-loss durability guarantee.

<a id="08-q1"></a>

**Predict08-Q1:** a source's receipt changes but its excerpt does not. Should
opening its detail generate a second story? [Answer08-A1](#answer08-a1).

## 8.4 Connect and qualify the actual native writer

The review now runs an actual CPU-only llama.cpp server and Qwen3.5-9B model.
No news is sent to an external inference service and no paid API or Copilot
process is involved. Nothing in the startup helpers downloads weights, silently
substitutes a model or activates a provider.

The earlier2.9GiB free-RAM observation was real, but not a permanent resource
limit. A later7.8GiB snapshot allowed a bounded larger-model trial. Likewise,
a guessed Hugging Face path returning401 was not an authentication requirement:
the correct repositories were public. GitHub's `/releases/latest` selected an
assetless stable release; the release listing exposed the actual b13075 assets.
Resolve actual bytes and licenses before interpreting an unsuccessful lookup.

Two4B candidates were rejected after actual news probes. JSON-object output
omitted inference anchors; schema-constrained output fixed structure but still
invented a retail identity and timeframes. A same-model review pass did not
reliably remove unsupported claims and added latency. A newer4B trial also
mistook an existing-share sale for dilution. The final implementation uses a
single larger-model call, not that abandoned two-pass experiment.

The adapter now sends strict `json_schema`, with every required field, basis
alternatives and impact count constrained. Quote values are selected from exact
source sentence/headline anchors, and stock symbols from the supplied mentions.
Application validation remains independent. These controls prevent several
structural failures, not unsupported reasoning inside otherwise valid prose.
The prompt explicitly distinguishes missing evidence from evidence of no
effect, a partial sale from a complete exit, and a share transfer from issuance.
Prompt revision is provenance, not a browser wire-schema version: the client
validates the actual fields instead of rejecting every revision afterv1.

### Pinned local dependencies

| Dependency | Resolved identity |
|---|---|
| Native CPU runtime | ggml-org/llama.cpp b13075, `llama-b13075-bin-win-cpu-x64.zip` |
| Runtime archive SHA-256 | `f4f91398056d28d5259419f683599221972bb3ca5dc062109cccb3e6b003d93b` |
| Model | unsloth/Qwen3.5-9B-GGUF, revision `3885219b6810b007914f3a7950a8d1b469d598a5` |
| Weight file | `Qwen3.5-9B-Q3_K_M.gguf`,4,673,643,744bytes |
| Weight SHA-256 | `8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393` |
| Original model license | Apache2.0, Qwen/Qwen3.5-9B `LICENSE`, retained beside local weights |

Prepare these ignored locations under the checkout; do not commit binaries,
weights, archives, caches or news bodies:

```text
.local\writer-runtime\b13075\bin\llama-server.exe
.local\models\qwen3.5-9b\Qwen3.5-9B-Q3_K_M.gguf
.local\models\qwen3.5-9b\LICENSE
```

Public download receipts:

- https://github.com/ggml-org/llama.cpp/releases/tag/b13075
- https://github.com/ggml-org/llama.cpp/releases/download/b13075/llama-b13075-bin-win-cpu-x64.zip
- https://huggingface.co/unsloth/Qwen3.5-9B-GGUF/resolve/3885219b6810b007914f3a7950a8d1b469d598a5/Qwen3.5-9B-Q3_K_M.gguf
- https://huggingface.co/Qwen/Qwen3.5-9B/blob/main/LICENSE

Verify archive/model hashes before extraction/use; retain upstream notices.
The startup helper rechecks the model hash. It refuses an occupied8081port
and requires free RAM above weight bytes plus2GiB minimum headroom; this startup
check is not continuous memory isolation or a universal sizing guarantee.
It binds loopback with four low-priority CPU threads, one slot,4096context,
bounded batches and no additional RAM prompt cache. Built-in web UI, agents and tools
are disabled; CORS is restricted. Thinking is explicitly disabled through the
verified chat-template option and zero reasoning budget.

From the candidate root, use separate terminals:

```powershell
.\tools\start-local-writer.ps1
# After http://127.0.0.1:8081/health reports ok:
.\tools\start-local-api.ps1
```

The API helper refuses an occupied5100port, checks model health/alias, builds
into separate ignored artifacts and preserves the original backend contentRoot
and archive. It sets actual model identity/revision without client credentials.
The equivalent backend-only configuration is:

```powershell
$env:Editorial__Endpoint='http://127.0.0.1:8081/v1/chat/completions'
$env:Editorial__Model='market-tea-qwen35-9b'
$env:Editorial__ModelRevision='qwen3.5-9b-q3_k_m-8fed90306e4f019e2bf35f3766470b7bc59ea1a9dae00f5ceb20b43cb5514393'
```

The runtime must support non-streaming JSON-schema chat completions and the
requested token envelope. `Editorial__ApiKey`, if needed by an authorized
provider, stays backend-only. Never put it in `NEXT_PUBLIC_*`, a URL, source
control, a screenshot or command-line argument. A remote endpoint sends the
bounded source text outside the local machine and needs an explicit provider/
rights decision. Do not silently activate it.

The final live3101browser automatically generated an actual HDFC Bank departure
story with its four beats, stock receipt and no page errors, in77.5seconds.
A subsequent cache read took24ms. A real BusinessLine partial-sale story took
49.7seconds and retained reported attribution without inventing dilution.
Earlier9B probes took47-84seconds. A post-probe snapshot found5.93GiB process
working set and2.36GiB free system RAM. These are laptop/shared-load samples,
not peak allocation, throughput, cheap-server cost or human tone approval.
No broad adversarial corpus, independent factual verification or guarantee
against hallucination is established. Source reports remain in Investor Mode.

<a id="08-q2"></a>

**Retry08-Q2:** the runtime is reachable but returns length-truncated JSON.
Which state should the reader show? [Answer08-A2](#answer08-a2).

## 8.5 Package the app without a Node runtime server

Run from the candidate root, with installed frontend/build prerequisites:

```powershell
Set-Location C:\devdesk\homedesk\SpillTheMarketTea\.local\swipe-reader-candidate
.\tools\build-native.ps1
```

The script refuses an existing output or a path outside this checkout's
`.local`. It snapshots Git-listed working source into a new isolated directory,
excludes environment examples and rejects private/generated inventory entries.
Ignored archives, context, credentials and model weights are not copied.
It builds Next with Webpack and public API origin `/`, publishes .NET10 and
copies the export into `app\wwwroot`. It does not production-build into the
active preview's `.next`, start a service or replace its archive.

Run the published `MarketTea.Api.dll` from its `app` directory with .NET10
and `--urls http://127.0.0.1:5100` after coordinating any existing process.
The same process serves default/deep HTML routes, static assets and API routes.
Node is a build prerequisite, not a production server requirement. A local
model remains a **separate** runtime; no inference binary/weights are bundled.
This is not Native AOT, a self-contained .NET runtime or a public deployment.
The model must stay private; personal RSS rights and loopback middleware remain.

An isolated release package was exercised on5103without changing the active
3101/5100review lane: eight actual HTML routes, same-origin news/editorial
requests,160actual stories including14with recognized companies, exact source
excerpt preservation and320pxcontainment. Dark desktop and light mobile
captures were inspected privately. These are one environmental observation,
not fixed feed counts, a live model result or human visual approval.

## 8.6 Source and qualification register

| ID | Inspected source | Supports / limits |
|---|---|---|
| AI-01 | Application/EditorialContracts.cs, StoryEditorial and EditorialValidation | Identity, single-slot, deadlines and structural/anchor gates; not semantic truth |
| AI-02 | Infrastructure/OpenAiEditorialWriter.cs and JsonEditorialCache.cs | Strict schema/source-anchor HTTP boundary and bounded storage; not semantic truth |
| AI-03 | Domain/ListedStocks.cs, official EQUITY_L.csv reference | Ten reviewed identities; incomplete mention coverage, not price impact evidence |
| AI-04 | Api/Program.cs, ApiTests.cs and EditorialTests.cs | GET/POST/origin and failure contracts; isolated test reporting never ships |
| AI-05 | components/editorial-session.tsx, lib/ai-editorial.ts and reader.spec.ts | Active-only auto-brew, explicit retry, provenance revisions and leading/empty badges |
| AI-06 | tools/build-native.ps1, next.config.ts and actual isolated release run | Same-origin standalone .NET package and two build workers; no Node production server, model or public rights claim |
| AI-07 | https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md, reviewed December8 | Runtime protocol/CPU capability; not an installed binary, resource benchmark or model license |
| AI-08 | Pinned public dependency receipts in8.4; tools/start-local-writer.ps1 and start-local-api.ps1 | Actual licensed local runtime, bounded launch and API wiring; not bundled inference or public RSS rights |

Sources are the December8working implementation on `design/swipe-reader`.
The initial backend gate passed59cases; frontend46unit cases/lint/types pass.
The integrated21-case development run passed19, skipped the production-export
case and failed a narrow Learn navigation assertion during concurrent build.
That exact case then passed unchanged in isolation. No cause was established;
it is not evidence that a storage defect was fixed. The archive case was
corrected to check original excerpts in Investor, not absent AI prose in Tea.
Final follow-up evidence belongs in the workstream/journal.

The final integrated rerun passed20development browser cases with the
production-prefix case intentionally skipped, after lint/types and46unit
cases passed again. The final `native-editorial-ready` package independently
served eight real HTML destinations,161actual stories in a later receipt
and JSON `not-configured` with no narrative. The bounded5103helper was then
stopped. These follow-ups do not establish an explanation for the first
navigation failure, real inference or public-deployment readiness.

No PDF/offline book edition or diary edition is delivered by this chapter.
Those companion production/review gates remain outstanding.

The later native-writer gate passed60backend cases/format,47frontend unit
cases/lint/types and23development browser cases, with the production-prefix
case intentionally skipped. Section8.4 records the distinct actual-model
evidence. The older `native-editorial-ready` package above was not rebuilt
and does not contain this later auto-brew/model integration.

## Explained answers

### Answer08-A1

[Back to08-Q1](#08-q1). No. The unchanged source/
provider/model/version identity selects the existing entry, and GET does not
start inference. Conflating receipt time with source identity creates redundant
generation and variable wording without new evidence.

### Answer08-A2

[Back to08-Q2](#08-q2). An explicit writer
failure with no partial narrative or directional badges. Reachability is not
successful completion. Preserve the original report in Investor Mode and
diagnose token limits/model output before another explicit attempt.
