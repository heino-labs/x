---
id: FLOW-CONTRACT
kind: meta
prefix: C
version: 0.2.0
status: active
load: never-at-runtime
---

# Flow contract

Obey this contract when you write or change a flow. Do not load it during a task.

## Rules

| ID | Rule |
| --- | --- |
| C-01 | Write one flow for each role. Name the file after the role: `dev.md`, `test.md`, `ba.md`. |
| C-02 | Take the step IDs from the work type definition in `core/workflows/`. Use one `##` heading for each step, in the same order. |
| C-03 | Name the input, the output, and the output file of each step. Make each decision once. Use it in the later steps. |
| C-04 | Name what G1 approves, with the approved files. |
| C-05 | Name each action that leaves the machine. Require G2 for it. |
| C-06 | Find the necessary result. Split the task. Order the parts: first the part that decides or covers the most other parts. Select their lenses. Then read the detail. Read code earlier only to find the current behavior. Name each step that uses a lens. |
| C-07 | Name each step that needs a fresh context. Use a sub-agent or a new session, not a teammate of the author. |
| C-08 | Describe the work. Name a tool only if a check needs it. |
| C-09 | Cite a kernel rule by its ID. Do not repeat it. |
| C-10 | Do not teach what a model already does well. Write only the order, the checks, and the company decisions. |
| C-11 | Mark each rule that a project can replace as `default`. |
| C-12 | Use 3,500 words or fewer in a flow. `tools/check.mjs` checks the limit. |
| C-13 | Check the code, the rules, the lens decisions, and security during the work. Then run one requirement check. Run one code review only for high risk or on request. Do not say how to review. Do not repeat a check. |
| C-14 | After a change, return to the step that owns the decision. Do again only the dependent work. |
| C-15 | Write short commands. Put one idea in each sentence. |

## Shape of a flow file

```text
front matter: id, kind: flow, prefix, version, status, load: on-demand, role
# Flow: <role>
## Steps              one line for each step: ID, name, output file, gate
## <ID> <name>        the input, the steps, the output, the stop conditions
## <side flow>        findings, resync, or others
```

## Planned flows

| Flow | Main output | G1 approves | G2 covers |
| --- | --- | --- | --- |
| `test` | Test cases, test runs, bug reports | The test plan and its files | Bug reports to the tracker |
| `ba` | Requirement documents and overviews | The outline of the document | The release of the document |

Write a planned flow only if a real project needs it.
