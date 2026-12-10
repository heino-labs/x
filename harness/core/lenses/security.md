---
id: LENS-SECURITY
kind: lens
prefix: X
version: 1.0.0
status: active
---

# Lens: security

## Purpose

Make the server enforce every rule, and keep each piece of data away from a caller who must not see it. Use this lens for every change.

## Situation

1. Each entry point that the change adds or touches, and who can call it.
2. Each input that crosses a trust boundary: a request, a file, a message, an outside response.
3. The data with a protection need: secrets, personal data, money, access rights.

## Questions

| ID | Question | Look at |
| --- | --- | --- |
| X1 | Who can call this? Where does the server check that right? | Entry points, permission code |
| X2 | Does the server check every input, or does it trust the client? | Handlers, schemas |
| X3 | Does a response, a log, or an error message hold a secret or data that the caller must not see? | Response shapes, logs, configuration |
| X4 | Does an input reach a query, a shell command, a file path, or HTML without safe handling? | Data flow from input to use |
| X5 | Does an outside call or an upload have a size limit, a type check, and a fixed target host? | Client configuration, upload code |
| X6 | If the change touches none of the situation items, which fact shows that? | The diff, the entry points |

## Output

Evidence: file:line · project rule · assumed · unknown.

Invariants: `I-X<n>: <one sentence>`, for example "only the owner of the record can change it".

- A rule that only the client enforces is a defect. Move it to the server.
- Test each invariant with a caller who has less trust.
