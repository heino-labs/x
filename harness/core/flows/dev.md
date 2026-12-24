---
id: FLOW-DEV
kind: flow
prefix: D
version: 2.2.1
status: active
load: on-demand
role: dev
---

# Flow: dev

`core/workflows/dev.json` holds the steps, outputs, and gates. Each `##` below says how to do one step.

Write only what a person or a check reads. Each fact has one file. Do not copy text from one file to another.

```text
request → plan.md: goal, questions, decisions, impact, checks, files → G1 → commits → review → merge request
risk High or Critical adds: proposal.md · specs/ · design.md · tasks.md · accept · mr.md
```

- Read narrow first: the spec of the task, the code map of the area, then its code. For a wide search, use one read-only sub-agent that returns `file:line` facts.
- After a change, run `mf.mjs return <TASK> <reason>` (§Returns). Do again only the work that depends on the change.
- `mf.mjs` means `node .mindforge/harness/bin/mf.mjs`, run from the repository root. Run it without arguments to list its commands. Do not read its source.
- `mf.mjs start`, `next`, and `done` give the next step. Its `guide` is the part of this flow for that step. Its `context` lists the files that the step needs (kernel §5). Do not open this flow or the templates yourself.
- After a step, run `mf.mjs done <TASK> <step>`. It runs the checks, checks the outputs, and writes the trail. If an output has no file, give `--proof`.
- Do not copy code, scripts, or command output into task files. The trail keeps the exit codes.
- A `<!-- -->` comment of a template is an instruction. Do not copy it into the file.

## start

1. Get the task package as the task source in `context` says.
2. If `state.md` exists, read it. Select the mode from the table below.
3. Run `mf.mjs start <TASK>`. It keeps the process of the task.
   - On the target branch, it creates `task/<TASK>`. On another branch, it uses that branch.
   - To move a started task to `task/<TASK>`, use `--new`.
   - If it asks about own commits, ask the person. Then run it again with `--reuse` or `--new`.
4. Write `state.md` from `core/templates/state.md`. Do not copy the skills and rules that `mf.mjs` lists.
   - Obey the rules, skills, and hooks of the project that the tool loads. Ask only about a conflict, and write it to §Rules (kernel §4).
   - Ignore an override of a rule without the mark `default`. Tell the person.

| Condition | Mode | Next |
| --- | --- | --- |
| `state.md` exists, and the baseline is the same | RESUME | `mf.mjs next <TASK>` |
| `state.md` exists, and the baseline changed | RESYNC | §Returns |
| The task is in review, and the merge request has new comments | FEEDBACK | §Returns |
| Earlier commits or branches of this task exist | REWORK | `plan` |
| None of these | NEW | `plan` |

If you cannot decide between NEW and REWORK, ask.

## plan

Code shows the current behavior. Only the spec and the person decide the required behavior.

1. Read the request and the spec parts that hold behavior. Read `.mindforge/custom/memory/code-map.md` §System and §<area>. If the area has no map, or its code changed after the map, map that area in 15 lines or fewer, with `file:line`. The next task uses it.
2. Read the code of the current behavior, its callers, and the code that it calls. Find code with the same business rule. Check a code pattern against the spec and the project rules before you follow it.
3. Select each lens whose `when` in `context` is true. Write them to `lenses` in `state.md`. Open the file of a lens only if its concern has a decision that the code and the project rules do not settle. For a new signal, use L-03.
4. Run the skill `clarify`. Sort each open item. Use the first row that applies.

   | Class | Condition | Action |
   | --- | --- | --- |
   | investigate | The spec or the repository can answer it. | Find the answer now. Do not ask. |
   | critical | A wrong answer makes the result wrong, or is hard to reverse. | WHAT goes to §Findings. HOW goes to `plan.md` §Questions, with options and your proposal. |
   | reversible | Each answer gives a correct result and is easy to reverse. | Decide. Mark it `assumed` in §Decisions. |

5. Set `risk` in `state.md` by the cost of a mistake, not by the topic. A floor path in the diff makes it High at least.
   - Low: one module, and no change of business behavior.
   - Medium: business logic, money included, that one commit can revert. A new store, or a normal write of the feature to existing records, is Medium.
   - High: a mistake is hard to revert, or its effect reaches outside the task. A larger scope alone is not High. These changes are High:
     - a schema change or a migration
     - a script that rewrites existing data
     - new auth or access rules
     - an API that other systems call
     - a change in more than one repository
   - Critical: an irreversible data change, or no rollback on a critical path.
6. Write `plan.md` from `core/templates/plan.md`.
   - Choose the smallest solution that meets the spec. Use this order: existing code, the platform or an installed dependency, new code. Share code only if it holds the same business rule.
   - Write each decision once, in §Decisions, with its lens. Write a rejected option only if more than one option is valid.
   - Answer only the rows of §Impact that apply, with `file:line`. If the risk is Low, answer only Q1.
   - Put an item that the spec does not need in §Deferred.
   - In §Checks, name the tests to add (by `testing.new_tests` of the manifest) and the commands to run. Take the expected result from the spec, not from the code.
   - Give an ID to each business rule of the task and to each decision or invariant that causes harm if it is wrong. The review checks these. A UI detail that changes no business result gets no ID.
7. If the risk is High or Critical, also write `proposal.md`, `specs/`, and `tasks.md` (`core/templates/change.md`). Write `design.md` only for a data change, a new dependency, a migration, or a new algorithm. Run the skill `plan-check`. Fix each CRITICAL and HIGH finding.
8. If a `critical` item touches the goal, stop. Tell the person what is missing.

## approve

1. Show one screen: the goal and what is out of scope, the questions with your proposals, the decisions and the risk, the approved files.
2. On the same screen, ask for G1 with the phrase of kernel §3, as a chat message. Say that `duyệt` also accepts each proposal. Do not use a question dialog.
3. If the person approves, do not change the plan files. Run `mf.mjs approve <TASK>`. It also ends this step. For each open question, the proposal is then the answer.
4. If the person gives an answer or a change, write it to §Questions at once, with the exact words. Update the plan, show only the change, and ask for G1 again.
5. Go on with `build` in the same session.

## build

1. Read only `plan.md`, `tasks.md` if it exists, and the code that the plan names. Do not read again what this session already holds. Do not read the lenses, `trail.jsonl`, `process.json`, `human-turn`, or the templates. `mf.mjs` reads them.
2. Before you change code, run the tests of the area once. Record each failure as pre-existing in §Deferred of the merge request.
3. Do the plan in order (`tasks.md` if it exists). Commit after each green part.
   - Commit: `git add <changed files> .mindforge/tasks/<TASK>`, then `git commit`. Git takes only the plan files of that folder. The git hooks add the trailers, and stop a secret or a file outside the approved files.
   - Tick a line of `tasks.md` in the commit of its work. A tick does not change G1.
   - Obey the project rules and the plan decisions. If a rule and the plan conflict, stop and ask.
   - Do not change a test to make a fix pass. If a test is wrong, change the plan (K-04).
   - If a decision is wrong, or you need a file outside the approved files, use §Returns and ask for G1 again.
   - If the spec is wrong or incomplete, go to §Findings. Before a K-12 action, stop and ask.
   - If one command changes many files, such as a rename, do it first, in its own commit.
4. Run `mf.mjs done <TASK> build`. It runs build, typecheck, lint, and test of the manifest. Fix each failure, commit, and run it again.

## review

`mf.mjs next` decides if this step runs. If the person asks for a review, run it too.

1. Run `mf-reviewer` with the `brief` of `mf.mjs` as its prompt. Do not add `state.md` or your summary.
2. It reports the lines that break the plan, and definite bugs. The full code review of the tool runs on the merge request, not here.
3. Fix a defect of this change and a missing plan item now. Put a defect that was there before in §Deferred of the merge request. Send a plan flaw to §Returns.
4. Set the Result of each row in `evidence/review.md`: `fixed`, `deferred`, `invalid`, `plan`, or `open`. `done` refuses `plan` and `open`.

## accept

Only for risk High or Critical.

1. Run `mf-reviewer` with the job `requirements` on the final code. If it does not exist, use one fresh sub-agent (C-07). Ask it if each requirement is done.
2. Its prompt is the `brief` of `mf.mjs`. Add only how to run the project and what it must not touch. Do not add `state.md` or your summary.
3. It writes one row or more for each requirement. Each Item starts with the exact name from `specs/`. Correct only a name, not a result. Finish each `NOT_DONE` row in `build`, and check again only that row. For a `PARTIAL` or `UNPROVEN` row, do not ask for G1 again. `mr.md` §Traceability shows the row, and the person decides at G2.

## evidence

Only for risk High or Critical. Write `mr.md` from `core/templates/mr.md`. Remove secrets. In §Traceability, give each requirement with its result.

## deliver

1. If `mr.md` does not exist, write its short form (`core/templates/mr.md` §Short).
   - §Decided: each point that the spec did not answer, your choice, and the reason.
   - §Proposals: a lesson from a correction of the person or a review comment on a project convention. Propose a check first. Propose a text rule only if no check works. Do not change the target in the task (K-20). If none, write `none`.
2. Fetch the target branch. If it moved, go to §Returns.
3. Push the task branch, and create or update the merge request with `mr.md` (G2). Use `install.md` §Code host commands. The code review of the tool or the code host runs on the merge request.
4. If the task source takes reports, report the result (G2).
5. Run `mf.mjs done <TASK> deliver --proof <merge request URL>`.

If the code host rejects the push, find the cause.

## Findings

Send a WHAT question to the owner of the requirement. Do not decide it in code.

1. Write the finding from `core/templates/finding.md` to `state.md` §Findings.
2. Send it through the task source (G2). If the source takes no findings, give the text to the person.
3. Continue only the parts that the finding does not touch. Do not push work that depends on it.

## Returns

Return to the first step that the change affects. Do not start again from `start`.

| Trigger | Action |
| --- | --- |
| The baseline changed | Find the changed references. Map them to the plan. |
| The target branch moved | Merge it into the task branch. Map the changed files to the approved files. |
| The merge request has new comments | Sort each comment: `fix` (inside the approved files), `scope`, `what`, `question`, or `no-action`. Ask the person to agree. Send a `what` comment to §Findings. A reply needs G2. |

| Result | Reason | Return to | G1 again |
| --- | --- | --- | --- |
| The requirement or the goal changes | `goal` | `plan` | Yes |
| The risk or the scope changes | `scope` | `plan` | Yes |
| A decision changes | `decision` | `plan`, for it and its dependent parts | Yes |
| Only code changes, such as a `fix` comment | `code` | `build` | No |
| Nothing in the plan changes | `none` | `build`, to run the checks again | No |
