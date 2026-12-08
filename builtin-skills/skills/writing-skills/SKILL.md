---
name: writing-skills
version: 1.0.0
description: Use when you create a new agent skill, change an existing skill, or check that a skill changes agent behavior before you publish it. Applies test-first authoring, discovery-focused descriptions, and Simplified Technical English.
license: MIT
metadata:
  labels: [common]
---

# Writing Skills

Writing a skill is test-driven development for instructions.
If you did not see an agent fail without the skill, you do not know what the skill must teach.

## When to write a skill

Write a skill for:

- A technique that was not obvious and that you will use again.
- A pattern that applies to many projects.

Do not write a skill for:

- A solution to one problem.
- A practice that the model already knows well.
- A rule of one project. Put it in the instructions of that project (`AGENTS.md`).
- A rule that a tool can enforce. Write a lint, a type, or a test.

## Package format

```text
<skill-name>/
  SKILL.md        # required
  references/     # long reference text, loaded on demand
  templates/      # files that the agent fills in
  scripts/        # tools that the agent runs
```

`SKILL.md` frontmatter:

```yaml
---
name: <skill-name>        # lowercase kebab-case, same as the folder name
version: 1.0.0            # increase on each change
description: Use when <trigger conditions>. <What the skill gives, in one sentence.>
metadata:
  labels: [common]        # labels that the registry knows
---
```

Rules:

- The folder name and `name` are the same.
- Increase `version` on each change. The registry does not overwrite a published version.
- Put a `LICENSE` file in each skill that you copied or adapted from a third party.
- Call scripts through their interpreter: `bash scripts/tool.sh`, not `scripts/tool.sh`.

## Description

The agent reads only the description to decide if it loads the skill.

- Start with "Use when". Give the trigger conditions: tasks, symptoms, error messages, tool names.
- Do not summarize the procedure. An agent that reads a summary follows the summary and does not read the skill.
- Keep it to one or two sentences.

## Body

Write in Simplified Technical English (see the `simplified-technical-english` skill).

- Start with the core rule in one or two sentences.
- Use numbered steps for a procedure.
- Use tables for decisions and for "do not write / write" pairs.
- Give one good example. Do not give the same example in several languages.
- Keep `SKILL.md` short. Move text longer than about 100 lines to `references/`.
- Refer to another skill by its name: "use the `code-review-workflow` skill".

## Match the form to the failure

| Failure without the skill | Correct form |
|---|---|
| The agent knows the rule but breaks it under pressure | A strict rule, a table of excuses with answers, and a list of stop signals |
| The output has the wrong shape | A template or a contract that lists the parts in sequence |
| The output does not have a necessary part | A required field in the template |
| The behavior depends on a condition | A rule with an observable condition: "If the file exists, …" |

Do not add "unless it matters" clauses. They make the rule weak.

## Test cycle

1. **Red**: Give a realistic task to a fresh agent without the skill. Record what it does and the exact excuses it gives.
2. **Green**: Write the minimum skill that corrects those failures. Run the same task with the skill. The agent must comply.
3. **Refactor**: Find new excuses. Add an answer for each. Test again.

For discipline rules, add pressure to the test task: time pressure, work already done, an instruction from an authority.
Run each variant five times or more. One sample is not evidence.
Always include a control run without the skill. If the control does not fail, the skill is not necessary.

## Checklist

- [ ] A baseline run without the skill showed the failure.
- [ ] The folder name and `name` are the same. `version` is set.
- [ ] The description starts with "Use when" and does not summarize the procedure.
- [ ] The body uses short, active sentences with one instruction each.
- [ ] A run with the skill showed the correct behavior.
- [ ] The labels exist in the registry.
