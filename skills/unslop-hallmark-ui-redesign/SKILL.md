---
name: unslop-hallmark-ui-redesign
description: Audit, redesign, and build non-generic web interfaces combining Unslop (9-pass AI-slop redline audit and redesign), Hallmark (material-based themes, tiered Floor/Reflex/Finish quality gates, hero-first cold review), Astryx (@astryxdesign/core production React components), and 21st.dev (community React/Tailwind component search and MCP workflow). Use when the user mentions Astryx, Hallmark, 21st.dev, Unslop, removing AI slop, redesigning a vibecoded UI, picking a page aesthetic/theme, or finding ready-made React/Next.js UI components.
---
# Unslop, Hallmark, Astryx & 21st.dev UI Toolkit

Combine four high-signal frontend craft tools to choose a distinctive visual direction, reuse proven UI components, and strip AI-generated visual slop in disciplined passes.

## When to Use

- Auditing or redesigning a vibecoded or generic AI-looking website, dashboard, or landing page (Unslop)
- Selecting a cohesive visual material, palette, typography, and page anatomy built around the visitor's primary job (Hallmark)
- Reaching for accessible, production-tested React components like buttons, menus, dialogs, forms, tables, and chat composers (Astryx)
- Searching community React/Tailwind/Next.js component patterns or connecting 21st.dev MCP (21st.dev)

## 1. Component Sourcing (Astryx & 21st.dev)

- **Astryx (`https://astryx.atmeta.com/components`):** Meta's React design system (`npm install @astryxdesign/core`, import per component from `@astryxdesign/core/ComponentName`). Prefer it for battle-tested interactive primitives: Button, Dropdown Menu, Segmented Control, Dialog, Drawer, Command Palette, Form Controls, Rich Text Editor, Table, and Chat Composer.
- **21st.dev (`https://21st.dev/community/components`, MCP at `https://21st.dev/mcp`):** Browse community React/Tailwind/Next.js components free for visual inspiration and layout patterns (heroes, dashboards, sidebars, bento grids, pricing, auth). Note that browsing is free while code-fetch quotas apply on API/MCP pulls.

## 2. Visual Direction & Tiered Gates (Hallmark)

Source: `https://github.com/Nutlope/hallmark`

- **Build from the job:** Anchor the layout around what the visitor came to do (study, book, buy, subscribe, inspect) rather than generic SaaS templates.
- **Hero-first review:** Build and inspect the hero alone before constructing the rest of the page.
- **Three quality tiers:**
  - **The Floor (Never Ship Broken):** Accessible contrast, visible keyboard focus, `prefers-reduced-motion`, zero invented facts, and clean mobile layout.
  - **Reflex Gates (Avoid AI Defaults):** Reject eyebrows above every heading, tracked ALL-CAPS labels, single colored words in headlines, unrequested email sign-ups, and dead forms that say "thanks" without submitting.
  - **Finish Checks:** Craft polish on alignment, rhythm, and microcopy.
- **Redesign safety:** When redesigning an existing screen, preserve every real link, form field, handler, and content item unless explicitly cut.

## 3. Nine-Pass Redline Audit & Polish (Unslop)

Source: `https://github.com/heydamir/unslop` (Damir Sokolovsky)

1. **Audit first:** List every sign of visual slop and its exact location (purple gradients, decorative glows, emoji labels, shouty copy, uneven spacing, redundant card boxes).
2. **Set direction:** Define character, world, 1-2 intentional accent moments, and one signature detail derived from the product itself.
3. **Execute 9 focused passes in exact order:** Spacing -> Color -> Icons -> Copy -> Type -> Layout -> Details -> Visuals (real product, not glossy blobs) -> Motion.
4. **Restraint check:** If a screen is already strong, report that honestly and suggest targeted refinements instead of forcing a full redesign.
