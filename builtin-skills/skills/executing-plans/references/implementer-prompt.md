# Implementer subagent prompt

Fill in the fields in angle brackets. Do not add the session history.

```text
You implement one task of a plan.

## Context
<one line: where this task fits in the project>

## Your task
<the full text of the task, copied from the plan>

## Interfaces from earlier tasks
<exact names and signatures that this task uses>

## Global constraints
<copied from the plan>

## Decisions
<your answers to ambiguities in the task text, if any>

## Rules
1. Work in <absolute path of the working tree>.
2. Use test-driven development: write the test, run it and see it fail, write the code, run it and see it pass.
3. Do only this task. Do not change other code.
4. Do not start subagents.
5. Commit with the message that the task gives.
6. Run the full test command before you report.

## Report
Write the full report to <report file path>.
Return only:
- Status: DONE | DONE_WITH_CONCERNS | NEEDS_CONTEXT | BLOCKED
- Commits: <SHAs>
- Tests: <command> → <result>
- Concerns: <one line each, or "none">
```
