#!/usr/bin/env node
// Sub-agent start hook. Use it as a SubagentStart hook (Claude Code).
// The context of SessionStart does not reach a sub-agent. This hook gives each sub-agent its limits.
// It gives no lens, kernel, or state.md, so that a review keeps its own method and a fresh context (C-07).
// It always exits 0.

import { currentBranch, projectRoot, readInput, readTask, taskEnded, taskOfBranch } from "./lib.mjs";

const input = readInput();
const root = projectRoot(input);
const code = taskOfBranch(currentBranch(input?.cwd ?? root), root, input?.cwd ?? root);
const t = code ? readTask(root, code) : null;
if (!t?.stateText || taskEnded(t.stateText)) process.exit(0);

const text = `Task ${t.task}. You are a sub-agent. Follow your brief, and return your result to the main session. Do not ask for a gate. Do not write state.md.`;
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SubagentStart", additionalContext: text } }));
