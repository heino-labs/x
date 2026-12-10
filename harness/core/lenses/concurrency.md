---
id: LENS-CONCURRENCY
kind: lens
prefix: C
version: 1.1.0
status: active
---

# Lens: concurrency

## Purpose

Find what breaks when two actors act at the same time, or when one action runs twice. Goal: no lost write and no double effect.

## Situation

1. Each actor that writes: a request handler, a worker, a scheduled job, a person who retries, an outside system.
2. The shared state: the record, the key, the file, or the message that two actors can touch.
3. The order of events for one normal run, as a numbered list.

## Questions

| ID | Question | Look at |
| --- | --- | --- |
| C1 | Which writes can run at the same time on the same record or key? Can two transactions lock rows in the opposite order? | Handlers, jobs, consumers |
| C2 | Can the same request or message arrive twice? What stops a second effect? | Retries, at-least-once delivery, double submit |
| C3 | A step fails after a side effect, such as an outside call, a message, or a mail. What state stays? Does a retry repeat the effect? How does a person find the failed item and run only that item again? | Error paths, transaction scope, job records |
| C4 | What order does the code assume? What breaks if two events arrive in the other order? | Queues, callbacks, timestamps |
| C5 | Can one real event enter twice through different requests, such as one payment entered twice or one file imported again? Which business key finds the second entry? | Spec rules, unique keys, import paths |
| C6 | Which invariant must hold for every order of events? | Spec rules |

## Output

Evidence: file:line · project rule · assumed · unknown.

Invariants: `I-C<n>: <one sentence>` for each C6 answer.

- Choose one mechanism for each invariant: a lock, an idempotency key, or a unique constraint.
- Give each invariant a test that runs the overlap or the repeat.
