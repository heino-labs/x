#!/usr/bin/env node
// SessionStart hook for Claude Code and Codex CLI.
// It names the task of the current branch and the files to read again.
// It gives the lens index in each new context of an Op. A resume keeps the context and gets none.
// A task of the runtime gets the lenses from `mf.mjs next` in the step plan, so it gets no index here.
// It always exits 0, so a hook failure never blocks a session.

import { existsSync } from "node:fs";
import { join } from "node:path";
import {
    currentBranch, hasProject, lensIndex, listTasks, projectRoot, readInput, readTask, stateValue, taskAnchor, taskBranch, taskEnded, taskOfBranch,
} from "./lib.mjs";

const MAX_OPEN_TASKS = 5;

const input = readInput();
const root = projectRoot(input);
if (!hasProject(root)) process.exit(0);

const cwd = input?.cwd ?? root;
const code = taskOfBranch(currentBranch(cwd), root, cwd);
const here = code ? readTask(root, code) : null;
const open = listTasks(root).filter((t) => !taskEnded(t) && t.task !== code);

const lines = [];
const inTask = here?.stateText && !taskEnded(here);
if (inTask) lines.push(...taskAnchor(here, input?.source ?? "start"));
if (input?.source !== "resume" && !(inTask && existsSync(join(here.dir, "process.json")))) lines.push(...lensIndex(root));
if (open.length > 0) {
    lines.push("Open tasks on other branches. Check out the branch of a task to continue it:");
    lines.push(...open.slice(0, MAX_OPEN_TASKS).map((t) => `- ${t.task} on ${taskBranch(root, t.task)}: stage ${stateValue(t.stateText, "stage") ?? "—"}`));
    if (open.length > MAX_OPEN_TASKS) lines.push(`- ${open.length - MAX_OPEN_TASKS} more: run node .mindforge/harness/bin/mf.mjs status`);
}
if (lines.length === 0) process.exit(0);
process.stdout.write(JSON.stringify({ hookSpecificOutput: { hookEventName: "SessionStart", additionalContext: lines.join("\n") } }));
