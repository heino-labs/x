# Bounded Reading and Continuation

Applies to reading engineering/design specs during implementation, checking, conversation handoff and after real compaction. The spec bodies stay in the original files. Task records store only source, reason, version, progress and gaps. OpenSpec owns formal requirements/tasks. Do not create a second plan.

## Reading

The Agent selects the material that applies to this work. Read one file or component at a time. Return each page as an independent tool result. Do not merge cat output or multiple large JSON files. Do not print only a summary or hash. The executor output budget is at least 4000 tokens. Still watch for host truncation.

```sh
python3 scripts/read-context.py file .trellis/spec/frontend/index.md
```

Prefer the shared scripts entry. When an old branch has no entry, use the same-name tool in the locally synced .trellis/scripts. The default is 1800 characters and the maximum is 2400. It shortens automatically by UTF-8/JSON size. For the next page, use the same query, the returned nextOffset and payloadSha256: `--offset N --expect-sha256 HASH`. The reader rejects oversized requests and version changes. It does not shorten the rules. Each page must show the complete text and the pageSha256 at the end. When the outer layer truncates, reduce and read again. Do not rely on the related rule for implementation until you have read all of it.

## Continuation and Checking

- In an existing task, reuse the applicable file list in implement.jsonl/check.jsonl. Do not force a task to be created when none exists.
- The JSON source list is an array: `{"file":".trellis/spec/frontend/index.md","reason":"frontend entry"}`.
- After a new conversation or compaction, first read the task progress and list. Then fetch the necessary current bodies of the current dependencies again. When sources change or the task scope changes, adjust the list and the affected acceptance. Do not copy old "already read" conclusions.
- A read-only task needs no list. Use `python3 scripts/read-context.py check --source PATH`. By default it locates only the current CODEX_THREAD_ID log. With functions.exec, output one page at a time. When a loop is needed, return each page immediately with `notify(r.output)`. Do not accumulate multiple large results and then output them as text.
- When a readable Codex raw log exists, the Agent runs `python3 scripts/read-context.py check SOURCE_LIST --transcript SESSION_JSONL`. Check only the current bodies or complete segments that tools actually returned. By default it excludes records before the last compacted point. Use `--after-line N` to further limit the check phase. Source changes, missing segments, tampering or an empty list do not pass. After you read the missing items, check again. If a topic declares `## Required Context`, the checker automatically expands the local full-file links in that section and checks the bodies, with loop deduplication. It does not recurse into all reference links. Whether the list itself is correct still needs review.
- The tool proves only that the log shows the bodies. It does not prove understanding, compliance, or that the host prohibits writing. If the log is unreadable, keep "delivery not verified". Read page by page and report. Do not change trust. Do not use another thread or checker output as new body text.

Task start, resumption and checking use the same set of applicable rules. A successful source check does not equal comprehension of the body. Full-text delivery does not equal an implementation pass. Record actual tests and browser acceptance separately.
