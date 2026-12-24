---
id: LENS-BOUNDARY
kind: lens
prefix: B
version: 1.1.1
status: active
---

# Lens: boundary

## Purpose

Put the logic in the module that owns it, with dependencies in the direction that the project sets.

## Situation

1. The module that owns the behavior now, with evidence: a project rule or the code.
2. Each module that the change touches, and the direction of each dependency between them.
3. The layers of the project that the change crosses.

## Questions

| ID | Question | Look at |
| --- | --- | --- |
| B1 | Which module owns this behavior? | Project rules first, then the code |
| B2 | Does a new import go against the direction that the project rules set? | Imports of each changed file |
| B3 | Does each piece of logic land in the layer that the project rules name for it? | Project rules by path |
| B4 | Does a helper, a service, or a component already do this? Does the change copy a rule that another module has? | Code search for the same rule |
| B5 | Does the change add or change a surface that other modules use: an export, an endpoint, an event? Do the current callers still work? | Exports, routes, callers of each changed surface |

## Output

Evidence: file:line · project rule · assumed · unknown.

Invariants: `I-B<n>: <one sentence>`, for example "module X does not import module Y".

- Put each changed file in the module that B1 names.
- If the project has an architecture check command, it checks the invariants.
