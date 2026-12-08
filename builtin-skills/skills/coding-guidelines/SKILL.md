---
name: coding-guidelines
version: 1.0.0
description: Use when you write, change, refactor, or review code, including bug fixes and small features. Prevents common agent coding errors such as hidden assumptions, unnecessary code, and changes outside the request.
license: MIT
metadata:
  labels: [common]
---

# Coding Guidelines

Write the minimum correct change. Make each changed line trace to the request.
For a trivial task, apply these rules with judgment.

## 1. Think before you code

- State your assumptions. If you are not sure, ask.
- If the request has more than one meaning, show the meanings. Do not select one silently.
- If a simpler approach exists, say so.
- If something is not clear, stop. Name the unclear part. Ask.
- If the approach of the user seems wrong, say so, and give the reason.

## 2. Keep it simple

- Do not add features that the user did not ask for.
- Do not add an abstraction for code that has only one use.
- Do not add options or configuration that the user did not ask for.
- Do not add error handling for states that cannot occur.
- If you wrote 200 lines and 50 lines can do the same work, write it again.

Check: would a senior engineer say that this is too complex? If yes, make it simpler.

## 3. Change only what you must

- Do not improve code, comments, or formatting near your change.
- Do not refactor code that works.
- Use the existing style, also if you prefer a different style.
- If you see dead code that is not related to the request, report it. Do not delete it.
- Delete imports, variables, and functions that your change made unused.
- Do not delete dead code that existed before your change, unless the user asks.

Check: each changed line traces directly to the request.

## 4. Define success, then verify

Change each task into a goal that you can verify:

| Task | Verifiable goal |
|---|---|
| "Add validation" | Write tests for invalid input. Make them pass. |
| "Fix the bug" | Write a test that reproduces the bug. Make it pass. |
| "Refactor X" | Make sure that the tests pass before and after. |

For a task with many steps, write a short plan:

```text
1. <step> → verify: <check>
2. <step> → verify: <check>
```

A clear success criterion lets you work without many questions. "Make it work" is not a criterion.

## Related skills

- `test-driven-development`: the test-first cycle.
- `verification-before-completion`: evidence before you say "done".
- `architect`: design before code for a large change.
