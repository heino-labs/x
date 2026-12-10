---
id: SOURCE-PROMPT
kind: source
version: 0.3.1
status: active
load: on-demand
---

# Task source: prompt or file

The default source. The person gives the task in the chat, or names a file in the repository.

## Task package

1. Read the request text. If the person names a file, read the file.
2. Write the goal of `plan.md` in the words of the person, with only the scope that the request names. The baseline of `state.md` is the SHA-256 of the request file, or `chat <ISO time>`.
3. If the request has no acceptance condition, propose one. G1 covers it. If a wrong condition can make the result wrong, it is a `critical` item (dev §plan).
4. Store the request text in `.mindforge/tasks/<TASK>/request.md`. It is the spec for this task.

## Spec reading

- The spec is `request.md` and the files that it names.
- If the request names a document in a connected system, read only its released text. Write its ID and version into the baseline of `state.md`.
- Refer to a part of it by its heading or its line number.
- If the request changes, the person says so. Store the new text. The baseline changes. Go to dev §Returns.

## Findings and reports

- A finding goes to the person in the chat. Record "given to the person" in `state.md` §Findings.
- The merge request is the report. There is no other write-back.
