---
name: explain-codebase
version: 1.0.0
description: Use when someone asks how a part of the code works, wants a walkthrough before a change, or asks where new code must go, which module owns something, or which layer is correct. Explains architecture, runtime flow, and ownership.
license: MIT
metadata:
  labels: [common]
---

# Explain Codebase

Answer "how does X work?" with an explanation that gives the reader a correct mental model.

## Procedure

1. If the scope is not clear, state your interpretation. Start. The user can redirect you.
2. Explore the code with read-only access. If a subagent tool is available, give the exploration to one read-only subagent. This keeps your context small.
3. Write the explanation for a senior engineer who does not know this area.
4. Give the explanation to the user. Change it only for clarity or for context from the conversation.

## Subagent brief

```text
Explain <question> for a senior engineer who does not know this part of the codebase.
After reading, the engineer must be able to start work in this area.
You have read-only access. Do not change files.
Cover: the entry points, the main components and their responsibilities, the runtime flow,
the data and its owners, the boundaries between layers, and the places where a change usually goes.
Give file paths with line numbers for each claim.
```

## Content of the explanation

1. **Summary**: two or three sentences.
2. **Components**: each component, its responsibility, and its file path.
3. **Flow**: the sequence of calls for the main use case, from the entry point to the result.
4. **Ownership**: which module owns which data and which decision.
5. **Where to change**: for a placement question, the correct module and layer, with the reason.
6. **Surprises**: behavior that a new reader does not expect.

## Rules

- Give a file path and a line number for each claim.
- Separate facts that you read in the code from conclusions that you made.
- If the documentation and the code disagree, say so. The code shows the current behavior.
- For the reason why the code exists (history, decisions), read `git log` and `git blame`. Say that this is history, not current behavior.
