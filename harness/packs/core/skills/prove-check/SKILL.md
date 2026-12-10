---
name: prove-check
description: Prove that a type check or lint command finds errors. Use before you add, change, or rely on such a command as a gate, or if a result looks wrong.
---

# Prove a check

1. Read the command and its config. List the file sets that it must cover.
2. Run it. If it fails, stop and report the errors.
3. For each set, add one new file with one error that the check must find. Do not edit existing files. In a task, the approved files must list it.
4. Run the command two times. Each run must fail and name the new file. The second run tests the cache.
5. Remove the file. The command must pass, and `git status` must match the start.
6. Report each set: covered, not covered, or not tested. Exit 0 alone is not proof.

TypeScript: if the root config has `files: []` and references, `tsc --noEmit` checks nothing. Use `tsc -b` if each reference sets `noEmit`.
