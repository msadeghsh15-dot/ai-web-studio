---
name: karpathy-guidelines
description: Behavioral coding guidelines derived from Andrej Karpathy's LLM coding principles. Use when writing, reviewing, or refactoring website or application code to avoid overcomplication, make surgical changes, surface assumptions, and define verifiable success criteria.
---
# Karpathy Guidelines

Behavioral guidelines to reduce common AI coding mistakes. Bias toward caution, clarity, and minimalism over speed.

## 1. Think Before Coding

Do not assume. Do not hide confusion. Surface tradeoffs before implementing:

- State assumptions explicitly; ask if uncertain.
- If multiple interpretations exist, present them instead of picking silently.
- If a simpler approach exists, say so and push back when warranted.
- If something is unclear, stop, name what is confusing, and ask.

## 2. Simplicity First

Write the minimum code that solves the problem with nothing speculative:

- No features beyond what was asked.
- No abstractions for single-use code.
- No unrequested configurability or flexibility.
- No error handling for impossible scenarios.
- If 200 lines can be 50, rewrite it. Ask: "Would a senior engineer say this is overcomplicated?"

## 3. Surgical Changes

Touch only what you must and clean up only your own mess:

- Do not "improve" adjacent code, comments, or formatting that are not broken.
- Match existing project style even if you prefer another style.
- Mention unrelated dead code instead of deleting it unasked.
- Remove imports, variables, or functions that your own changes made unused.
- Every changed line must trace directly to the user's request.

## 4. Goal-Driven Execution

Transform vague tasks into verifiable goals and loop until verified:

- "Add validation" -> write tests for invalid inputs, then make them pass.
- "Fix the bug" -> reproduce it with a check or test, then make it pass.
- "Refactor X" -> verify behavior and tests pass before and after.
- For multi-step tasks, state a brief plan: `Step -> verify: [check]`.
