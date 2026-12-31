---
name: ui-ux-pro-max
description: Comprehensive UI/UX design intelligence for web, mobile, and desktop interfaces. Use when designing, building, reviewing, or fixing websites, landing pages, dashboards, design systems, RTL layouts (including Persian/Arabic), accessibility, responsive layout, typography, color palettes, forms, navigation, and charts.
---
# UI/UX Pro Max - Design Intelligence

Structured design system intelligence and pre-delivery quality rubric across web, mobile, and desktop stacks.

## Workflow

1. **Analyze Requirements:** Identify product type (SaaS, e-commerce, portfolio, dashboard, tool), audience, tone/style keywords, and target stack (never assume a framework without checking).
2. **Define Design System:** Establish a coherent visual direction covering landing/page pattern, style priority, semantic color palette (light/dark), font pairing, spacing density, motion tier, and anti-patterns to avoid.
3. **RTL Support (Persian/Arabic/Hebrew):** When building `dir="rtl"` interfaces, verify directional mirroring across navigation, icons, carousels, motion paths, and charts; prefer logical CSS properties (`margin-inline`, `padding-inline`, `inset-inline-start`).

## 10-Category Priority Rubric

1. **Accessibility (CRITICAL):** 4.5:1 text contrast, meaningful `alt` text, full keyboard navigation, visible focus rings, `aria-label` on icon-only controls. Never rely on color alone for badges or status.
2. **Touch & Interaction (CRITICAL):** Minimum `44x44px` tap targets, `8px+` target spacing, clear loading/disabled feedback. Never rely on hover alone.
3. **Performance (HIGH):** WebP/AVIF images, lazy loading off-screen media, reserved dimensions (`CLS < 0.1`), avoid layout thrashing.
4. **Style Selection (HIGH):** Match product domain, stay consistent, use crisp SVG icons rather than emojis or mixed flat/skeuomorphic styles.
5. **Layout & Responsive (HIGH):** Mobile-first breakpoints, viewport meta, zero horizontal scroll, fluid text reflow at narrow widths and browser zoom.
6. **Typography & Color (MEDIUM):** Base `16px` body, `1.5` line-height, semantic CSS tokens, balanced heading wrapping. Avoid `<12px` body text, gray-on-gray, or raw hex scattered in components.
7. **Animation (MEDIUM):** Context-aware timing, animate `transform`/`opacity` only (never `width`/`height`), handle interrupted animations cleanly, respect `prefers-reduced-motion`.
8. **Forms & Feedback (MEDIUM):** Visible labels (never placeholder-only), inline errors near fields, progressive disclosure.
9. **Navigation Patterns (HIGH):** Predictable back navigation, bottom nav `<= 5` items, deep linking.
10. **Charts & Data (LOW):** Clear legends, interactive tooltips, accessible colorblind-safe palettes.

## Design Dials

- **Variance (1-10):** 1-3 minimal/centered, 4-7 balanced/modern, 8-10 bold/asymmetric (Bento/Brutalist).
- **Motion (1-10):** 1-3 subtle micro-interactions, 4-7 scroll/stagger, 8-10 choreographed sequences.
- **Density (1-10):** 1-3 spacious marketing (24-96px), 4-7 standard (16-64px), 8-10 dense ops/dashboards (8-32px app-shell).
