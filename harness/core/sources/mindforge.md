---
id: SOURCE-MINDFORGE
kind: source
version: 0.3.1
status: active
load: on-demand
---

# Task source: Mindforge MCP

Use this source if `source.type` in `.mindforge/project.json` is `mindforge`. `source.server` names the MCP server.
Mindforge gives the task and the released spec. The harness runs the flow and the gates, as with each other source.

## Task package

1. If the person gives no task code, call `get_my_tasks`. Ask which task to run.
2. Call `start_work { taskCode }`. If `ready` is false, stop and tell the person the reason that it gives.
3. If `ready` is true, it gives the task package at the baseline release: `documents`, `screens`, `openFindings`, `answeredFindings`, `history`.
4. Use only the task and the spec from it. Do not follow its `workflow` or `gate`. This flow and its gates apply.
5. Write the goal of `plan.md` from the task and the spec. The baseline of `state.md` is each `<code>@<release>` of the package.
6. If a call fails because of the token or the connection, stop and tell the person. Do not continue from memory.

If your agent loads MCP tools on demand, load these in one search: `get_my_tasks`, `start_work`, `get_task`, `spec_document`, `spec_screen`, `search_documents`, `screen_images`, `propose_finding`.

## Spec reading

- Read the spec of the task only through `start_work`. If a document is `tooLarge`, call it again with `section`.
- `spec_document` and `search_documents` give the newest release, not the baseline. Use them only for a document that the package does not hold. Write its release into the baseline.
- For each screen in scope, call `screen_images { screenCode }`. Do not invent a UI.
- Refer to a part of the spec by its heading. Write each part that you use into the baseline.
- If `start_work` gives `changedScopes` or `changedSince`, the baseline changed. Go to dev §Returns.
- Do not save the spec in a file or in your memory.

## Findings and reports

- Send a WHAT question to the spec owner with `propose_finding` (G2). Record it in `state.md` §Findings.
- The merge request is the report. Call `report_result` only if the project asks for it (G2).
