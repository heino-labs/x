---
name: code-review-workflow
version: 1.0.0
description: Use when you finish a task or a feature and need a review before merge, or when you receive review feedback and must decide which items to implement. Covers how to request a review from a fresh reviewer and how to evaluate and answer feedback.
license: MIT
metadata:
  labels: [common]
---

# Code Review Workflow

## Part 1: Request a review

Request a review:

- After each task, when you use the subagent mode of the `executing-plans` skill.
- After a large feature.
- Before a merge to the main branch.

Procedure:

1. Get the commit range:
   - `BASE=$(git merge-base origin/main HEAD)`
   - `HEAD=$(git rev-parse HEAD)`
2. Start a fresh reviewer subagent with `references/reviewer-prompt.md`. Give a short description of the change, the requirements or the plan, and the range.
3. Do not give your session history to the reviewer. Give only the information in the prompt.
4. If no subagent tool is available, do the review yourself as a separate pass with the same prompt. Tell the user that the author did the review.

Act on the result:

| Severity | Action |
|---|---|
| Critical | Fix now. |
| Important | Fix before you continue. |
| Minor | Write it down for later. |
| Wrong finding | Answer with technical evidence. |

## Part 2: Receive a review

Evaluate each item before you implement it. Technical correctness is more important than agreement.

Procedure:

1. Read all the feedback.
2. Say each item again in your own words. If an item is not clear, ask about it before you implement any item. Items can be related.
3. Check each item against the codebase:
   - Is it correct for this codebase?
   - Does it break existing behavior?
   - Is there a reason for the current code?
   - Does it work on all supported platforms and versions?
4. If an item asks for a feature, search the codebase for real use. If nothing uses it, propose to remove it.
5. Implement in this sequence: blocking issues (defects, security), simple fixes, complex fixes.
6. Test each fix separately. Then run the full suite.

When to disagree:

- The suggestion breaks existing behavior.
- The reviewer does not have the full context.
- The suggestion adds a feature that nothing uses.
- The suggestion is wrong for this technology or version.
- The suggestion conflicts with a decision of the user. Ask the user first.

How to answer:

| Do not write | Write |
|---|---|
| "You're absolutely right!" | "Fixed. `parseDate` now rejects invalid ISO dates." |
| "Great point!" | (Fix it, and state the change.) |
| "Let me implement that now." (before you check) | "Checking… the build target is 10.15. This API needs 13. Keep the old code, or drop support for versions before 13?" |
| A long apology after a wrong objection | "I checked again. You are correct: X does Y. I am fixing it." |

On GitHub, answer an inline comment in its thread, not as a new top-level comment.
