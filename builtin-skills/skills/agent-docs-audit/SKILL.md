---
name: agent-docs-audit
version: 1.0.0
description: Use when you review or reduce agent instruction files such as AGENTS.md, CLAUDE.md, rules, skills, or specs, or when these files are long, repeat the code, or contain rules that a tool can check. Replaces enforceable rules with checks and removes text that does not change agent behavior.
license: MIT
metadata:
  labels: [common]
---

# Agent Docs Audit

Each line of agent instructions costs context in each session.
Keep only text that changes agent behavior and that no tool can enforce.

## Scope

Use the files that the user gives. Otherwise, use all agent-facing text in the repository:
`AGENTS.md`, `CLAUDE.md`, rule folders, skill folders, and architecture or spec documents.

## Step 1: List and classify

1. List each file. Record its size in bytes.
2. Classify each claim, not only each file:

| Class | Example | Action |
|---|---|---|
| Repeats the code | "The `User` class has an `email` field." | Delete. |
| A tool already enforces it | "Use 2 spaces." when a formatter runs | Delete. |
| A tool can enforce it | "Do not import `infra` from `domain`." | Write a check. Then delete the text. |
| Judgment | "Ask the user before a schema change." | Keep. |

## Step 2: Enforce, then delete

1. Write each check as a type, a typed API, a lint, or a test.
2. Make sure that the check fails on a real violation.
3. Give the check an error message that names the correct action.
4. Delete the text that the check replaces. Do not keep both.
5. Do not delete an operational, security, or policy rule until a working check replaces it.

## Step 3: Place the remaining text

- Keep always-loaded files (`AGENTS.md`, `CLAUDE.md`) short. Put only rules that apply to all tasks there.
- Move task-specific guidance to a skill or to a rule for a path.
- If a rule is in two places, keep one copy. Link to it from the other place.

## Step 4: Test the remaining text (optional)

Do this step only when the user asks for evidence that the text is useful.

1. Select one or two real tasks with an objective result (tests or a rubric).
2. Write the decision rule before the runs. Example: "Delete the text if it does not improve the median score by 2 points."
3. Run each task three times with the text and three times without it. Use clean, identical commits.
4. Read each transcript. Record which files the agent opened.
5. Grade the results without knowing which condition made them.
6. Delete the text that fails the decision rule.

## Report

- Size in bytes before and after, for each file and in total.
- Checks added, and the text that each check replaced.
- Text kept, and the reason.
- Text moved, and the new place.
- Files that no agent opened in the test runs, if you did Step 4.
