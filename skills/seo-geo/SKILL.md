---
name: seo-geo
description: Audit and improve content for AI Overviews and answer engines (Google AI Mode, ChatGPT, Perplexity, Gemini), including citability, entity clarity, crawler access, brand signals, and passage structure.
---
# AI Search / GEO Optimization

Frame GEO as SEO fundamentals applied to AI-search surfaces, aligned with Google's official AI Optimization Guide.

## Core Criteria

1. **Citability (25%):** Front-load clear, self-contained answer blocks with concrete facts, definitions ("X is..."), and primary-source citations in the first 30% of the page.
2. **Structural Readability (20%):** Clean H1->H2->H3 hierarchy, question-based headings, concise 2–4 sentence paragraphs, comparison tables, and clear FAQ Q&As.
3. **Authority & Brand Signals (20%):** Named authors with credentials, visible publish/update dates, primary-source links, and consistent off-site entity profiles (`sameAs`, GitHub, LinkedIn, YouTube, Wikipedia/Wikidata).
4. **Technical Accessibility (20%):** Server-side rendering (SSR) so non-JS AI crawlers can read core content. Distinguish **search citability crawlers** (`Googlebot`, `OAI-SearchBot`, `Claude-SearchBot`, `PerplexityBot`, `Applebot`) from **model training crawlers** (`Google-Extended`, `GPTBot`, `ClaudeBot`, `CCBot`, `Applebot-Extended`) — never conflate them.
5. **Multi-Modal Content (15%):** Text paired with relevant images, charts, videos, or interactive tools.

## Honesty Rules

- `llms.txt` is optional and ignored by Google Search for ranking/citations; report its presence without claiming it boosts Google visibility.
- Refuse hidden text, cloaking, or AI-directed prompt injection inside HTML/schema.
