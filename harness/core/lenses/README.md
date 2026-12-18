---
id: LENSES
kind: lens-router
prefix: L
version: 0.8.1
status: active
load: on-demand
---

# Lenses

A lens is a trigger. It names one concern, so that the model applies what it knows to the real code.
The Index column is the short form. A runtime task gets it from `mf next` in the step `plan`. Without a task, the session start hook gives it, and again after a compaction.

## Router

Select a lens for a part if its Index or one of its other signals is true. Look for a signal in the request, the code that it touches, and the impact.
The row order is not a priority. A lens has the priority of the part that it helps to decide.

| Lens | File | Index | Signals |
| --- | --- | --- | --- |
| security | `core/lenses/security.md` | Every change. | K-14. |
| architecture | `core/lenses/architecture.md` | A new module, service, public API, schema, or outside dependency. | The premise `shape` names more than one deployable unit. |
| boundary | `core/lenses/boundary.md` | Code across modules, or a new export or endpoint. | New code has no owner module yet. |
| data-change | `core/lenses/data-change.md` | A schema, stored data, a cache, or personal data. | Q2 is not "none". A migration or serialization. |
| concurrency | `core/lenses/concurrency.md` | Shared writes, retries, duplicate requests or entries, or jobs. | A message. An import. |
| load | `core/lenses/load.md` | A request path, a batch, or a loop over stored rows. | The premise `numbers` has a value. |
| design | `core/lenses/design.md` | A calculation, a rule with states, parsing, or a shared abstraction. | A rule with conditions, a search, a sort, or a large input. |
| integration | `core/lenses/integration.md` | A call to, or data from, a system that the team does not control. | Q3 names an outside system. A file exchange or a webhook. |
| ui | `core/lenses/ui.md` | A screen, a form, or a shown date, number, or amount. | A spec screen. A message file. |
| stack | `core/lenses/stack.md` | An API that differs by version, or a new library. | A decision depends on a language or framework version. |

## Rules

| ID | Rule |
| --- | --- |
| L-01 | Record each selected lens, its part, and its signal, in the order of the parts, in `lenses` of `state.md`. |
| L-02 | Show the lenses to the person at G1. The person can add or remove a lens, except `security`. Record the reason of each removal. |
| L-03 | If a later step finds a new signal or a wider effect, add the lens and order only the affected parts again. |
| L-04 | Use §Situation of a lens to find its facts in the spec and the code. Do not write a separate analysis. |
| L-05 | Use only the questions that can change a decision. Put the lens and the evidence in that row of `plan.md` §Decisions. If the repository can show a fact, do not write `assumed`. A lens that changes no decision needs no row, unless L-11 requires it. |
| L-06 | For each decision that a lens raises, the plan writes the chosen option. If more options are valid, it writes a rejected option and the break condition. |
| L-07 | Write each lens invariant as one sentence that a test or a check can fail: `I-<prefix><n>`. The plan gives it a test or a check in §Checks. `done build` runs it. |
| L-08 | Copy the decisions that apply into a brief for code. For analysis, copy the lens questions that are still open. Do not add them to a review. |
| L-09 | A project or a pack can add a lens. `lenses` in the manifest lists it with its signals. It cannot remove a harness lens. |
| L-10 | A lens has 6 questions or fewer. Add a question only when a real task shows a general gap. |
| L-11 | `required_lenses` in the manifest can require a lens for a scope. If the approved files touch the scope, the lens is required. L-02 cannot remove it. The G1 hook checks it. |
| L-12 | One concern has one lens. If two lenses ask the same question, keep it in the lens that owns the concern. |
