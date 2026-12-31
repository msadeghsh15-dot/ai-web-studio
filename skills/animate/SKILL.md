---
name: animate
description: Build an animation from scratch, making the decisions in the order that determines whether it feels right — should it animate at all, what purpose, which tool, which properties, which curve and duration, how it interrupts, how it exits. Writes the implementation. Use when asked to animate something, add motion, make a component feel alive, or build a transition.
---
# Building Animations (Emil Kowalski Philosophy)

Build motion that survives strict review. Never animate what shouldn't animate.

## Build Sequence

1. **Frequency Gate:** 100+/day actions (keyboard shortcuts, command palettes) -> **No animation ever**. Tens/day (hover, list nav) -> subtle/fast or none. Occasional (modals, drawers, toasts) -> standard. Rare/first-time -> delight budget.
2. **Named Purpose:** Feedback, Spatial consistency, State indication, Preventing jarring change, Explanation, or Delight (rare only). If you can't name it, don't animate it.
3. **Cheapest Tool:** CSS transition -> CSS `@starting-style` -> CSS animation -> WAAPI -> Motion (`motion.dev`) for springs/layout/exit/gestures.
4. **GPU Properties Only:** Animate `transform` and `opacity` (and `clip-path` when needed). Never animate `width`/`height`/`margin`/`padding`/`top`/`left`. Never `scale(0)` (start from `scale(0.9-0.97)` + `opacity: 0`). Anchor popovers with `transform-origin` at trigger.
5. **Easing & Duration:** Never `ease-in` on UI. Use strong custom curves:
   - `--ease-out: cubic-bezier(0.23, 1, 0.32, 1)`
   - `--ease-in-out: cubic-bezier(0.77, 0, 0.175, 1)`
   - `--ease-drawer: cubic-bezier(0.32, 0.72, 0, 1)`
   - Keep UI animations under `300ms` (buttons `100-160ms`, popovers `125-200ms`, dropdowns `150-250ms`, modals/drawers `200-500ms`). Use springs (`duration: 0.5, bounce: 0.2`) for interruptible gestures.
6. **Interruption & Exit:** Use transitions (not keyframes) for rapidly triggered elements so they retarget smoothly. Exit symmetrically the way it entered.
7. **Reduced Motion & Hover Gating (Mandatory):** Always gate `:hover` with `@media (hover: hover) and (pointer: fine)` and ship `@media (prefers-reduced-motion: reduce)` / `useReducedMotion()` opacity-only fallbacks. Never ship `transition: all`.
