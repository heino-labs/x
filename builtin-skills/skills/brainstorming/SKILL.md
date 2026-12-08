---
name: brainstorming
version: 1.0.0
description: Use before you build a new feature, component, or behavior change when the request does not settle what to build or why. Turns an idea into an approved design document before any code is written.
license: MIT
metadata:
  labels: [common]
---

# Brainstorming

Find out what the user wants, and why, before you build.
A design that the user approves prevents work on the wrong thing.

## Decide if you need this skill

- If the request gives all the important information, do the task. Tell the user what you did.
- If an important decision is not settled, continue with this skill.
- If the user says "just do it", stop this skill. State your important choices in one line each. Then do the task.

## Hard gate

Do not build until the user approves the design document.
"Build" includes product code, scaffolding, dependency installation, and implementation skills.
Reading and exploring are not building.

Exception: a throwaway spike that the user approved. Label it as throwaway.
To keep the spike code, the user must make a new request that passes this gate.

## Procedure

1. **Read first.** Read the files, specs, and history that the user referred to. Do not ask what the project already answers.
2. **Play back the request.** In about 200 words, say what the user wants, for whom, and why. Add what you found in the project. Add constraints, conflicts, or cheaper paths that the user possibly did not see.
3. **Ask about the why.** If the user did not give the reason, ask one open question about it. Do not give example answers.
4. **Ask one question at a time.** Ask only when the answer changes what you build. For other decisions, state your choice and your reason. The user can correct it.
5. **Lay out the approaches.** Send them in a message of their own. Give two or three real approaches. For each, give the trade-off. Recommend one and give the reason. Let the user choose.
6. **Size the work.** Tell the user if this is a small change or a project. A small change gets a short design. A project gets the full design.
7. **Write the design document.** Use `templates/spec.md`. Mark each choice that you made as "your call".
8. **Check the document.** Read it as a builder who did not see the conversation. If a subagent tool is available, ask a fresh subagent to do this. Sort each question into:
   - Answered: put the answer in the document.
   - Minor: decide it yourself. Mark it as your call.
   - User decision: ask the user. Ask all these questions in one message, most important first.
9. **Get approval.** Give the document path and the list of your calls. Wait for approval.
10. **Hand off.** After approval, use the `writing-plans` skill.

## Clarification rules

- Mark each unknown in the document as `[NEEDS CLARIFICATION: <question>]`.
- Ask about a maximum of five unknowns. Choose the unknowns with the largest effect on scope, security, or user experience.
- For other unknowns, choose a reasonable default. Write it in the Assumptions section.
- Before approval, the document must not contain `[NEEDS CLARIFICATION]`.

## Topics to cover

Use these topics as a checklist. Do not read them to the user as a list of questions.

- What the thing is, and who uses it.
- Why the user wants it now. What success looks like.
- Goals, non-goals, and anti-goals (results that are a failure even if the code works).
- What exists now. What the user tried before.
- Platform, language, and tools. If the project already uses something, use the same.

## Where the document goes

- Use the project convention if one exists (for example, OpenSpec or a `docs/` folder).
- Otherwise, use `docs/specs/YYYY-MM-DD-<topic>.md`.
- If the project has several independent parts, write one document for each part. Agree on the sequence with the user.

## Red flags

| Thought | Correct action |
|---|---|
| "I will give a menu of options first." | Ask the user to describe the need first. Options can bias the answer. |
| "I will fill in defaults." | Good. Tell the user each default. |
| "The user said 'sounds good' to the idea." | Approval applies only to what the user saw. Get approval of the written document. |
| "The spike works, so I will continue on it." | Keeping the spike is a new request. Return to the gate. |
