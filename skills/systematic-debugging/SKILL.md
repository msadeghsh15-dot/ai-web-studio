---
name: systematic-debugging
description: Root-cause-first debugging methodology that mandates evidence gathering, error analysis, and backward call-stack tracing before proposing any fix. Use whenever encountering a bug, test failure, crash, broken layout, or unexpected behavior in web or software projects.
---
# Systematic Debugging

Never patch symptoms blindly. Isolate and prove the root cause before changing code.

## Phase 1: Evidence Gathering (Mandatory Before Any Fix)

1. **Reproduce Reliably:** Capture exact steps, inputs, environment, and expected vs. actual output.
2. **Read Full Error Output:** Inspect the complete stack trace, console errors, network status, and logs without skipping lines.
3. **Check Recent Changes:** Review recent diffs, dependency updates, config changes, or environment drift.

## Phase 2: Root-Cause Tracing

1. **Trace Backward Along Data Flow:** Start at the failing line and trace inputs backward through callers, state mutations, and async boundaries to find where bad state first enters.
2. **Instrument Multi-Component Boundaries:** When crossing frontend/API/database or async boundaries, log or assert payloads at each boundary to pinpoint which layer breaks the contract.
3. **Form One Testable Hypothesis:** State the exact cause and predict what a diagnostic check will show. Test one variable at a time.

## Phase 3: Minimal Fix and Verification

1. **Write a Failing Reproduction Check:** Capture the bug in a test or repeatable check first.
2. **Fix the Root Cause:** Apply the smallest surgical fix at the source rather than adding defensive band-aids downstream.
3. **Verify End-to-End:** Re-run the reproduction check plus adjacent tests to confirm zero regressions. If 2+ fix attempts fail, stop and question your underlying architectural assumptions instead of guessing again.
