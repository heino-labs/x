---
id: LENS-DESIGN
kind: lens
prefix: A
version: 1.0.1
status: active
---

# Lens: design

## Purpose

Choose the algorithm, the data structure, and the object design that fit the size of the problem and the code of the project.

## Situation

1. The logic that the change adds or changes: a calculation, a rule, a state change, a search, a parser.
2. The largest input, or `unknown`.
3. The classes, interfaces, and functions that the logic uses now, with `file:line`.

## Questions

| ID | Question | Look at |
| --- | --- | --- |
| A1 | Which algorithm and data structure fit the largest input? Give the time and memory cost. | The logic, the data size |
| A2 | Does a rule with many conditions or states fit a table, a state machine, or a strategy better than nested branches? | Spec rules, branches in the code |
| A3 | Which single responsibility does each new class or function own? | New code |
| A4 | Where does the behavior vary? Does one interface hold that variation, and only that variation? | Callers, variants in the spec |
| A5 | Does each new abstraction have a reason that is true now? Valid reasons: two variants, a boundary to an outside system, a layer that a project rule names, or a test that must replace the part. Without a reason, use the concrete code. | Callers, project rules |
| A6 | Which invariant of the data must each object keep? Where does the code check it? | Constructors, validation |

## Output

Evidence: file:line · project rule · assumed · unknown.

Invariants: `I-A<n>: <one sentence>`, for example "the total is the sum of the line amounts after the discount".

- Compare the chosen algorithm with one rejected option.
- Give each invariant a test. If A1 depends on the input size, add one test at the largest input.
