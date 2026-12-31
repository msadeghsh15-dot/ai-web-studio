---
name: vercel-react-best-practices
description: React and Next.js performance optimization guidelines from Vercel Engineering (70 rules across waterfalls, bundle size, server-side, client fetching, re-renders, rendering, and JS performance).
---
# Vercel React Best Practices

Prioritized performance rules for React and Next.js applications.

## Priority Categories

1. **Eliminating Waterfalls (CRITICAL):** Check cheap sync conditions before `await`; defer `await` into branches; use `Promise.all()` for independent async work; start promises early in API routes; stream with `<Suspense>`.
2. **Bundle Size Optimization (CRITICAL):** Avoid barrel imports (import directly); use `next/dynamic` for heavy components; defer analytics/third-party scripts after hydration; conditionally load feature modules; preload on hover/focus.
3. **Server-Side Performance (HIGH):** Authenticate Server Actions like API routes; deduplicate per-request fetches with `React.cache()`; minimize props serialized to Client Components; avoid shared mutable module state in RSC/SSR; use `after()` for non-blocking background work.
4. **Client Data Fetching (MEDIUM-HIGH):** Deduplicate requests with SWR/Query; deduplicate global listeners; use passive scroll listeners; version and minimize `localStorage`.
5. **Re-render Optimization (MEDIUM):** Derive state during render (not `useEffect`); subscribe to derived booleans; use functional `setState`; lazy-init expensive `useState`; never define components inside components; use `startTransition` / `useDeferredValue` for non-urgent UI; store transient values in refs.
6. **Rendering & JS Performance (MEDIUM-LOW):** Animate wrapper `div` instead of SVG; use `content-visibility` on long lists; hoist static JSX and `RegExp`; use ternary instead of `&&` for numeric conditionals; prefer `Set`/`Map` for O(1) lookups and `toSorted()` for immutability.
