---
id: LENS-DATA-CHANGE
kind: lens
prefix: M
version: 1.0.0
status: active
---

# Lens: data-change

## Purpose

Find what a change to stored data or its shape does to existing data, to other readers, and to the release.

## Situation

1. The data that changes: the table, the column, the file, the cache key, or the message shape.
2. The owner of that data, each writer, and each reader.
3. The amount of existing data, or `unknown`.

## Questions

| ID | Question | Look at |
| --- | --- | --- |
| M1 | Does the task allow this change to the shape or the data? If the spec is silent, ask the person before you plan it. | Spec, task intent |
| M2 | What happens to the existing rows or files: a default, a backfill, a null, or a removal? | Schema, migrations, stored data |
| M3 | Do old code with the new shape, and new code with the old shape, both work during the release? | Deploy order |
| M4 | Can you reverse the change? Which data is lost if you reverse it? Ask the person before an irreversible step. | The migration and its down step |
| M5 | Who else reads or copies this data: another service, a report, an export, a cache, a search index, a log? For personal data, which copy stays after a delete? | Imports, queries |
| M6 | Which index serves each new or changed query? How long does the change lock or load the data store at the current data size? | Indexes, table sizes |

## Output

Evidence: file:line · project rule · assumed · unknown.

Invariants: `I-M<n>: <one sentence>`, for example "no row loses a value" or "old readers still parse the record".

- A data change is at least risk MEDIUM. A change that loses data or locks a large table is HIGH.
- If one step is not safe, use more steps, for example add, copy, then remove.
- Give each invariant a migration test or a check.
