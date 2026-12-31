---
name: color-expert
description: Use when working with color naming, color theory, color spaces, color definitions, or any task involving color knowledge - palettes, ramps, gradients, conversions, accessibility, perceptual matching, pigment mixing, print-vs-screen color, CSS color syntax, or historical color terminology.
---
# Color Expert

Perceptual color systems, semantic token graphs, CSS Color 4/5, and accessibility contrast engineering.

## Key Rules

- **Perceptual Scales:** Use **OKLCH** for design-system ramps and gradients (`linear-gradient(in oklch, ...)`, `color-mix(in oklab, ...)`) so lightness stays uniform across hues without muddy mid-tones.
- **Token Architecture:** Always separate **Reference Tokens** (palette) -> **Semantic Tokens** (`surface`, `on-surface`, `accent`, `success`, `warning`, `danger`) -> **Component Usage**. Derive hover/shade states via CSS relative color syntax (`oklch(from var(--brand) calc(l * 0.9) c h)`) or `color-mix()`.
- **Gamut Mapping:** Reduce chroma (not lightness or hue) when mapping out-of-gamut OKLCH colors to sRGB/P3.
- **Contrast & Accessibility:** Verify every text/background pair in both light and dark modes against WCAG AA (`4.5:1` body, `3:1` large/UI) or APCA (`60+` / `75+`). For charts with 3+ colors, use borders that maintain `3:1` contrast against fills.
- **Harmony:** Character (chroma + lightness balance) and lightness separation predict legibility and mood far better than naive geometric hue wheels. Apply 60-30-10 dominance.
