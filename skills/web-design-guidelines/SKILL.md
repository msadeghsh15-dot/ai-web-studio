---
name: web-design-guidelines
description: Review UI code for Web Interface Guidelines compliance. Use when asked to "review my UI", "check accessibility", "audit design", "review UX", or "check my site against best practices".
---
# Web Interface Guidelines Review

Review UI files systematically for Web Interface Guidelines compliance and output terse, actionable `file:line` findings.

## Audit Areas

1. **Accessibility & Semantics:** Proper landmark regions, heading hierarchy, form `<label>` associations, keyboard focus visibility, `aria-label` on icon buttons, WCAG AA contrast, and `alt` text.
2. **Interaction & Feedback:** Disabled/loading states, optimistic or clear pending feedback, non-blocking error recovery, `44x44px` mobile touch targets, hover gated to fine pointers.
3. **Forms & Inputs:** Appropriate `type`/`inputMode`/`autoComplete`, inline validation on blur/submit, preserved user input on error, no placeholder-only labels.
4. **Layout & Responsive:** Zero horizontal overflow at `375px`+, safe-area insets on mobile, reserved media aspect ratios (`CLS < 0.1`), clean RTL mirroring when `dir="rtl"`.
5. **Typography & Motion:** Readable base font (`>=16px`), crisp hierarchy, GPU-only transforms/opacity, `prefers-reduced-motion` support.
