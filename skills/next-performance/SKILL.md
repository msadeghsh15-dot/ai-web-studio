---
name: next-performance
description: Diagnose slow or intermittent Next.js apps, heavy client JavaScript bundles, and server vs. browser performance bottlenecks before editing.
---
# Next.js Performance Diagnostics

Default: diagnose with evidence first; edit only after isolating the dominant bottleneck.

## Routing the Bottleneck

- **Server Request:** Reproduce slow or intermittent App Router requests in dev and inspect with `next experimental-request-insights list` / `get` (confirm before enabling `experimental.requestInsights: true`).
- **Browser / Client JS:** Audit slow startup, navigation, or heavy client bundles with bundle analysis (`next-bundle-optimizer` or `@next/bundle-analyzer`), inspecting dynamic imports, barrel imports, and third-party scripts.
- **Unknown:** Compare server TTFB/response timing against browser network waterfall and main-thread long tasks; follow the dominant side and report measured evidence and next action.
