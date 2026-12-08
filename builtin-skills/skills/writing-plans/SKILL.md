---
name: writing-plans
version: 1.0.0
description: Use when you have an approved spec or clear requirements for a multi-step change and must plan the implementation before you write code. Produces a task plan with exact files, interfaces, tests, and verification commands.
license: MIT
metadata:
  labels: [common]
---

# Writing Plans

Write a plan for an engineer who does not know this codebase or this spec.
The plan gives the decisions that the engineer cannot make alone.
The engineer writes the code.

## Input

- An approved spec (see the `brainstorming` skill), or clear requirements from the user.
- If the spec has several independent subsystems, write one plan for each subsystem.

## Procedure

1. Read the spec. Read the code that the change touches.
2. Map the files. For each file, give one responsibility. Follow the patterns of the project.
3. Divide the work into tasks. A task is the smallest unit with its own test cycle and its own review.
4. Write each task in the format below.
5. Do the self-review.
6. Save the plan. Give the path to the user. Ask the user to review it.
7. After approval, use the `executing-plans` skill.

## Where the plan goes

- Use the project convention if one exists.
- Otherwise, use `docs/plans/YYYY-MM-DD-<feature>.md`.

## Plan structure

Use `templates/plan.md`. The plan has these parts:

1. **Header**: goal (one sentence), approach (two or three sentences), technologies, path to the spec.
2. **Global constraints**: requirements that apply to all tasks. Copy exact values from the spec.
3. **Review focus**: up to five inputs or failure modes that the spec implies but no test covers. Add a test for each one to the task that owns the code.
4. **Tasks**: in the sequence of execution.

## Task format

Each task has:

- **ID and title**: `Task N: <component>`. Add `[P]` if the task can run in parallel with other `[P]` tasks (different files, no dependency).
- **Story**: the user story that the task implements (for example, `US1`), if the spec has stories.
- **Files**: exact paths to create, change, and test.
- **Interfaces**: what the task uses from earlier tasks, and what it gives to later tasks. Give exact names, parameters, and return types.
- **Steps**: one action and one result for each step.

Each step is one of these types:

| Step type | Content |
|---|---|
| Test | The test name and its assertions as code. Use the exact values from the spec. |
| Run | The command and the expected output (`Expected: FAIL with ...` or `Expected: PASS`). |
| Code | The exact signature and the file. Give the body only for an algorithm that the signature and the tests do not define. |
| Commit | The files to add and the commit message. |

Use the sequence of test-driven development: write the test, see it fail, write the code, see the test pass, commit.

## Rules

- A step must let the engineer write only one reasonable thing.
- Do not write steps that decide nothing: "TBD", "add error handling", "handle edge cases".
- Do not write the full code. If the plan is longer than the code, replace bodies with signatures and assertions.
- Fold setup and configuration into the task that needs them.
- Order phases as: setup, foundation (blocks all stories), one phase for each user story in priority sequence, polish.

## Self-review

Do these checks after you write the plan. Fix each problem in the plan.

1. **Coverage**: each requirement in the spec has a task. Each task maps to a requirement.
2. **Consistency**: names and types are the same in all tasks. `clearLayers()` in Task 3 and `clearAllLayers()` in Task 7 is a defect.
3. **Ambiguity**: no step contains a vague word such as "fast", "robust", or "appropriate" without a measurable value.
4. **Review focus**: each line has a test in a task.
5. **Proportion**: the plan is not several times longer than the spec.

## Handoff message

Tell the user:

- The path to the plan.
- The number of tasks.
- The recommended execution mode, with one reason:
  - **Subagent per task**: a fresh subagent implements each task and a reviewer checks each task. Best for many tasks with shared interfaces.
  - **Inline**: you implement all tasks in this session, then one reviewer checks the full branch. Best for fewer, simpler tasks.
