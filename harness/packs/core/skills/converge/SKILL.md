---
name: converge
description: Compare the built code with each requirement, scenario, and decision of the task change. Read-only. Use in the step accept, in a fresh context.
---

# Converge


Read `plan.md`, and `proposal.md`, `specs/`, `tasks.md` if they exist, the task diff, and the check results.

1. List each requirement, scenario, and decision. For a REMOVED requirement, check that the old behavior is gone.
2. For each item, find the code and the test, with `file:line`. For a REMOVED item, search for the old behavior. It must be gone.
3. Sort each gap:

   | Gap | Meaning | Severity |
   | --- | --- | --- |
   | missing | No code does it. | CRITICAL |
   | contradicts | The code does the opposite of a scenario or a decision. | CRITICAL |
   | partial | The code exists, but a scenario or an edge case fails. | HIGH |
   | unrequested | The code does something that no item asks for. | MEDIUM |

4. A ticked task, a commit message, or a claim is not proof. A test proves a scenario only if it fails without the code.
5. If you cannot check an item, write `not verified` and the reason. Do not count it as done.
6. Write `evidence/accept.md` as one table. `mf.mjs done <TASK> accept` reads it. Then give the counts.

   | Item | Result | Evidence | Fix |
   | --- | --- | --- | --- |
   | Requirement: <name> | DONE \| missing \| contradicts \| partial \| unrequested \| not verified | `file:line`, test | <fix or reason> |

   Use the requirement name of `specs/` in the Item cell. `done` refuses a `missing`, `contradicts`, or `partial` row.
