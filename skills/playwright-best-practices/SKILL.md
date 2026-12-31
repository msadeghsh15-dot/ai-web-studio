---
name: playwright-best-practices
description: Comprehensive Playwright testing best practices covering E2E, component, API, visual regression, mobile/responsive, authentication, accessibility, security, flakiness debugging, and CI/CD.
---
# Playwright Best Practices

Build fast, deterministic, non-flaky Playwright test suites across E2E, component, API, mobile, and visual regression flows.

## Core Rules

1. **Resilient Locators:** Prefer user-facing locators (`getByRole`, `getByLabel`, `getByText`, `getByTestId`) over brittle CSS/XPath selectors.
2. **Web-First Assertions (Zero Hard Waits):** Always use auto-retrying assertions (`await expect(locator).toBeVisible()`); never use arbitrary `page.waitForTimeout()`.
3. **Test Isolation:** Isolate browser contexts, auth storage state, and test data per worker so parallel runs never leak state.
4. **Coverage Breadth:** Test responsive/mobile viewports (e.g., `390x844`), keyboard/axe-core accessibility, error/offline states, API contracts, and console-error zero tolerance.
5. **Validation Loop:** Run `npx playwright test --reporter=list`, inspect traces (`npx playwright show-trace`) on failure, and stress-check critical specs with `--repeat-each=5` to prove zero flakiness.
