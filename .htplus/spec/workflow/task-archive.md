# Task Records and Archive

Applies to the wrap-up of existing tasks and worktree cleanup. Tasks, run state and personal reports are not public specs.

- Read the archive tool instructions from the configured local execution entry. Save the summary, original record and evidence links of the current single task.
- The summary states the result, repository/branch, commit or PR (if any), verification scope and unfinished items. Record uncommitted and unverified work truthfully.
- Before cleanup, save outside the worktree. Verify that the target is readable and the content is complete. On failure, keep the source record. Do not continue a cleanup that depends on a successful archive.
- Check for credentials and private data. Prefer linking a report over copying source and environment files. Archiving does not grant permission to commit, push or delete.
- Snapshot after the stable task is written. Do not overwrite a record with the same identifier but different content.
- When no tool is configured, do not assume a local command exists. State the gap and keep the original record. Do not force creation when there is no task record.

Tool paths, parameters and private archives are configured by the local workflow or execution Skill. They are not a hard dependency of the public spec.
The native archive may change state, move directories, trigger hooks or commit. Check before you run it. Do not treat it as a cross-worktree backup.
Verification observes the saved summary and the original record. Git clean does not prove that ignored task files were saved.
