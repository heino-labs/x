---
name: executing-plans
version: 1.0.0
description: Use when you execute a written implementation plan task by task, either yourself in this session or with one subagent for each task. Keeps a progress ledger, enforces test-driven steps, and ends with a full-branch review.
license: MIT
metadata:
  labels: [common]
---

# Executing Plans

Execute the plan exactly. Prove each step with a test. Keep a record that survives context loss.

## Choose the mode

| Mode | Use when | Cost |
|---|---|---|
| **Inline** | The user chose inline, or no subagent tool is available. | One context, plus one final reviewer. |
| **Subagent per task** | The user wants a review of each task, or the plan is long. | One implementer and one reviewer for each task. |

Both modes use the same ledger. You can change the mode during the work.

## Stop conditions

Do not stop between tasks to ask "Continue?". Stop and ask the user only for:

1. An operation that you cannot undo, or that destroys data.
2. A security-sensitive action.
3. An effect outside this workspace that needs permission (merge, push to a shared branch, publish).
4. A plan so broken that each possible path is a guess.

For all other problems, make a ruling and continue (see "Rulings").

## Setup

1. Make sure that you work in an isolated workspace (see the `git-worktrees` skill). Do not work on `main` without the permission of the user.
2. Read the plan and the spec. The spec has priority over the plan.
3. Find the ledger: `<plan-file-name>.progress.md`, next to the plan.
   - If it exists and its first line names this plan, continue from the first task that is not complete.
   - Trust the ledger and `git log` more than your memory.
4. If the ledger does not exist, create it. First line: `# Ledger — plan: <plan path>`.
5. Load the `test-driven-development` skill.
6. Pre-flight check: for each task that uses an interface from an earlier task, compare the two. Write each conflict and your ruling in the ledger.

## Task loop (inline mode)

For each task:

1. Record BASE: `git rev-parse HEAD`.
2. Read the full task text again. Your memory is only a summary.
3. Do the steps in sequence. For each step with `Expected:`, run the command and compare the output.
   - Output matches: go to the next step.
   - The code is wrong: use the `systematic-debugging` skill. Do not change the code only to make the output match.
   - The plan is wrong: make the smallest change that satisfies the spec. Write a ruling.
4. Commit as the plan says.
5. Run the test command for the task. If all tests pass, write in the ledger: `Task N: complete (commits <base>..<head>, tests: <command> → <result>)`.

## Task loop (subagent mode)

For each task:

1. Record BASE.
2. Send the task to one implementer subagent. Use `references/implementer-prompt.md`. Give only the task text, the interfaces, and the global constraints. Do not give the session history.
3. Read the report. If the status is not DONE, give the missing context or split the task.
4. Send the diff (`git diff <BASE>..HEAD`) to a fresh reviewer subagent. Use the prompt in the `code-review-workflow` skill. The reviewer checks spec compliance and code quality.
5. If the review finds a Critical or Important issue, send the issue to the same implementer. Then review again. After three rounds, make a ruling.
6. Write the completion line in the ledger.

Do not run two implementer subagents at the same time on the same branch.
Specify the model for each subagent. Use a cheaper model for a mechanical task. Use the most capable model for the final review.

## Completion contract

A task is complete only when all of these are true, with evidence in this session:

- Each test that the task names exists and ran.
- The last test run for the task passed.
- You compared each `Expected:` line with the real output.
- Each change from the plan has a ruling in the ledger.

## Rulings

Write each decision that you made for the user in the ledger:

`Ruling: <what you decided> — <reason> — <cost if wrong>`

A change from the plan without a ruling is a hidden decision. Do not do it.

## Final review

1. Get the merge base: `git merge-base main HEAD`.
2. Ask a fresh reviewer on the most capable model to review the full branch. Use the `code-review-workflow` skill. Give the plan, the spec, the review focus, and the rulings.
3. If no subagent tool is available, do the review yourself as a separate pass. Write `Final review: self-review` in the ledger. Tell the user.
4. Fix each Critical and Important issue. For each fix, write a failing test first. Then run the full test suite.
5. Write Minor issues in the ledger as deferred. Do not fix them.

## Finish

1. In your final message, list all rulings and all deferred Minor issues.
2. Use the `git-worktrees` skill to integrate the branch.
