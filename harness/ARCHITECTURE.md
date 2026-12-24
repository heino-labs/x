---
id: ARCHITECTURE
kind: meta
version: 1.2.0
status: active
load: never-at-runtime
---

# Harness architecture

This file is the design of the harness. It is for maintainers. Agents do not load it during a task.

Labels: **[Now]** exists in the code. **[Target]** is design, not built. §15 maps the gap.

## 1. Purpose

- The harness is the company workflow for AI coding tools. It works with each tool and with a person.
- The AI tool does the work. The harness holds the order of the work, the gates, the policy, the state, and the evidence.
- The harness is not an agent. It calls no model. It does not plan.
- `mf` is a workflow runtime: a small state machine that reads the process as data.
- The harness does not replace Jira, Redmine, GitLab, an IDE, or an AI tool. It links them to one process.

Three ideas hold the design:

1. **The workflow is the center.** The company owns the steps, the outputs, and the gates. A project owns how it does each step.
2. **Governance needs evidence.** An agent claim is not proof. Each output has a check, a judge, or an approval.
3. **Extensions do not change the core.** A new role, project, stack, skill, or tool adds data or an adapter.

### 1.1 Trust boundary

**Local enables developers. CI and the code host enforce delivery.**

| Holder | Holds | Trust | Status |
| --- | --- | --- | --- |
| Local hooks and CLI | Guardrails: secrets in a commit, pushes, files outside the plan, lint after an edit | A developer can bypass them. They are not enforcement. | [Now] |
| CI (`mf ci`) | The route, the floors, the `Plan:` trailer, the project commands on the real diff | The validator and the policy come from the target branch. The CI file and the tests come from the merge request. Thus a code owner approves a change of the CI file, and a person reviews the tests. | [Now] |
| Code host | Branch protection, required checks on the newest target, code owners for the rules, and the bypass right for a hotfix | The hard stop. The harness cannot set it. | Settings in `install.md` §5. The team sets them. |

- Do not claim that the local harness cannot be bypassed.
- Trust comes from outside the change that is judged. A merge request does not choose its rules, its validator, or who can skip them.
- A task source gives only the task and the spec. The gates stay in the harness for each source.

### 1.2 What makes it effective

The harness is a layer around the AI tools, common to the company. These principles decide what goes into it. A part that serves none of them goes out.

| # | Principle | Why | In the harness |
| --- | --- | --- | --- |
| E1 | Correct the process first, then add AI. | An AI tool makes the strong and the weak parts of a team larger. | `doctor`, and the ready list in `ROLLOUT.md` §2.1 |
| E2 | Small changes. | A small change is easy to review and easy to revert. | Op limits, approved files |
| E3 | The depth follows the risk. | If each change gets the same review, the review becomes the bottleneck. | Op or Task, risk, floors |
| E4 | Spend the time of people where judgment counts. | People who confirm many prompts stop to read them. | One approval of the plan, one review of the merge |
| E5 | Guide before the work, check after it. | With only guides, no one knows if they work. With only checks, the same mistake comes back. | Skills and lenses guide. `mf done`, hooks, and CI check. |
| E6 | A hard rule is a check, not a sentence. | A model can miss a sentence. An exit code does not depend on the model. | Hooks, `mf ci`, code host |
| E7 | Give a short map, not a manual. | Too much context hides the task, and old text misleads. | Kernel budget, load by step and path |
| E8 | The writer does not judge its own work. | A fresh context finds what the writer did not see. | `review` and `accept` in a fresh context |
| E9 | Measure. Do not trust the feeling. | People can feel faster and be slower. | `ROLLOUT.md` §3. [Target] No command collects the numbers. |
| E10 | Remove what the tools now do. | A rule for an old model can limit a new one. | §2.2, `ROLLOUT.md` §5 |

`ROLLOUT.md` tells how a company starts: the roles, the stages, the numbers, and when to stop.

## 2. Operating model

```text
DEFINITION  (data, versioned)
  harness → company → project
  work types · steps · outputs · gates · rules · slots · floors
        │
        ▼
RESOLVER    merge the layers · validate · print the effective process
        │
        ▼
TASK SOURCE ─► RUNTIME (mf) ─────────► TRAIL
prompt · file   start · route · next    append-only events
Mindforge MCP   done · escalate · close with the definition hash
tracker               │
                      ▼
ADAPTER per tool ─► Claude · Codex · Copilot · Cursor · Gemini

CHECKPOINTS  tool hooks (warn early) · git hooks (machine) · CI, code host (hard stop)
```

- The agent does not read the full process. It asks the runtime for the current step.
- The runtime gives the step ID, its required outputs, and the IDs of its skills, rules, and lenses. The tool loads the content.
- Data says which steps exist and what each step must give. Prose says how to do a step.

### 2.1 Components

| Component | Does | Does not |
| --- | --- | --- |
| Definition | Describes work types, steps, outputs, gates, rules, slots, and floors | Hold run logic |
| Resolver | Merges the layers. Refuses a bad overlay (§6). Prints the effective process. | Decide for a person |
| Runtime (`mf`) | Selects the route. Gives the next step. Checks outputs and gates. Moves an Op to a Task. | Read policy from prose. Call a model. Plan. |
| Trail | Records each event with the definition hash | Change a past event |
| Task source | Gives one task package | Hold the process |
| Adapter | Writes the native files of one tool | Hold rules |
| Checkpoints | Tool hooks warn early. Git hooks and CI block on the real diff. | Replace a human review |

Three kinds of content. Each has one job. One kind does not replace another.

| Kind | Is | Example |
| --- | --- | --- |
| Rule | A limit or a condition that the work must meet | Do not edit a file outside the approved list. |
| Skill | How to do one kind of work | Screen analysis, TDD, code review |
| Lens | A concern that finds risks at a step (§9) | `security`, `concurrency` |

- A project skill needs only an `id` and a slot. Git gives its version, its author, and its hash.
- An outside skill also needs `source`, a pinned `ref` or tree hash, `license`, and `owner`. A person reviews its scripts before the first use.
- The resolver refuses an outside skill without a pinned ref.
- Study the native pin tools first: Claude Code plugin marketplaces and `gh skill install`. Do not build a skill loader.

### 2.2 Native first

```text
Prefer the native capabilities of the tool.
If a tool has a native capability, the adapter configures it.
The harness does not build that capability again.
If native support is absent or incomplete, the adapter adds the smallest fallback.
The harness keeps the process, the policy, the state, and the evidence across tools.
```

| Capability | Owner | Harness part |
| --- | --- | --- |
| Reasoning, plans, sub-agents, agent teams, context, compaction | Tool | None |
| Skill discovery and load | Tool | The step names the skill IDs. The adapter makes a required skill explicit. |
| Rules by path | Tool | The source and the scope of each rule |
| Permission prompts | Tool | The G1 and G2 policy. The adapter writes the native settings. |
| Step order, Op or Task, floors, scope | Harness | All |
| G1 bound to a plan hash, output contracts, cross-tool trail, lenses | Harness | All |

The native support differs by tool. The source is the vendor docs of December 2026. Only the Claude Code column has a live check.

| Capability | Claude Code | Codex | Copilot |
| --- | --- | --- | --- |
| Rules by path | Native: `.claude/rules` with `paths` | Partial: `AGENTS.md` for each folder | Native: `.github/instructions` with `applyTo` |
| Skills | Native: `.claude/skills/` | Native: `.agents/skills/` | Native: `.github/skills/` |
| Permission | `allow`, `ask`, `deny`, and hooks | Sandbox and approval policy | Permission settings and hooks, with limits |
| Sub-agents | `.claude/agents/` | `.codex/agents/` | `.github/agents/` |

- Native: the adapter writes the native files.
- Partial: the adapter writes the native files and a short pointer.
- Absent: the adapter adds the smallest fallback. CI is the hard stop.
- A tool permission answers "can the tool run this?". G2 answers "did a person approve this action for this task?". A native prompt leaves no record, so the harness records G2 of a Task in the trail.

## 3. Work units: Op and Task

| | Op | Task |
| --- | --- | --- |
| When | One sentence, one sitting, a diff in the limits, no floor path | All other work, or a person asks for it |
| Start | Nothing. The tool loads the project rules. | `mf start <TASK>` or a task source |
| Steps | Change → the checks of `done build` → merge request | The steps of the work type (§4) |
| Gates | Git hooks, CI, and the merge request review | G1, G2, Evidence gate, and the step outputs |
| Record | The merge request. A commit with no `Task:` trailer is an Op. | Trail, `mr.md`, the `Task:` trailer, server events |

- The developer selects the unit. The harness does not force a Task. CI checks the choice.
- The route comes from measures, after the agent reads the code. Signals: files, changed lines, the readers of the changed thing, and floor paths.
- A floor is a path that always needs a Task, for example a migration, a schema, auth, or a shared contract. A small diff on a floor is a Task.
- A floor is an exact path glob that the company or the project writes. It is never a word match.
- The floors apply to each changed file. Lock files, minified files, and files in `dist/`, `build/`, and `vendor/` do not count for the Op limits. `mf route` and `mf ci` list them in `not_counted`.
- Default Op limits: 5 files and 100 changed lines. The company sets them. A project can make them smaller, not larger.
- If the agent sees a floor or a large change before an edit, stop. Open a Task. Do not edit first.
- If the diff passes the limits after edits, keep the diff. Close the Op as `escalated`. Open a Task on the current branch. The Task runs `plan` on the diff. Edits continue after G1.
- `mf escalate` makes no commit. The task branch keeps the Op branch name in its local git config. commit-msg adds `Escalated-from` to each task commit. CI accepts the commits without `Task:` that are older than the oldest task commit with `Escalated-from`.
- An Op closes as `done`, `escalated`, or `abandoned`. Only `done` means finished work.
- The trail of the new Task records the Op that it came from.
- CI checks the real diff against the route. An Op diff over the limits or on a floor fails with the next action: `mf escalate`.
- A rule that adds work to an Op needs a real failure that it prevents.

## 4. The dev workflow

This is the company definition of the work type `dev`. A project fills the slots of each step in its overlay.

### 4.1 Strategy

1. **The most expensive mistake is a wrong understanding.** So the steps before G1 find the required behavior first, then decide. The person checks it once, at G1.
2. **One home for each fact.** Each file uses the IDs of the file before it and does not copy its text. A copy drifts, and an agent reads it twice.
3. **WHAT and HOW are separate files.** The specs say what the system must do. The design and the tasks say how. A reviewer can reject the WHAT before reading the HOW.
4. **A check, not a sentence, holds each rule that a check can hold.** The hash binds the plan. The hooks block edits outside the plan. The specs and the tests must link both ways.
5. **Document old code one change at a time.** No task writes specs for the full system. Each task writes the delta of the part that it changes, and `mr.md` keeps it. The code map of the area grows the same way.
6. **Few tokens, full coverage.** Read narrow first: the spec of the task, the code map of the area, then the code. A wide search goes to one read-only sub-agent that returns `file:line` facts. A skill loads only at its step.

The method comes from three public projects. The harness uses only the parts that remove a real failure:

| Source | Used | Not used |
| --- | --- | --- |
| OpenSpec | The file format: proposal, delta specs with scenarios, design, tasks. | The CLI, the `openspec/` folder, and the archive. The change files stay in the task folder. |
| GitHub Spec Kit | Clarify: a gap scan and 5 questions or fewer. Analyze: a read-only check of the plan. Converge: the code against each requirement. | Research, data model, and contract files. Tasks by user story. |
| AI-DLC (AWS) | The work kind sets the depth. A map of old code that the next task reuses. An answer such as "maybe" is not an answer. | 33 stages. Agent swarms. A full scan of each repository. |

### 4.2 Steps and their links

Measured on one real task (a screen with money rules, about 1 200 lines): the plain agent cost 1.81 USD. The full flow of version 0.10 cost 10.62 USD for the same scope and found the same spec gaps. The cost came from files and turns, not from the rule text. So the depth follows the risk, and a check reads an exit code, not a document.

| # | Step | Kind | When | Gives | Judged by | Gate |
| --- | --- | --- | --- | --- | --- | --- |
| 1 | `start` | fixed | always | Branch, mode, `state.md` header | check | — |
| 2 | `plan` | fixed | always | `plan.md`: goal, questions, decisions, impact, checks, approved files. High and Critical add `proposal.md`, `specs/`, `tasks.md`, `design.md` | person at G1 | — |
| 3 | `approve` | fixed | always | The G1 line with the hash of the plan files | person | G1 |
| 4 | `build` | default | always | Commits inside the approved files. `done build` runs build, typecheck, lint, and test of the manifest | check | — |
| 5 | `review` | default | risk Medium or more | Code defects and plan items that the code does not do | agent in a fresh context | — |
| 6 | `accept` | fixed | risk High or more | One result for each requirement | agent in a fresh context | — |
| 7 | `evidence` | fixed | risk High or more | `mr.md` with the requirements and the results | `mf done`, then the reviewer of the merge request | Evidence gate |
| 8 | `deliver` | fixed | always | Push, merge request (`mr.md` §Short below High), report | person | G2 for each action |

Why this shape:

- One person gate before code (G1) and one at the merge. The other checks are machine checks of exit codes and tables, so they add no turns.
- Each fact has one file. A Low or Medium task writes one plan file. The full change files pay only where a wrong requirement is expensive.
- The questions sit in the plan, so the person answers and approves on one screen.
- `review` checks the code and the plan together below High. `accept` and the full record run only where traceability pays.
- The build goes on in the same session. The approved files hold the plan, so the person can start a new session, but a new session must read the code again.

The traceability chain for High and Critical: requirement → scenario → task (`for:`) → test → result (`evidence/accept.md`) → `mr.md` §Traceability. `plan-check` checks it before G1. `mf done accept` refuses a requirement with no row, and a `missing`, `contradicts`, or `not_done` row. A `PARTIAL` or `UNPROVEN` row goes to `mr.md`, and the person decides at G2. `mf done review` refuses an `open` or `plan` finding.

| Unit | When | Files |
| --- | --- | --- |
| Op | Under the Op limits, no floor | None. CI checks the route. |
| Task, risk Low or Medium | Over the Op limits, no floor | `plan.md` (Low: impact Q1 only), `evidence/review.md` for Medium. 3 or 5 questions or fewer. |
| Task, risk High or Critical | A floor, a schema, new access rules, or more repositories. Money logic that one commit can revert is Medium. | All files, `accept`, and `mr.md`. |

Step rules. The prose of each step is in `core/flows/dev.md`, one section for each step ID. `tools/check.mjs` keeps the sections and the definition in the same order.

- `start` selects the mode: NEW, RESUME, RESYNC, FEEDBACK, or REWORK. If NEW and REWORK are both possible, ask.
- `plan` reads the code of the current behavior, but only the spec and the person decide the required behavior.
- `plan` sorts each open item: `investigate` (find the answer now), `critical` (a question in the plan), or `reversible` (decide, mark it `assumed`).
- `build` follows the test method of the plan. A fix does not change its own test.
- A floor path in the diff makes the risk High at least, whatever `state.md` says. G1 records the risk of `state.md` in the trail. A lower risk after G1 does not count. A new G1, after a return to `plan`, records the new risk. A project can make a step run always with `slots.<step>.always`.
- Review triage: fix a defect from this change now. Put a defect that was there before in the deferred list. Send a plan flaw back to `plan`.
- `accept` gets the spec, the answers of the person, and the check results. It does not get the agent summary.
- A task with no code, such as analysis, uses a later work type. The server already takes its result with `report_result`.

Returns. A change goes back to the first step that it affects, not to `start`.

| Change | Return to | G1 again |
| --- | --- | --- |
| The requirement, the goal, the risk, the scope, or a decision | `plan`, for the affected parts | Yes |
| Only code, such as a `fix` comment | `build` | No |
| Nothing in the plan | `build`, to run the checks again | No |

Findings. A gap in the requirement goes to its owner as `MISSING`, `CONFLICT`, or `WRONG`, with evidence. The agent does not decide it in code. Work continues on the parts that the finding does not touch.

Project kinds are company overlays of `dev`:

| Overlay | Effect |
| --- | --- |
| maintenance | `plan` finds the current behavior and each caller. A defect fix starts with a test. `build` records the failures that exist before the change. |
| migration | In `plan`: read the old behavior. Adds tests that compare the old and the new system. |
| new | `plan` skips the scan of existing code. The first task sets the project structure. |

## 5. Gates

Each gate has one meaning across the harness, the server, and the tools.

| Gate | Meaning | Who approves | Record |
| --- | --- | --- | --- |
| G1 | The plan is approved before edits. It binds to the plan hash. | A person. [Target] Or a policy: a person with the right sets the rule before, for example LOW risk on `IN_CHARGE`. | The trail records `person`. [Target] Or `policy`, with the policy ID. |
| G2 | An action that leaves the machine is approved | A person, for this task | The trail. The tool prompt is the mechanism, not the record. |
| Evidence gate | The evidence is complete before review | `mf done`, or the server. CI does not see the evidence files, because Git ignores them. | Trail, or server events |

- [Target] A policy approval is the only exception to "a person approves the plan". The kernel and the runtime do not have it yet. K-03 needs a person.
- G1 accepts only a message that is the approval phrase: `approve` or `duyệt`, with or without `<TASK>`. It also accepts the proposals of the open questions. A message older than the plan does not count.
- G1 proves that a decision row exists for each required lens. The person judges if the decision is good.
- An edit outside the approved files needs G1 again.
- An Op has no G1. Its G2 is the git hooks and the merge request review.
- [Now] The kernel and the guides use these names.

## 6. Layers, packs, and overlays

| Layer | Owner | Where | Can do |
| --- | --- | --- | --- |
| harness | Harness maintainers | The CLI | All |
| company | The company | One versioned package | Add work types, steps, rules, floors, and project kind overlays. Mark steps `fixed`. |
| project | The project team | `.mindforge/project.json` | Fill slots. Add `default` steps, rules, and floors. Make limits stricter. |

- The tool layer sits under all layers. Personal settings and personal skills stay in the tool.
- A pack is a versioned set of rules and skills for a stack, a role, or a project kind. A layer adds a pack. A pack names the core versions that it supports.
- Write a pack only when a real project needs it.

The resolver merges the layers in order. A later layer wins, with these limits:

- A `fixed` step stays. No layer replaces or removes it.
- A `required` rule from a higher layer stays on.
- A lower layer makes the process stricter, not looser.
- An overlay names an anchor step. A missing anchor is an error.
- A step that replaces another step gives the same output keys.
- Two rules with the same `id` are an error.
- `mf resolve` prints the effective process. `doctor` runs the same checks.

A project adds, changes, and removes its skills and rules at any time. It binds each one to a slot. The company does not keep a list of them. The company sees them in the resolved process and in the trail.

The project rules stay in the project files: `AGENTS.md`, `rules/`, and the skill folders. The harness does not copy them. The overlay points to them.

### 6.1 Components and wiring

A project has five kinds of component. Each kind has one home and one owner.

| Kind | Home (the source) | Owner | The tool reads |
| --- | --- | --- | --- |
| Code rule | `AGENTS.md`, `<dir>/AGENTS.md`, `<dir>/rules/`: next to the code | The team of that code | The tool loads it by path. A project generator can copy it to `CLAUDE.md`, `.cursor/`, `.github/`. |
| Skill | `.mindforge/custom/skills/<id>/SKILL.md`, with its scripts and references | The project | `mf sync` writes a pointer to `.claude/skills/<id>/` and `.agents/skills/<id>/` |
| Sub-agent | `.mindforge/custom/agents/<id>.md` | The project | `mf sync` writes `.claude/agents/<id>.md`, `.codex/agents/<id>.toml`, and `.github/agents/<id>.agent.md` |
| Lens, context | `.mindforge/custom/lenses/`, `.mindforge/custom/context.md` | The project | `lenses` and `rules` of the manifest |
| Check | A script in the project, for example `bin/` | The project | `checks` of the manifest: ID → command |

An agent source is neutral. The adapter of each tool converts it:

```yaml
name: be-dev                 # the file name without .md
description: <what it does>. <when to give it work>.
tools: read, search, edit, write, shell, web    # neutral words
tier: fast                   # fast, standard, or deep. The adapter maps it to a model.
claude:                      # keys for one tool only: claude, codex, or copilot
  omitClaudeMd: true
```

- A tier with no model in the adapter uses the default model of the tool.
- An old source with Claude tool names and `model` still works. Only Claude reads its `model`.

The manifest is the registry. It binds components to steps by ID, never by text in a prompt:

```json
"slots":  { "review": { "skills": ["self-review"], "checks": ["review-scope"] } },
"checks": { "review-scope": "bin/ai/review-scope --sid {SID} --check {REPORT}" }
```

- A step is done only if each of its checks exits 0. A check is a sensor. A skill is a guide.
- `mf resolve --step <id>` and `mf next` give the IDs and the commands of the checks.
- `mf sync` is the one writer of the tool files of skills and agents. It records each file in `.mindforge/generated.json`, and removes a generated file whose source is gone. It never changes a team file that it did not write. If a pack and the project have a skill with the same name, the project skill wins.
- `doctor` checks both ways: each ID of a step exists, and each project skill or agent has a step or is in `standalone`. It fails if a generated file differs from its source. CI runs `mf sync --check`.
- To move a file, change only its path. The ID stays, so no reference breaks.
- A skill that two projects use moves to a pack. The ID stays.

### 6.2 Company and project

Three zones. Each zone has one owner and one writer. One zone does not edit the files of another zone.

```text
.mindforge/
├── harness/        COMPANY: kernel, workflow, hooks, packs, lenses. Only `mf upgrade` writes it.
├── custom/         PROJECT: skills/, agents/, lenses/, context.md, memory/
├── project.json    LINK: the harness version, and the bindings of project parts to steps
└── tasks/          Task files. Git keeps the plan files and ignores the others.
.claude/ .codex/ …  GENERATED: only `mf sync` writes them.
```

| Zone | Owner | A change | Check |
| --- | --- | --- | --- |
| Company | Harness maintainers | A new harness version, then `mf upgrade` | [Target] CI compares `harness/` with the hash of the release. A hand edit fails. |
| Link | The project lead | A merge request on `project.json` | `doctor`: each ID exists, and each project part has a step |
| Project | The project team | A merge request. A code owner approves `.mindforge/custom/`. | `doctor` |
| Generated | Nobody | `mf sync` | `mf sync --check` |

- The company and the project connect only through `project.json`. The company gives the steps. The project binds its parts to the steps by ID.
- To change a company part for one project, bind another part in `project.json`. Do not edit `harness/`.
- `mf upgrade` replaces `harness/`. It writes `project.json` only to set the version and to add a new required key. It does not write `custom/`, except the first decision log.
- An upgrade from 0.10 or earlier moves the old project parts into `custom/` once, and changes their paths in `project.json`.
- [Target] The IDs of company skills and agents start with `mf-`. A project ID does not. The name shows the owner, and two IDs cannot collide.
- `mf upgrade --dry-run` lists each file that the upgrade would change.
- To add, change, or remove a project skill: change its folder, change one line in `project.json`, then run `mf sync`.

## 7. Contracts

Six contracts link the parts. Each contract has a version. A part can change if it keeps its contracts.

| Contract | Written by | Read by |
| --- | --- | --- |
| Definition | Harness, company | Resolver |
| Overlay | Project | Resolver |
| Task package | Each task source | Runtime |
| Step output | The agent | Runtime, CI, server |
| Trail event | Runtime, server | CI, reports |
| Adapter manifest | Each adapter | Install. It exists now: `install.json`. |

The format is JSON. Each tool and the CLI read it with no extra library. Markdown is for people. The runtime never reads policy from markdown.

[Now] The schemas are in `core/contracts/`: `definition`, `overlay`, and `trail-event`. `tools/check.mjs` validates the work type definitions. `resolve` and `doctor` validate the overlay of the project and check the limits of §6. The runtime validates each trail event. [Target] Task package and step output have no schema yet.

- An overlay names its base as `<work type>@<major>`, for example `dev@1`. The company layer adds its own name later.
- The overlay lists only the rule files that no tool loads by itself: nested `AGENTS.md`, `rules/` folders, `.github/instructions/`. The root files, `.claude/rules/`, and `.cursor/rules/` stay out (§2.2).

| Contract | Fields |
| --- | --- |
| Task package | `id`, `source`, `goal`, `scope`, `acceptance`, `baseline`. The baseline is a release number or a hash of the agreed text. |
| Step output | `task`, `step`, `gives` (key → path), `hash`, `judged_by` (`check`, `agent`, `person`, `server`), `proof` |
| Trail event | `at`, `task`, `event`, `step`, `route`, `def_hash`, `actor`, `tool`. Events: `start`, `route`, `step`, `gate`, `check`, `return`, `escalate`, `close`, `skill`. One JSON line for each event. |

- The runtime does the mechanical check: schema, file, path, hash, and command exit code.
- A file that exists does not prove a good output. Each output names who judges its content and the proof: a command result, a review in a fresh context, or an approval.
- The local trail is `.mindforge/tasks/<id>/trail.jsonl`. Git ignores it, because customer repositories do not keep it.
- A task ends when the runtime writes `close`, after the last step of the process of the task. The steps that the project adds count too. A `return` opens the task again.
- The hooks read the end of a task from the trail. They do not read the `stage` row of `state.md`, because the agent can edit that row. A task with no trail and no `process.json` is from an older harness, so its `stage` row decides.
- The G1 hook blocks an edit tool on `trail.jsonl` and `process.json`. The G2 hook lets a shell command read them. Before a shell command writes them, the G2 hook asks the person, so a person can allow a repair. On a host that cannot ask, it denies the write.
- The G2 hook reads only the command text, so a hidden write can pass. CI stays the last check.
- The durable record is in git and on the code host. Each commit of a task has `Task:`. After G1, commit-msg also adds `Plan: <hash>`. It runs after pre-commit, so the trailer shows that pre-commit checked G1 and the approved files. `mr.md` is the merge request description, with the G1 line.
- Git keeps the plan files of a task. CI computes the plan hash again and compares it with the newest `Plan:` trailer. It also checks that each changed file is in §Approved files, and that each required lens has a decision row. It refuses a product commit without `Plan:`. The author made that commit before G1, or with `--no-verify`.
- The `Plan:` trailer proves the hash of the plan, not the approval. A person who uses `--no-verify` can write it by hand. commit-msg removes a hand-written `Plan:` line when G1 is not valid, and the G2 hook blocks `--no-verify` for an agent. The reviewer of the merge request checks the G1 line in `mr.md`. [Target] For the `mindforge` source, CI asks the server if a person approved the hash.

## 8. Run

```text
mf start "<request or TASK>"
  → the source gives the task package
  → the agent reads the code · mf route measures the signals
  → Op:   change → checks → merge request
  → Task: for each step
            mf next   step ID, required outputs, skill IDs, gate needs, guide, context
            mf done   check the outputs · write a trail event
            mf return go back to the first affected step (§4 Returns)
          G1 and G2 stop for a person
  Op passes the limits → mf escalate: close the Op, open a Task on the current branch
CI: check the diff against the route and the floors · check the trailers · run the project commands
```

- `mf next` answers two questions: what to do (`guide`), and what to know (`context`). The definition holds the files of each step in three groups:
  - `required`: the least that the step needs. A harness file comes with its text, so the agent does not open it.
  - `conditional`: only the path and its condition, for example a lens or a rule with `paths`.
  - `on_demand`: only the path.
- For `review` and `accept`, it also gives the `brief` of the reviewer: the diff, the files, the requirement names, and the result file.
- After G1, the approved files decide the project rules: a rule of another path is not in `context`.
- A project file and a skill come as a path or an ID, because they can be long. The tool loads them in its native way (§2.2).
- A task keeps the definition version that it started with. An upgrade applies to new tasks only.
- A tool without hooks gets a short pointer: "Run `mf next`". CI is the hard stop for that tool.
- One task has one folder (`.mindforge/tasks/<code>/`) and one branch (`task/<code>`). The hooks find the task from the branch. A task does not read the state of another task.
- More tasks run in more sessions or worktrees. The hooks use no session locks.
- A step that needs independence (`review`, `accept`) runs in a fresh context: a sub-agent or a new session, not a teammate of the author.
- A brief for a sub-agent carries paths, not content. An investigator gets the question, not the expected answer.

Task sources. Each source gives only the task package. The harness runs the same flow and the same gates for each source.

| Source | Gives | Findings and reports |
| --- | --- | --- |
| `prompt` | The text of the person, or a file | To the person in the chat. The merge request is the report. |
| `mindforge` | The task and the released spec, over MCP (`start_work`, `spec_document`) | `propose_finding`, and `report_result` if the project asks for it (G2) |

## 9. Lenses

A lens names a concern. The model already knows the concern. The lens makes it apply that knowledge at the right step. A task loads only the lenses that its signals select, so the size of the catalogue does not grow the context.

| Who | Does |
| --- | --- |
| Harness | Keep one catalogue with versions: `core/lenses/`. Give the index. Enforce the required lenses. Collect the lens notes. |
| The model | Splits the task into parts. Selects the lenses of each part. Adds a lens for a new signal (L-03). Uses each lens at the decisions that it can change. |

| Level | What runs | Where |
| --- | --- | --- |
| Baseline | Each Task | `security`, the impact questions, the test method |
| Triggered | A signal in the parts, the impact, or the diff | The router in `core/lenses/README.md` |
| Domain | A project or an industry | A project lens in `.mindforge/custom/lenses/` |

- `SessionStart` gives the index once for each new context without a runtime task. A runtime task gets the lenses from `mf next` in the step `plan`. A tool without this hook gets no index. That is an accepted limit.
- A required lens uses a project path, not a word list (L-11). `approve` refuses a plan that touches the path without a decision row of the lens. `mf ci` does the same check on the real diff [Now].
- A lens file with §Questions gives only that section to a task.

Do not add:

- A lens for each item of a quality standard.
- Activation fields in each lens file. The router is the one place for signals.
- A lens that decides a gate. A lens finds risks. A rule sets a limit. A gate allows or stops a step.

Candidates for a new lens. Add one only when a real task shows a gap (L-10):

| Candidate | Signal | Evidence that adds it |
| --- | --- | --- |
| observability | A change on a production path | A defect that nobody found from the logs |
| privacy | Personal data with retention, consent, or deletion | A project with a legal rule on personal data |
| i18n | More than the format questions of `ui`: translated content, sort order, text direction | A defect from a locale that `ui` does not find |
| accessibility | More than question U4 of `ui`: a public screen | A contract that names accessibility |

## 10. Checkpoints

| Checkpoint | Event | Action | Status |
| --- | --- | --- | --- |
| G1 hook | Before a file edit | Block the edit if the plan is not approved or the file is not in the approved list. A task that `mf start` started without `state.md` is not approved. | [Now] |
| G2 hook | Before a shell command or an MCP call | Ask before a push, a merge request, or an approval call. Block a force-push, a push to a protected branch, and a print of the code host token. Also block a git command that skips the git hooks (`--no-verify`, `commit -n`, a change of `core.hooksPath`). | [Now] |
| Session start | Start, resume, compaction | Name the task, the step, and the files to read again. Give the lens index without a runtime task: a task gets the lenses from `mf next` in the step `plan`. | [Now] |
| Human turn | Each message of the person | Keep the last message for G1 | [Now] |
| Sub-agent start | A sub-agent starts | Give it the task code and its limits. No lens text, so a review keeps its own method. | [Now] |
| After edit | A file edit | Run the short format or lint command of the project | [Now] |
| pre-commit | A commit | Scan the diff for secrets, with gitleaks too if the machine has it. On `task/<TASK>`, block a staged product file before G1, after a plan change, or outside the approved files. It covers a file that a shell command wrote. | [Now] |
| commit-msg | A commit on `task/<TASK>` | Add the `Task:` trailer. With a valid G1, set `Plan: <hash>`. After `mf escalate`, set `Escalated-from`. Other branches stay as they are. | [Now] |
| pre-push | A push | Block a push to a protected branch | [Now] |
| CI | A merge request | `mf ci --only policy`: check the route, the floors, the trailers, and the committed plan. Report each change of a policy file. The project runs its own light checks in its CI file. Optional, `mf ci --only product`: run `install`, then `build`, `typecheck`, `lint`, and `test` of the manifest on the target. `not_run` names a command that the project does not declare. | [Now]. Job templates for GitHub and GitLab: `install.md` §5. |
| Code host | A merge | The required status checks, up to date with the target, and the code owner approval | The team sets them: `install.md` §5 |

- The git hooks work for each tool and for a person. If the project sets `core.hooksPath`, the install adds a marked block to the tracked hooks.
- `--no-verify` skips a git hook. The code host stays the hard stop.
- In Claude Code, G1 and G2 fail closed (`"onFailure": "block"`). `doctor` checks it.
- Hooks print nothing when they pass. A block names the rule and the next action.

The status of each hook for each tool is in `adapters/README.md`. The facts of each tool that the hooks depend on are in §Vendor facts of its adapter README.

## 11. Extension

| To add | Add | Owner | Core change |
| --- | --- | --- | --- |
| A skill or a rule for one project | An entry in a slot of the overlay | The project | No |
| A rule for the company | The company layer | The company | No |
| A work type: test, BA, analysis | One definition | The company | No |
| A project kind | One company overlay | The company | No |
| An AI tool | One adapter and its manifest | Harness | No |
| A tracker: Jira, Redmine | One task source that gives the task package | Harness | No |
| A machine check | A gate of a step, or a CI job | Company or project | No |
| A project skill for all projects | Move it to the company layer, with trail data that shows its value: the G2 hook writes a `skill` event for each use in a task | The company | No |

## 12. Install and versions

- [Now] The install copies the core into `.mindforge/harness/` of each repository. A change of the harness needs `upgrade` in each repository.
- [Target] One CLI on each machine holds the core, the hooks, and the content. The repository keeps the overlay, the native pointers, and the git hook shims. The overlay pins a range of versions.
- [Target] If the CLI is missing, the shim allows the action and prints a warning. If the CLI fails, the hook blocks.
- The install writes the native files of each tool. The native files point to the core. They do not copy it.
- The install never writes into a generated file. It prints the block for the generator source.
- The kernel, each work type, each pack, and each adapter have their own semver. A change of a kernel invariant is a major version. A new step, rule, or work type is a minor version. A change of words is a patch.
- `tools/check.mjs` checks the IDs, the references, the word budgets, and the STE rules. `tools/test-hooks.mjs` runs each gate with real hook input in a temporary repository.

## 13. Kernel

The kernel holds the invariants of every work type. The agent loads it in each task, so it stays under 1,500 words.

| Part | Rule |
| --- | --- |
| Evidence | Each claim has a `file:line` or a command with its exit code. |
| G1 | A person approves the plan before edits. [Target] A policy that a person set can approve it (§5). |
| G2 | A person approves each action that leaves the machine. |
| Irreversible action | Ask before an action that cannot roll back, or that changes environment settings or a database. |
| Findings | A gap in the requirement goes to its owner. The agent does not decide it in code. |
| Questions | A decision of the person goes to a file at once. A new session reads it there. |
| Scope order | Put first the part that decides or covers the most other parts. |
| Comments | Comments are English and short. They give a reason. This is a `default` rule. |

## 14. Model rules

- Prefer native capabilities (§2.2).
- Keep one definition source. `mf`, the hooks, and CI read it.
- Do not keep two copies with a sync check. Move each reader to the source, then delete the old copy.
- A new concept removes a manual job. If it adds work, do not add it.
- Keep the always-loaded text small. Each pointer names a trigger that a person can see.
- Test each line of the always-loaded text. If its removal changes no behavior, remove it. A rule that works stays.
- One goal for each run. Other work goes to the deferred list, not into the diff.
- A mistake that comes back becomes a check, not more text.
- The merge request names the AI tool that helped.

## 15. Gap

| Component | Now | Gap |
| --- | --- | --- |
| Definition | [Now] `core/workflows/dev.json`. `mf` and `dev.md` follow it. | The company layer |
| Resolver | [Now] `mf resolve`, `doctor`. | — |
| Runtime | [Now] `start`, `route`, `next`, `check`, `done`, `return`, `escalate`, `ci`, plus `approve`, `gate-check` | — |
| Trail | [Now] `trail.jsonl` with the definition hash, the `Task:` trailer | The server reads the trail |
| Gates | [Now] One meaning for each gate (§5) | — |
| Measures (§1.2 E9) | `ROLLOUT.md` §3 names the numbers and their sources | No pilot has measured this version. The last measure is of version 0.10 (§4.2). |
| Task source | `prompt`, `mindforge` | The task package as a written contract |
| Project part | [Now] `.mindforge/project.json`: slots, inserts, rules, floors | — |
| Zones (§6.2) | [Now] `harness/`, `custom/`, `project.json`, `mf sync` | The hash check of `harness/`, the `mf-` prefix |
| Checkpoints | Hooks, git hooks, [Now] `mf ci` with the policy of the target | The settings of each code host. `doctor` checks only `CODEOWNERS`. `install.md` §6 tests the settings. |

Open questions:

- Which tracker does the company use?
- The harness is not tested on Windows.

## 16. Situations

| # | Situation | Handling | Status |
| --- | --- | --- | --- |
| A1 | A small fix, prompted directly | An Op. CI checks the floors. | [Now] (`mf ci --only policy`) |
| A2 | Read or explore code | No harness step | [Now] |
| A3 | A quick fix grows into a large change | `mf escalate` (§3) | [Now] |
| A4 | Parallel tasks, more repositories | One branch for each task. The overlay lists the repositories. | [Now] |
| A5 | A new machine or a new developer | One install | Per repository [Now], per machine [Target] |
| A6 | No server or offline | An Op, or a Task with the `prompt` source | [Now] |
| B1 | A Mindforge task with a released spec | The `mindforge` source gives the spec. The harness holds the gates (§8). | [Now] |
| B2 | A task in Redmine, Jira, or Backlog | The `prompt` source. A tracker adapter later. | Text [Now], adapter [Target] |
| B3 | Comments on a merge request | FEEDBACK mode, returns (§4) | [Now] |
| B4 | A new release of the spec in a task | RESYNC. The server gives `changedScopes`. | [Now] |
| B5 | An urgent hotfix | A merge request. A person with the bypass right of the code host merges it when the policy job fails. A `Hotfix:` trailer is only a note. | [Now] |
| B6 | A tool without hooks | CI and the required status check | [Target] |
| B7 | The customer asks for delivery evidence | The server events and `mr.md` | [Now] |
| C1 | Old code without docs or tests | `doctor` warns. Characterization tests first. | Part [Now] |
| C2 | Language conversion | Overlay `migration` | [Now] as a profile |
| C3 | A new project | Overlay `new` | [Now] as a profile |
| D1 | The company changes the workflow or a lens | One release of the company layer | Lenses [Now], workflow [Target] |
| D2 | A team lead changes a project rule | A merge request on the overlay or the rule file | [Now] |
| D3 | A pack for a stack | A pack with a version and an owner | Format and `core` [Now] |
