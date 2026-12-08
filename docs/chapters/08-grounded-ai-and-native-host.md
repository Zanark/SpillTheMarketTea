# 8. A writer boundary is not a working writer

**Question:** how can Tea become a lively story without inventing why an event
happened, and without making Copilot CLI part of the application?

Read chapters2 and7 first. By the end, distinguish a source receipt, generated
interpretation, actual model readiness and a self-hostable application package.
This chapter covers the December8 implementation, not accepted model quality.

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
    B --> D[Explicit Brew POST: local origin and request header]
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
can read cached status; it cannot start model generation. A failed gate does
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
on first use; only **Brew this story** sends POST, with
`X-Market-Tea-Editorial: 1`. The API accepts configured fixed loopback reader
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

## 8.4 Connect a prepared native model runtime

Nothing automatically installs/downloads weights or activates a paid provider.
The current review API reports `not-configured`, `configured:false`.
No live narrative, model latency, memory/cost envelope or human tone approval
has been demonstrated. A small quantized model is an experiment, not a
cheap-server promise.

A read-only resource snapshot during this work found2.9GiB free of23.7GiB RAM
and87% CPU load. Loading a4B experiment with its context/workspace under that
shared load was not safely qualified, so no model was downloaded or started.
The attempted Qwen GGUF metadata/card URL returned401; that does not prove a
valid model is unavailable everywhere or that credentials should be supplied.
The official llama.cpp server README documents CPU/quantized inference,
OpenAI-compatible chat and schema-constrained JSON; no runtime binary or model
license/hash was resolved for installation in this milestone.

Prepare a licensed model/runtime separately. A native llama.cpp server is one
possible OpenAI-compatible process. Bind it to loopback; configure its loaded
model alias and record the actual weight revision/hash. The backend requires:

```powershell
# Configuration example only; replace model identity/revision with actual values.
$env:Editorial__Endpoint='http://127.0.0.1:8081/v1/chat/completions'
$env:Editorial__Model='<the runtime model alias>'
$env:Editorial__ModelRevision='<actual weight revision or SHA-256>'
```

The runtime must support non-streaming JSON-object chat completions and the
requested token envelope. `Editorial__ApiKey`, if needed by an authorized
provider, stays backend-only. Never put it in `NEXT_PUBLIC_*`, a URL, source
control, a screenshot or command-line argument. A remote endpoint sends the
bounded source text outside the local machine and needs an explicit provider/
rights decision. Do not silently activate it.

After deliberate API startup with that configuration, GET should become
`not-generated`; this proves configuration only. POST an actual archived story
from the reader. Require `ready`, validated receipts, preserved qualifications,
plausible conditional impacts and useful prose. Measure actual end-to-end
latency and process memory under concurrent reading, not only model-card size.
Invalid JSON or a timeout is a failed qualification, not permission to relax
the evidence contract or publish a deterministic substitute.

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
| AI-02 | Infrastructure/OpenAiEditorialWriter.cs and JsonEditorialCache.cs | Configured HTTP boundary, bounded protocol/storage; no installed model |
| AI-03 | Domain/ListedStocks.cs, official EQUITY_L.csv reference | Ten reviewed identities; incomplete mention coverage, not price impact evidence |
| AI-04 | Api/Program.cs, ApiTests.cs and EditorialTests.cs | GET/POST/origin and failure contracts; isolated test reporting never ships |
| AI-05 | components/editorial-session.tsx, lib/ai-editorial.ts and reader.spec.ts | Shared reader state, explicit generation, leading/empty badges |
| AI-06 | tools/build-native.ps1, next.config.ts and actual isolated release run | Same-origin standalone .NET package and two build workers; no Node production server, model or public rights claim |
| AI-07 | https://github.com/ggml-org/llama.cpp/blob/master/tools/server/README.md, reviewed December8 | Runtime protocol/CPU capability; not an installed binary, resource benchmark or model license |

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
