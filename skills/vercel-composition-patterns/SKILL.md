---
name: vercel-composition-patterns
description: Scalable React component composition patterns from Vercel Engineering. Use when refactoring components with boolean prop proliferation, building flexible component libraries, designing reusable component APIs, working with compound components or context providers, or adopting React 19 composition APIs.
---
# React Composition Patterns

Build flexible, maintainable React component APIs that scale without boolean prop sprawl.

## When to Apply

- Refactoring components overloaded with boolean flags (`isCompact`, `hasFooter`, `showHeader`)
- Building reusable UI component libraries or design systems
- Designing compound components, context providers, or shared state boundaries
- Reviewing React 18/19 component architecture

## Priority Rules

### 1. Component Architecture (HIGH)

- **Avoid boolean props:** Replace mode/feature booleans with composable sub-components and slots.
- **Compound components:** Structure complex widgets (modals, dropdowns, tabs, accordions, forms) as coordinated sub-components sharing state via Context.

### 2. State Management (MEDIUM)

- **Decouple state implementation:** Keep state management internals inside the Provider so consumers stay agnostic to local vs. external state.
- **Generic context interface:** Expose a clean `{ state, actions, meta }` contract for predictable dependency injection.
- **Lift state into providers:** Move shared state into a parent Provider component when sibling sub-components need access.

### 3. Implementation Patterns (MEDIUM)

- **Explicit variants:** Create explicit named variant components (e.g., `PrimaryButton`, `DangerDialog`) instead of boolean mode combinations.
- **Children over render props:** Prefer `children` composition over `renderHeader` / `renderItem` prop proliferation unless passing dynamic item state is strictly required.

### 4. React 19 APIs (MEDIUM - React 19+ Only)

- Pass `ref` directly as a normal prop instead of wrapping with `forwardRef`.
- Prefer `use(Context)` over `useContext(Context)` where conditional reading or React 19 conventions apply.
