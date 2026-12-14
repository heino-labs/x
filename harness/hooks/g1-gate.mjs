#!/usr/bin/env node
// G1 gate (K-03, K-04). Use it as a PreToolUse hook on file edit tools.
// Tools: Claude Code (Edit, Write, NotebookEdit), Codex CLI (apply_patch).
// Exit 0 allows the edit. Exit 2 blocks it, and the tool shows stderr to the agent.
//
// The branch of the edited file names the task: `task/<TASK>`, or a branch that `mf start` bound.
// On the branch of an open task, the edit needs G1 and an approved path.
// On any other branch, the hook allows the edit. The session does not run a task there.
// Edits in `.mindforge/tasks/` and `.mindforge/custom/memory/` stay allowed, because the steps before G1 write there.
// G1 binds the plan files by their hash, so an edit there after G1 blocks the next product edit (K-04).
// In `.mindforge/tasks/`, the hook blocks a hand-written `g1` line and any write to `human-turn` (K-03).

import { existsSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import {
    g1Lines,
    g1Problems,
    gitInfo,
    isInside,
    listTasks,
    matchesEntry,
    projectRoot,
    readApprovedFiles,
    readInput,
    readRepositoryRows,
    readTask,
    taskEnded,
    taskOfBranch,
} from "./lib.mjs";

function block(message) {
    process.stderr.write(`${message}\n`);
    process.exit(2);
}

function scopeProblem(t, git, root) {
    const entries = readApprovedFiles(readFileSync(join(t.dir, "plan.md"), "utf8"));
    const repo = readRepositoryRows(root).find((r) => r.path === git.mainRoot)?.name;
    const where = `${repo ?? "<repository not in the manifest repositories>"}/${git.relPath}`;
    if (repo && entries.some((e) => e.repo === repo && matchesEntry(git.relPath, e.pattern))) return null;
    return `G1 gate (K-04): ${where} is not in plan.md §Approved files of ${t.task}. Stop. Show the person the change, and ask for G1 again.`;
}

/** The text that an edit tool writes: Edit, MultiEdit, Write, or the added lines of a patch. */
function newText(tool) {
    const parts = [tool.new_string, tool.content, ...(tool.edits ?? []).map((e) => e.new_string)];
    const patch = tool.patch ?? tool.patchText ?? tool.command;
    if (typeof patch === "string") parts.push(patch.split("\n").filter((l) => l.startsWith("+")).map((l) => l.slice(1)).join("\n"));
    return parts.filter((p) => typeof p === "string").join("\n");
}

/**
 * Task files stay open for the steps before G1, with two exceptions (K-03).
 * Only the human-turn hook writes `human-turn`. Only `mf.mjs approve` writes an approved `g1` line.
 */
function recordProblem(target, input) {
    if (basename(target) === "human-turn") return "G1 gate (K-03): only the human-turn hook writes this file.";
    if (["trail.jsonl", "process.json"].includes(basename(target))) return "G1 gate: only mf.mjs writes this file. Use start, done, or return.";
    if (basename(target) !== "state.md") return null;
    const before = new Set(g1Lines(existsSync(target) ? readFileSync(target, "utf8") : ""));
    if (g1Lines(newText(input.tool_input ?? {})).some((line) => !before.has(line))) {
        return "G1 gate (K-03): do not write the g1 line by hand. Ask the person, then run node .mindforge/harness/bin/mf.mjs approve <TASK>.";
    }
    return null;
}

/** The decision for one file. Returns a problem text, or null to allow. */
function fileProblem(filePath, input, root) {
    const target = resolve(input.cwd ?? root, filePath);
    const mindforge = join(root, ".mindforge");
    if (isInside(target, join(mindforge, "tasks"))) return recordProblem(target, input);
    if (isInside(target, join(mindforge, "custom", "memory"))) return null;

    const git = gitInfo(target);
    const code = taskOfBranch(git?.branch, root, git?.top);
    if (!code) return null;
    const t = readTask(root, code);
    if (!t.stateText || taskEnded(t.stateText)) return null;

    if (isInside(target, join(mindforge, "harness")) || target === join(mindforge, "project.json")) return `G1 gate (K-20): ${code} is a task. Do not change the harness or the manifest in a task. Propose the change in mr.md.`;
    const problems = g1Problems(t);
    if (problems.length > 0) return problems.map((p) => `G1 gate (${p.replace(": ", "): ")}`).join("\n");
    return scopeProblem(t, git, root);
}

const input = readInput();
const root = projectRoot(input);
const open = listTasks(root).filter((t) => !taskEnded(t.stateText));

// If the input cannot be read while a task is open, the hook cannot prove that the edit is safe.
if (!input) {
    if (open.length > 0) block("G1 gate: the hook input cannot be read. The edit is blocked while a task is open.");
    process.exit(0);
}
const filePaths = input.tool_input?.file_paths ?? [];
if (open.length > 0 && filePaths.length === 0 && /patch/i.test(input.tool_name ?? "")) {
    block("G1 gate: the hook cannot read the files of this patch. The edit is blocked while a task is open.");
}
for (const filePath of filePaths) {
    const problem = fileProblem(filePath, input, root);
    if (problem) block(problem);
}
process.exit(0);
