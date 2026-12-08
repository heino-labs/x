---
name: systematic-debugging
version: 1.0.0
description: Use when you meet a bug, a test failure, a build failure, or unexpected behavior, before you propose a fix. Finds the root cause first and fixes the fault where it starts, not where it appears.
license: MIT
metadata:
  labels: [common]
---

# Systematic Debugging

Find the root cause before you fix.
The root cause is the first place where the system did something wrong, or did not handle a state that it must handle.
A fix of only the symptom is a failure.

## Rule

Do not propose a fix before you complete Phase 1.

## Phase 1: Investigate the root cause

1. **Read the error.** Read all of the message and the stack trace. Write down the file, the line, and the error code.
2. **Reproduce.** Find the exact steps. If you cannot reproduce the problem, collect more data. Do not guess.
3. **Check recent changes.** Read `git diff` and recent commits. Check new dependencies, configuration, and environment.
4. **Find where it breaks.** In a system with many components, log the data that goes in and out at each boundary. Run once. Find the component where the data becomes wrong.
5. **Trace backward.** Find where the bad value comes from. Find the caller that gave it. Continue until you find the source.

## Phase 2: Compare with working code

1. Find similar code in the same codebase that works.
2. If you follow a reference implementation, read all of it.
3. List each difference between the working code and the broken code. Do not ignore small differences.

## Phase 3: Test one hypothesis

1. Write one hypothesis: "X is the root cause because Y."
2. Make the smallest change that tests the hypothesis. Change one thing at a time.
3. If the hypothesis is wrong, make a new one. Do not add more fixes on top.
4. If you do not understand something, say so. Research more, or ask.

## Phase 4: Fix

1. Write a failing test that reproduces the problem (see the `test-driven-development` skill).
2. Make one fix at the root cause. Do not add other improvements.
3. Run the test and the full suite (see the `verification-before-completion` skill).
4. Find all other places with the same fault. Fix the pattern, not only this instance.

## Guards are not fixes

Ask: is the state that caused the symptom legitimate?

- If it is legitimate, handle it at the place where the code broke.
- If it must never exist, a check at that place hides the bug. Find the code that produced the state, and fix it there.

These changes usually hide a bug: guards, retries, caught and ignored errors, clamped values, discarded state.

## After three failed fixes

Stop. Each failed fix that shows a new problem in a different place means that the design is wrong.
Tell the user. Discuss the architecture before you try a fourth fix.

## When there is no root cause in the code

If the cause is in the environment, timing, or an external system:

1. Write down what you investigated.
2. Add handling (retry, timeout, clear error message).
3. Add logs or metrics for the next investigation.

Most "no root cause" results come from an incomplete investigation. Check Phase 1 again first.

## Timing problems in tests

Do not fix a timing problem with a longer fixed delay.
Wait for the condition that the test needs (an event, a state, a file). Use a timeout as an upper limit.

## Make the next investigation faster

If you found the important fact only after a long search, propose a cheap signal that shows it at once.
Examples: a log line, an assertion, a metric, a better error message.

## Stop signals

Return to Phase 1 if you think:

- "A quick fix now, I will investigate later."
- "I will change X and see if it works."
- "I will make several changes and then run the tests."
- "It is probably X."
- "One more fix" after two fixes failed.
