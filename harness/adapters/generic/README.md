---
id: ADAPTER-GENERIC
kind: adapter
version: 0.5.0
status: active
load: never-at-runtime
---

# Adapter: other tools

For a tool without an adapter:

1. Add the block of `../codex/agents-md-snippet.md` to the entry file that the tool reads.
2. Copy `skills/mindforge-task/SKILL.md` into the skill folder of the tool, if it reads `SKILL.md`.
3. Run `node .mindforge/harness/bin/mf.mjs hooks` once in each clone. The git hooks then block secrets and pushes to protected branches.
4. Before a product edit, the agent runs `mf.mjs gate-check <TASK>`. Without a tool hook, this is procedure, not a block.
5. Without the human-turn hook, the person approves G1 in a terminal: `mf.mjs approve <TASK> --manual --words "<words>"`.
