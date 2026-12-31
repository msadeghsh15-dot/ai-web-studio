---
name: vibe-coding-stitch-motion
description: Convert Stitch designs, web prototypes, or imported UI code into polished, production-ready animated websites using a 15-point audit, strict 10-step remediation pipeline, token system, standardized Framer Motion or CSS micro-interactions (blur-slide-up entrances, word-by-word hero headlines, spring hovers, counters, scroll parallax, reduced-motion support), and responsive/accessibility verification. Use when the user asks to turn a Stitch design or prototype into a production website, build a vibe-coded animated website, add premium MotionSites-style hero animations, or run a full UI/motion/code polish pass on a frontend project.
---
# Vibe Coding Stitch to Production & Motion Polish

Convert Google Stitch exports, prototypes, or imported frontend designs into production-ready, smoothly animated websites without rewriting from scratch.

## When to Use

- Converting a Google Stitch (`stitch.withgoogle.com`) design or MCP import into a production website
- Polishing an AI-generated or prototype website with a structured 15-point audit and 10-step fix pipeline
- Adding cohesive, MotionSites-caliber hero and micro-interaction animations (blur-slide-up entrances, word-by-word hero titles, spring card/button hovers, scroll parallax, and reduced-motion fallbacks)

## Phase 1: Import and Baseline (When Using Stitch / External Design)

1. Verify connection and list available projects/designs (name, ID, last modified, description) before importing.
2. Save the raw imported design untouched into `/imported` as the source of truth. Never recreate or infer the design from memory.
3. Diff against `/imported` at every step. If a fix removes more than 20 lines of original imported code, flag and explain why before proceeding.

## Phase 2: 15-Point Pre-Code Audit

Before editing code, audit the project and rate every applicable item as `OK`, `minor`, or `critical`, then summarize total critical and minor counts:

1. **Fonts** - inconsistent families, hardcoded weights, missing web font links, mismatched heading fonts.
2. **Heading sizes** - inconsistent `h1`/`h2`/`h3` scales or mixed `px`/`rem`/inline units.
3. **Colors** - scattered raw hex/rgb values instead of design tokens.
4. **Animations** - mixed CSS transitions and JS motion props on the same element, missing section entrances, inconsistent stagger, missing exit animations.
5. **Interactive states** - missing hover, focus, or active states on buttons, links, and cards.
6. **Spacing** - inconsistent padding, margin, or gap between equivalent sections.
7. **Z-index** - undocumented or conflicting stacking layers.
8. **Responsive** - missing mobile/md/lg breakpoints or desktop-only sections.
9. **Component structure** - missing list `key` props, missing defaults, unnecessary prop drilling, oversized inline JSX blocks.
10. **State management** - shared state trapped locally or async race conditions.
11. **Performance** - unoptimized assets, missing lazy loading, render-blocking resources, unnecessary re-renders.
12. **Accessibility** - missing `aria-label`, button `type`, image `alt`, modal focus trapping, or WCAG AA contrast failures.
13. **Dead code** - unused imports, commented blocks, duplicate definitions, unreachable branches.
14. **Environment** - hardcoded API URLs, keys, or secrets outside `.env`.
15. **Console errors** - load-time warnings, prop mismatches, or undefined references.

## Phase 3: 10-Step Remediation Pipeline

Apply fixes in this exact order, committing after each step when working in Git:

### 1. Token System

Extract all colors, font families, font sizes, weights, spacing, border-radius, shadows, and z-index values into a single token file (CSS custom properties, `tokens.ts`, or design-system theme). Replace every raw value with token references.

### 2. Typography

Enforce one consistent type scale (heading, body, monospace). Normalize heading levels across equivalent sections, fix weight inconsistencies, and ensure web fonts load cleanly without FOUT.

### 3. Color Consistency

Replace all remaining raw color values with tokens, configure dark/light variables if used, and verify WCAG AA contrast for every text-on-background pair.

### 4. Spacing and Layout

Normalize padding, margin, and gap values to the token scale and verify grid/flex consistency across breakpoints.

### 5. Component Cleanup

Extract inline JSX blocks longer than 40 lines into named components, remove dead code, add missing `key` props and defaults, and replace magic numbers with named constants.

### 6. Animations and Micro-Interactions

List all animatable elements (entrances, exits, hovers, scrolls, conditionals, loaders) first. Standardize on **one** system across the project (Framer Motion or CSS) and never mix CSS transitions with Framer Motion on the same element.

Apply contextually with exact motion specs:

- **Section/Block Entrances:** Mount-triggered for full-screen panels or `IntersectionObserver` at `10%` threshold for scroll pages. Blur-slide-up: `initial: { opacity: 0, filter: 'blur(12px)', y: 28 }` to `animate: { opacity: 1, filter: 'blur(0px)', y: 0 }`, duration `0.7s`, ease `[0.25, 0.46, 0.45, 0.94]`. Avoid plain opacity-only fades.
- **Word-by-Word Hero Headline:** Split by spaces into `motion.span` (`display: inline-block`, `marginRight: 0.28em`) inside a flex-wrap parent (`rowGap: 0.1em`). Animate `initial: { filter: 'blur(10px)', opacity: 0, y: 40 }` through `times[0.5]: { filter: 'blur(4px)', opacity: 0.5, y: -4 }` to `times[1]: { filter: 'blur(0px)', opacity: 1, y: 0 }`, duration `0.7s`, stagger `(i * 100) / 1000`s.
- **Staggered Grids/Lists:** Viewport-triggered stagger container, `0.09s` per child index, using the blur-slide-up entrance.
- **Card Hover:** `whileHover: { y: -7, scale: 1.018 }`, spring `stiffness: 300, damping: 22`. Nudge inner icon/image `y: -3` with `0.15s` delay for layered depth.
- **Button Hover:** `whileHover: { scale: 1.05 }`, `whileTap: { scale: 0.97 }`, spring `stiffness: 400, damping: 20`. Nudge arrow icons `x: 3` and external-link icons `x: 2, y: -2`.
- **Link Hover:** No scale. Directional links use `whileHover: { x: 3 }`. Nav links draw a left-to-right underline via `::after` `scaleX: 0 -> 1` (`transformOrigin: left`, `0.25s`).
- **Conditional Elements (Modals, Drawers, Tabs, Tooltips, Toasts):** Wrap in `AnimatePresence mode="wait"`. Enter: `{ opacity: 0, scale: 0.9, filter: 'blur(8px)', y: 10 }` to `{ opacity: 1, scale: 1, filter: 'blur(0px)', y: 0 }` (`0.3s`). Exit: `{ opacity: 0, scale: 0.95, filter: 'blur(4px)', y: -6 }` (`0.2s`).
- **Number Counters:** Animate stats from `0` to final value over `1.4s` (easeOut) on viewport entry via `requestAnimationFrame` or `useMotionValue` + `useTransform`.
- **Line Reveals:** Horizontal dividers animate `scaleX: 0 -> 1` (`transformOrigin: 'left'`), `0.9s`, ease `[0.76, 0, 0.24, 1]` on viewport entry.
- **Image/Media Entrance:** `initial: { scale: 0.92, opacity: 0, filter: 'blur(10px)' }` to `{ scale: 1, opacity: 1, filter: 'blur(0px)' }`, `0.65s`, ease `[0.34, 1.56, 0.64, 1]`.
- **Page/Panel Transitions:** `AnimatePresence mode="wait"`. Forward: enter `{ opacity: 0, filter: 'blur(16px)', scale: 0.97, y: 40 }`, exit `{ opacity: 0, filter: 'blur(16px)', scale: 1.03, y: -40 }` (reverse `y` for backward), `0.65s`, ease `[0.25, 0.46, 0.45, 0.94]`. Lock navigation input via `isTransitioning` ref for `700ms`.
- **Shared Layout Transitions:** Use `layoutId` for sliding tab indicators, toggle pills, and active nav markers.
- **Scroll-Linked Effects:** Use `useScroll` + `useTransform` (never `position: fixed` hacks): backgrounds at `0.4x`, foreground text at `0.85x`, hero scale `1 -> 1.08` on scroll out.
- **Reduced Motion (Mandatory):** Respect `useReducedMotion()` (or `prefers-reduced-motion`). Replace blur-slide-up with opacity-only fades of the same duration and remove scale transforms.

### 7. Responsive Pass

Verify every section at `375px`, `768px`, and `1280px`. Fix overflow, wrapping, and image sizing. Enforce minimum `44x44px` mobile tap targets.

### 8. Accessibility Pass

Add missing `aria-label`, button `type`, and image `alt` attributes. Verify logical keyboard tab order and trap/restore focus on modals and drawers.

### 9. Environment Cleanup

Move hardcoded URLs, keys, or secrets to `.env.example` with placeholders and load via framework env variables.

### 10. Final Console Audit & Verification

Run dev mode, resolve all console errors/warnings, re-evaluate all 15 audit items to `OK`, and start/verify the dev server (port `3000`, falling back to `3001`/`3002`).

## Reference Tools

- **Google Stitch (`https://stitch.withgoogle.com/`):** Rapid UI prototyping and design generation.
- **MotionSites (`https://motionsites.ai/`):** Reference library for award-level animated hero sections, 3D templates, and motion prompts.
