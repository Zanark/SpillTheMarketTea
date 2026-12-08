# 1. Product and design research

Research date: 2026-12-08. Status: initial design decisions, not usability proof.

```mermaid
flowchart TD
  A[Actual permitted source observations] --> B[Validation and provenance]
  B --> C[Publication and freshness policy]
  C --> D[What happened]
  D --> E[Why it matters]
  E --> F[Learn the concept]
```

## Product thesis and scope

The Market Tea makes Indian business, economics and markets understandable:
"Finance is complicated. The tea isn't." Cheeky editorial presentation must
never weaken evidence. The six destinations are The Brief, Markets, Companies,
Economy, Learn and Saved. Story reading offers Spill the Tea, Explain Like I'm
Five and Investor Mode. The last is educational context, not a recommendation.

The handbook proposes synthetic demos. **The user's later explicit correction
supersedes that:** application observations must always be real, with real-time
requested; an unavailable feed must not be hidden with fictional observations.
Automated tests may use isolated fabricated boundary inputs, never UI fallbacks.
Actual historical/latest-published data is not automatically real-time.

## Research receipts and decisions

| Source actually consulted | Supported finding | Design consequence and limitation |
| --- | --- | --- |
| [Next static exports](https://nextjs.org/docs/app/guides/static-exports) | Build-time HTML/JS can run on static hosts; request-dependent routes/server actions are unsupported | Same frontend supports a Pages build, but .NET data access requires a separate host; secrets never enter browser bundles |
| [Next basePath](https://nextjs.org/docs/app/api-reference/config/next-config-js/basePath) | Prefix is compiled at build time; Next links apply it | Build explicitly for /SpillTheMarketTea and test deep links/assets there |
| [GitHub Pages limits](https://docs.github.com/en/pages/getting-started-with-github-pages/github-pages-limits) | Static educational hosting has usage and commercial-service limits | Pages is an educational prototype, not a brokerage/SaaS deployment |
| [WAI tabs pattern](https://www.w3.org/WAI/ARIA/apg/patterns/tabs/) | Tabs require relationships, selected state and arrow-key behavior | Instant local story modes use a roving tab stop, arrows/Home/End and labelled panels |
| [.NET support](https://learn.microsoft.com/en-us/dotnet/core/releases-and-support) | .NET 10 is LTS through November 2028 | Use installed .NET 10, not unnecessary microservices or a machine-wide SDK install |
| [PostgreSQL numeric](https://www.postgresql.org/docs/current/datatype-numeric.html) | NUMERIC supports exact decimal values | Financial persistence uses decimal/NUMERIC; API values remain decimal strings |
| [RBI home](https://www.rbi.org.in/) | Official rates and publications carry observation dates | A newly fetched official page is not proof of a real-time feed or redistribution permission |

NSE subscription research timed out; a proposed NN/g layered-content URL
returned 404. Neither is counted as reviewed evidence or legal clearance.
The GOV.UK writing-guidelines landing page was accessible but exposed only
navigation in this fetch; no detailed plain-language finding is attributed to it.

## StonksSniper comparison: what transfers and what does not

Read-only review of StonksSniper README and owned STATE/MEMORY shows a real-data
educational desktop product with completed daily Yahoo observations, original
learning notes, explicit warnings, reproducible exports and no fictional fallback.
Its README explicitly says "Completed daily history, not live prices."
It is **not evidence that exchange-grade real-time data or public redistribution
rights are available here**. Its old test/release results are not fresh Market
Tea results. Its provider implementation and data-provider register were also
read: daily history, replaceable adapters and source validation transfer as
engineering lessons, not public-live-data permission.

Transfer its distinction between real observations, educational examples,
technical verification, human acceptance and publication. Do not inherit its
Qt-specific stack, strategy arithmetic, private inputs or current running state.

## Visual system and original composition

Use handbook Midnight #101725, Acid Lime #D7F36A, Warm Ivory #F5F5F0,
Peach #F2A76B and Muted Blue #8BA9E8. The proposed composition is an editorial
reading desk: quiet navigation rail, large lead headline, compact source/freshness
labels, readable story cards and an explicit market-status panel. Avoid decorative
fake charts, manufactured counters, meaningless scores and engagement pressure.

Mobile stacks the same information with reachable navigation, not a shrunken
desktop dashboard. Semantic links/buttons, visible focus, sufficient contrast,
text/signed movement indicators and reduced motion are implementation gates.
System-font fallbacks avoid making external font requests a prerequisite.

## Open gates, not silently settled choices

- Authorized real-time news and market display/redistribution feeds.
- Backend hosting, source rights review and operational retention.
- PostgreSQL target-environment execution (Docker not discoverable initially).
- No user interviews, usability study, independent price reconciliation or
  human visual acceptance has occurred.
