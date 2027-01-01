---
name: hairline-isometric-motion
description: Build pointer-reactive isometric line-art illustrations and interactive micro-animations using Hairline (@lucasmarkes/hairline, 33 built-in figures, 6 CSS theme tokens, reduced-motion support) and the hairline-create / hairline-adopt workflow for custom zero-dependency HTML/SVG figures (such as interactive lamps, funnels, or custom icons). Use when the user mentions Hairline, hairline-create, hairline-adopt, isometric line motion, or interactive pointer-reactive line illustrations.
---
# Hairline Interactive Isometric Line Motion

Use Hairline (`https://github.com/lucasmarkes/hairline`) to add crisp, zero-dependency, pointer-reactive isometric line figures to React, Next.js, or plain HTML/DOM projects, or design custom figures with the `hairline-create` and `hairline-adopt` patterns.

## 1. Built-In Hairline Figures (33 Figures)

- **Install:** `npm i @lucasmarkes/hairline` (zero runtime dependencies, ESM only; React 18+ optional peer for `@lucasmarkes/hairline/react`) or via shadcn (`npx shadcn@latest add https://hairline.lucasmarkes.com/r/hairline.json`).
- **React usage (Server-Component safe):** `import { Terrain } from "@lucasmarkes/hairline/react";`
- **Core Options:** `intensity` (`0..1`, default `0.5`), `theme` (`"auto" | "light" | "dark"`), `label` / `aria-label`, `onRead`, and `play` (auto-tour loop that pauses on pointer/focus).
- **Theme Tokens (6 CSS Custom Properties):** `--hairline-plate` (CRITICAL: match exact background color for clean plate occlusion), `--hairline-hi`, `--hairline-edge`, `--hairline-mid`, `--hairline-lo`, `--hairline-stroke`.

## 2. Custom Figures (`hairline-create` & `hairline-adopt`)

1. Propose 2-3 mechanical concepts showing how the figure answers the pointer (e.g., an interactive lamp, book stack, or diagram).
2. Draw with pure isometric geometry + filled occlusion plates, disciplined stroke hierarchy, single shared `requestAnimationFrame` loop that stops at rest, and zero dependencies in a standalone `hairline-<name>.html` file.
3. Declare a `play` tour visiting key stops automatically when idle and yielding to pointer/keyboard focus.
4. Respect `prefers-reduced-motion: reduce` (stop autonomous looping while allowing gentle direct pointer response) and check `390px` mobile width for zero overflow.
