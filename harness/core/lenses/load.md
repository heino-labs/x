---
id: LENS-LOAD
kind: lens
prefix: L
version: 1.1.0
status: active
---

# Lens: load

## Purpose

Find the cost of the change on a path that runs often or on a lot of data, against the numbers of the project.

## Situation

1. The path: the entry point, the work for each request or each item, and the data that it reads.
2. The numbers: the load and the data size from the task, the README, the deploy configuration, or the job schedules. If none exist, write `unknown`.

## Questions

| ID | Question | Look at |
| --- | --- | --- |
| L1 | What work runs for each request or each item? How does it grow with the input size? | The code |
| L2 | How many queries or outside calls run for each request? Does one run inside a loop? | Data access, ORM calls |
| L3 | What is the largest input on this path? | Limits in the code, stored data |
| L4 | How much memory or payload does one request use at the largest input? | Response shapes, lists that load all rows |
| L5 | If the numbers are known: at ten times the numbers, which part fails first? Use it as the break condition. | L1 to L4 |
| L6 | Does the change add an operating cost: a job, a new service, more storage? | Deploy configuration |

## Output

Evidence: file:line · project numbers · assumed · unknown.

Show each rough count as a product: `<rows> × <calls> = <total>`.

Invariants: `I-L<n>: <one sentence with a number>`, for example "one request runs a fixed number of queries for any input size".

- Put a limit, a page size, or a batch in the plan for each answer that grows without a limit.
- Give each invariant a test or a query count check. If the numbers are known, test at the largest input.
