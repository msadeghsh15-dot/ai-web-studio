---
name: code-review-and-quality
description: Multi-dimensional code review across correctness, readability, architecture, security, and performance with severity labels and anti-sycophancy rules. Use when reviewing code, diffs, pull requests, or AI-generated website code before shipping or merging.
---
# Code Review and Quality

Perform rigorous, evidence-backed code review across five axes before merging or shipping.

## Review Process

1. **Understand Context:** Identify what the change implements, the expected behavior, and its scope.
2. **Review Tests First:** Check that tests cover behavior (not brittle internals), handle edge cases, and would actually fail if a core condition were inverted.
3. **Inspect Across 5 Axes:**
   - **Correctness:** Does the code satisfy requirements and edge cases?
   - **Readability:** Is intent clear without deciphering clever tricks?
   - **Architecture:** Does it fit module boundaries without unnecessary coupling or duplication?
   - **Security:** Any injection, XSS, auth bypass, secret leak, or unsafe input handling?
   - **Performance:** Any N+1 queries, layout thrashing, heavy renders, or memory leaks?
4. **Verify Findings Before Reporting:** Trace callers, guards, and tests to confirm a defect is real. Separate pre-existing issues from regressions introduced by the change. Zero findings is a valid outcome; never invent nitpicks.

## Severity Labels

Lead with the highest-leverage issues (correctness and security first):

- **Critical:** Blocks merge/ship (security flaw, data loss, broken core functionality).
- **(Required - no prefix):** Must fix before merge.
- **Optional / Consider:** Helpful improvement, not blocking.
- **Nit:** Minor style/formatting preference, safe to ignore.
- **FYI:** Informational context only.

## Review Discipline

- Never rubber-stamp ("LGTM") without checking.
- Do not soften real production bugs; quantify impact when possible (e.g., latency, render cost).
- Push back directly on flawed approaches with concrete alternatives.
- Critique the code, never the person.
