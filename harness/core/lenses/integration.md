---
id: LENS-INTEGRATION
kind: lens
prefix: E
version: 1.0.0
status: active
---

# Lens: integration

## Purpose

Keep the data correct when the change sends data to, or takes data from, a system that the team does not control.

## Situation

1. Each outside system, the direction of the data, and the transport: an API, a file, a queue, or a webhook.
2. The owner of each value that crosses the boundary.
3. The contract: its document, its version, and who can change it.

## Questions

| ID | Question | Look at |
| --- | --- | --- |
| E1 | Which side owns each value? If both sides change a value, which side wins? | Spec, contract |
| E2 | Which timeout applies to each call? After a timeout, how does the code find out if the other side did the work? | Client configuration, status calls |
| E3 | Which errors does the code retry, how many times, and with which wait? Which errors stop at once? | Retry configuration, error handling |
| E4 | If the two sides do not agree, what finds the difference, and who repairs it? | Jobs, reports, logs |
| E5 | If one side changes the contract, which consumer breaks, and what shows it? | Contract, consumers, contract tests |
| E6 | What do the user and the job do while the other side is down? | Error paths, queues |

## Output

Evidence: file:line · contract · project rule · assumed · unknown.

Invariants: `I-E<n>: <one sentence>`, for example "a record is marked sent only after the other side confirms it".

- Concurrency owns the repeat of one call. This lens owns the boundary to the other system.
- Give each invariant a test with a fake of the other side that fails, times out, or answers late.
