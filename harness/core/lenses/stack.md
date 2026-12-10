---
id: LENS-STACK
kind: lens
prefix: S
version: 1.0.0
status: active
---

# Lens: stack

## Purpose

Use the language and the libraries of the project the way that their installed version works, and the way that the project already uses them.

## Situation

1. The language, the framework, and each library that the change uses, with the exact installed version.
2. The project skill or the stack guide for this stack, if the project has one.

## Questions

| ID | Question | Look at |
| --- | --- | --- |
| S1 | Which installed version does each part use? | Lock file, package manifest |
| S2 | Does a decision use an API whose behavior differs between versions? | The installed source or types first, then the docs for that version on an allowed host |
| S3 | How does the project already do this with this stack? The project idiom wins over a general idiom. | Existing code, project rules |
| S4 | Do the project rules allow each new library? Is it maintained, and does the lock file pin it? If the rules are silent, ask the person. | Project rules, lock file |
| S5 | Which known trap of this API applies here? Name the source. If you have no source, write `unverified`. | Docs, issues |
| S6 | Does an official generator or CLI of the stack create this code? Use it, and write by hand only what it does not create. | Stack docs, project rules |

## Output

Evidence: file:line · lock file · docs link · unverified.

Invariants: none.

- Use S1 to S4 to choose between existing code, the platform, and an installed library.
- Give each brief for code the stack decisions for its files.
