#!/usr/bin/env node
// UserPromptSubmit hook for Claude Code and Codex CLI.
// It stores the last message of the person for the task of the current branch in `.mindforge/tasks/<TASK>/human-turn`.
// `mf.mjs approve` writes G1 only from these words, so the agent cannot approve its own plan (K-03).
// The hook proves that a prompt came in, not who typed it. It always exits 0.

import { existsSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { currentBranch, projectRoot, readInput, readTask, taskEnded, taskOfBranch } from "./lib.mjs";

const input = readInput();
const prompt = typeof input?.prompt === "string" ? input.prompt : null;
if (!prompt) process.exit(0);
const root = projectRoot(input);
const code = taskOfBranch(currentBranch(input.cwd ?? root), root, input.cwd ?? root);
const t = code ? readTask(root, code) : null;
if (!t?.stateText || taskEnded(t.stateText) || !existsSync(t.dir)) process.exit(0);
try {
    writeFileSync(join(t.dir, "human-turn"), `${JSON.stringify({ time: new Date().toISOString(), prompt: prompt.slice(0, 4000) })}\n`);
} catch {
    // A failed write only means that `approve` asks for a new answer.
}
process.exit(0);
