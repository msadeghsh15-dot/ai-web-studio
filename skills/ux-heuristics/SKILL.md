---
name: ux-heuristics
description: Evaluate and improve interface usability using heuristic analysis. Covers Steve Krug's laws, Nielsen's 10 heuristics, severity ratings, dark-pattern recognition, and WCAG accessibility checklists.
---
# UX Heuristics Framework

Practical usability evaluation grounded in Steve Krug's laws and Jakob Nielsen's 10 heuristics.

## Krug's Principles

1. **Don't Make Me Think:** Self-evident labels, plain action verbs, zero jargon.
2. **Painless Clicks:** Clear, confidence-building steps beat ambiguous fewer clicks.
3. **Cut Half the Words:** Remove welcome fluff and filler; keep disclosures clear.
4. **Trunk Test:** Any page must immediately answer: what site, what page, major sections, options here, hierarchy position, and where search is.

## Nielsen's 10 Heuristics

1. Visibility of system status (`Saving...` -> `Saved`)
2. Match between system and real world
3. User control and freedom (Undo, cancel, working back button)
4. Consistency and standards
5. Error prevention (constrained inputs, sensible defaults)
6. Recognition rather than recall
7. Flexibility and efficiency of use (shortcuts, progressive disclosure)
8. Aesthetic and minimalist design (one primary CTA per view)
9. Help users recognize, diagnose, and recover from errors (what, why, how to fix)
10. Contextual, task-focused help

## Severity Scale

- `0` Not a problem | `1` Cosmetic | `2` Minor | `3` Major | `4` Catastrophic (fix immediately).
- Score starts at `10/10` and deducts by failed diagnostic rows weighted by severity. Flag dark patterns (forced continuity, confirmshaming, hidden costs).
