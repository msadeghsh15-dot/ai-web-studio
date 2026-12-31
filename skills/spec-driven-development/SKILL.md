---
name: spec-driven-development
description: Create structured technical specifications (SPEC.md) before coding. Use when starting a new website, project, feature, or significant change with unclear or multi-module requirements, drafting a PRD, decomposing capabilities into modules, or scoping V1 vs V2 before implementation.
---
# Spec-Driven Development

Write a clear, verifiable specification before writing code. Code without a spec is guessing.

## When to Use

- Starting a new website, app, or non-trivial feature (>30 minutes of work)
- Requirements are ambiguous, incomplete, or span multiple files/modules
- About to make architectural decisions or scope V1 vs. V2

## Workflow

1. **Decompose Capabilities First:** If one request bundles independently testable capabilities (e.g., auth, billing, dashboard, notifications), map the module boundaries and build order before specifying details.
2. **Surface Ambiguities:** Do not silently guess missing requirements; list open questions clearly.
3. **Draft the Spec (6 Core Areas):**
   - **Objective & Scope:** What we are building, why, and explicit V1 non-goals (V2 backlog).
   - **User Flows & Requirements:** Concrete functional behaviors and edge cases.
   - **Architecture & Data Model:** Components, APIs, state boundaries, and naming conventions.
   - **Testing & Acceptance Criteria:** Specific, verifiable checks that prove "done".
   - **Three-Tier Boundaries:**
     - *Always do:* Validate inputs, follow naming conventions, run checks before shipping.
     - *Ask first:* Schema changes, adding new dependencies, changing CI/deployment configs.
     - *Never do:* Commit secrets, delete failing tests without approval, silently alter unrelated modules.
   - **Implementation Plan:** Ordered, dependency-aware tasks (each small enough for one focused pass, <= ~5 files, with an explicit verification step).
4. **Verify Before Coding:** Confirm the spec covers all 6 core areas (or delta scope for an existing feature) and align with the user before writing implementation code.

## Red Flags to Avoid

- Jumping into code because "it is obvious what to build."
- Expanding V1 scope silently mid-implementation.
- Bundling unrelated capabilities into one monolithic spec without module boundaries.
