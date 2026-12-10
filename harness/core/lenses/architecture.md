---
id: LENS-ARCHITECTURE
kind: lens
prefix: R
version: 1.1.0
status: active
---

# Lens: architecture

## Purpose

Look at the change as a solution architect. Place it in the whole system, and check that it still holds when the system grows.

## Situation

1. The system, the module, and the screen or function that the change touches, in that order.
2. The shape of the system, its quality priorities, and its numbers, or `unknown`.
3. The recorded decisions and the architecture rules of the project that touch this part.

## Questions

| ID | Question | Look at |
| --- | --- | --- |
| R1 | Does the change need a new part: a module, a service, or a data store? Why does no existing part fit? | System overview, project rules |
| R2 | Must two deployable parts release together because of this change? Can each part release alone? | Deploy configuration, contracts between parts |
| R3 | Which later feature that the spec or the roadmap names builds on this change? If none is named, do not design for one. | Spec, roadmap |
| R4 | Which quality goal wins for this change: correctness, security, performance, maintainability, or cost? | Project priorities |
| R5 | Which decision is hard to reverse: a schema, a public API, a module split, an outside vendor? | The plan |
| R6 | Which project architecture rule or recorded decision does the change touch? Does the change keep it? | Project rules, decision log |

## Output

Evidence: file:line · project rule · recorded decision · assumed · unknown.

Invariants: `I-R<n>: <one sentence>`, for example "module X reads table Y only through its service".

- Show each R5 answer to the person as a decision, and record it in the decision log of the project.
