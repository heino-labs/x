---
name: dispatching-parallel-agents
version: 1.0.0
description: Use when you have two or more independent problems, such as test failures in different subsystems, that agents can solve at the same time without shared files or shared state.
license: MIT
metadata:
  labels: [common]
---

# Dispatching Parallel Agents

Give each independent problem to its own agent. Run the agents at the same time.

## When to use

Use this skill when all of these are true:

- There are two or more problems.
- You can understand each problem without the others.
- The agents do not change the same files or use the same resources.

Do not use this skill when:

- The failures can have the same cause. Investigate them together first.
- You do not know yet what is broken.
- You must see the full system state to understand the problem.

## Procedure

1. Group the problems by domain. Example: file A tests the approval flow, file B tests the abort flow.
2. Write one prompt for each domain. Each prompt must have:
   - **Scope**: one test file or one subsystem.
   - **Goal**: for example, "Make these three tests pass."
   - **Context**: the error messages and test names, copied exactly.
   - **Constraints**: for example, "Do not change production code outside `src/abort/`."
   - **Output**: "Return the root cause and the list of changes."
3. Send all prompts in the same message. Separate messages run in sequence, not in parallel.
4. When the agents return, read each summary.
5. Check that no two agents changed the same code.
6. Run the full test suite.
7. Check a sample of the changes yourself. Agents can make the same error many times.

## Prompt example

```text
Fix the 3 failing tests in src/agents/tool-abort.test.ts:
1. "aborts tool with partial output" — expects 'interrupted at' in the message.
2. "handles mixed completed and aborted tools" — the fast tool aborts but must complete.
3. "tracks pendingToolCount" — expects 3 results, gets 0.

Find the root cause. Do not only increase timeouts.
If the cause is timing, replace fixed delays with waits on a condition.
Return: the root cause and the list of changed files.
```

## Common errors

| Error | Correction |
|---|---|
| "Fix all the tests." | Give one file or one subsystem to each agent. |
| "Fix the race condition." | Give the error messages and the test names. |
| No constraints | Say which code the agent must not change. |
| "Fix it." | Say what the agent must return. |
