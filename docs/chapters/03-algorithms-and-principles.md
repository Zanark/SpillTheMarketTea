# 3. Algorithms and design principles

## Validate before interpreting

```mermaid
flowchart TD
  A[Bounded untrusted JSON] --> B{Envelope valid?}
  B -->|No| X[Explicit source failure]
  B -->|Yes| C[Validate each original record]
  C --> D{HTTPS source, English, exact valid UTC time?}
  D -->|No| E[Increment excluded count]
  D -->|Yes| F[Canonicalize URL fragment only]
  F --> G{Already in URL hash set?}
  G -->|Yes| H[Discard exact duplicate]
  G -->|No| I[Retain original headline and metadata]
  I --> J[Associate related concept by transparent word rules]
  J --> K[Sort by first-indexed time]
```

The domain/browser boundary permits credential-free public-looking HTTPS links,
rejects local hosts and IP literals, bounds URL/title length, requires English,
parses the exact upstream UTC date format and rejects invalid calendar dates or
times more than one minute ahead. A public-looking URL is not DNS qualification
or a promise its destination is safe/available. The app does not fetch arbitrary
publisher URLs or render upstream HTML; React escapes headline text.

## Hash-set deduplication

Remove the fragment, use the URL as the stable identifier, and retain the first
exact match. Hash-set membership is average O(1); scanning n records is O(n)
average time and O(n) retained URLs. Sorting is O(n log n). The source boundary
caps the input, so memory and CPU remain small. This intentionally does not
deduplicate by title or merge articles that might be different reports.

## Stable, explainable concept association

Each of five concept entries has an explicit bounded word pattern, three
editorial variants, a research question and primary-reference link. For each
headline, count distinct matched terms. Highest count wins; authored order
breaks ties deterministically. No match uses neutral reading-economic-news
context, with a visible no-match disclosure.

With k fixed concepts and h headline length, association is approximately
O(kh), with k=5 and h<=600. Sorting five scores is a tiny fixed overhead.
The output includes matched terms and `headline-context-v1`. This is a label
association, **not article understanding**. For example, a question or denial
containing "rates" does not establish a policy decision. The concept text never
claims that it does.

Search is a case-insensitive substring filter over the current response's
headline, source domain and matched terms. Topic filtering applies the selected
or route-fixed topic. It is not full-text web search or persisted history.

## Time, backpressure and ownership

Source time and receipt time are different fields. Five-minute staleness has a
tested exact boundary. Only successful visible sessions refresh automatically;
failure ends that loop. A pending AbortController identifies the current
request, so a superseded StrictMode/unmount callback cannot update the new
request's state. Cleanup aborts only that component's operation.

Server deadline cancellation wraps the entire external operation. With
`ResponseHeadersRead`, HttpClient's own timeout alone stops covering work after
the headers are delivered. The linked token is therefore passed through the
stream and JSON decoder. Tests model a body that never completes until cancelled
and distinguish upstream deadline from caller cancellation.

## Architectural principles actually applied

- **Dependency inversion:** Application defines INewsSource; the GDELT adapter
  implements it. Provider replacement need not rewrite the reader use case.
- **Fail explicitly:** failed source, invalid schema, storage failure and market
  entitlement gaps have visible states. Empty is not a universal catch-all.
- **Least authority:** fixed source URL, no browser secrets/accounts, local API
  CORS, read-only build job and separate Pages-only deployment permissions.
- **Progressive disclosure:** original headline and provenance first, switchable
  concept depth second, detailed unknowns always available.
- **Reproducibility:** pinned dependency lockfiles/action commits, isolated test
  inputs, production-export browser tests and exact deployment-source evidence.

These are mechanisms present in this slice, not a claim of full enterprise
ingestion, WCAG conformance, data licensing or human acceptance.
