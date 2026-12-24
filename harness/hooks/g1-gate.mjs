#!/usr/bin/env node
// G1 gate (K-03, K-04) as a PreToolUse hook on file edit tools.
// Tools: Claude Code (Edit, Write, NotebookEdit) and Codex CLI (apply_patch).
// Exit 0 allows the edit. Exit 2 blocks it and shows stderr to the agent.
//
// The branch of the edited file names the task: `task/<TASK>`, or a branch that `mf start` bound.
// On an open task branch, the edit needs G1 and an approved path. Other branches are allowed.
// Edits in `.mindforge/tasks/` and `.mindforge/custom/memory/` are allowed, because earlier steps write there.
// G1 hashes the plan files, so an edit there after G1 blocks the next product edit (K-04).
// In `.mindforge/tasks/`, a hand-written `g1` line and any write to `human-turn` are blocked (K-03).

import { existsSync, readFileSync } from "node:fs";
import { basename, join, resolve } from "node:path";
import {
    g1Approval,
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
    startedProblem,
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

/** Text written by an edit tool: Edit, MultiEdit, Write, or the added lines of a patch. */
function newText(tool) {
    const parts = [tool.new_string, tool.content, ...(tool.edits ?? []).map((e) => e.new_string)];
    const patch = tool.patch ?? tool.patchText ?? tool.command;
    if (typeof patch === "string") parts.push(patch.split("\n").filter((l) => l.startsWith("+")).map((l) => l.slice(1)).join("\n"));
    return parts.filter((p) => typeof p === "string").join("\n");
}

/** The text of a file after Edit, MultiEdit, or Write. A patch gives null, because its added lines are full lines. */
function textAfter(before, tool) {
    if (typeof tool.content === "string") return tool.content;
    const edits = tool.edits ?? (typeof tool.new_string === "string" ? [tool] : null);
    if (!edits) return null;
    return edits.reduce((text, e) => {
        const [from, to] = [e.old_string ?? "", e.new_string ?? ""];
        return e.replace_all && from ? text.split(from).join(to) : text.replace(from, () => to);
    }, before);
}

/**
 * The problem with a write to a task file, or null (K-03).
 * Only the human-turn hook writes `human-turn`, and only `mf.mjs approve` writes an approved `g1` line.
 */
function recordProblem(target, input) {
    if (basename(target) === "human-turn") return "G1 gate (K-03): only the human-turn hook writes this file.";
    if (["trail.jsonl", "process.json"].includes(basename(target))) return "G1 gate: only mf.mjs writes this file. Use start, done, or return.";
    if (basename(target) !== "state.md") return null;
    const text = existsSync(target) ? readFileSync(target, "utf8") : "";
    const before = new Set(g1Lines(text));
    // An edit can change only a part of the line, so read the approval from the file as it will be.
    const after = textAfter(text, input.tool_input ?? {});
    const approval = after === null ? null : g1Approval(after);
    const old = g1Approval(text);
    const changed = approval && (approval.hash !== old?.hash || approval.time !== old?.time);
    if (changed || g1Lines(`${newText(input.tool_input ?? {})}\n${after ?? ""}`).some((line) => !before.has(line))) {
        return "G1 gate (K-03): do not write the g1 line by hand. Ask the person, then run node .mindforge/harness/bin/mf.mjs approve <TASK>.";
    }
    return null;
}

function fileProblem(filePath, input, root) {
    const target = resolve(input.cwd ?? root, filePath);
    const mindforge = join(root, ".mindforge");
    if (isInside(target, join(mindforge, "tasks"))) return recordProblem(target, input);
    if (isInside(target, join(mindforge, "custom", "memory"))) return null;

    const git = gitInfo(target);
    const code = taskOfBranch(git?.branch, root, git?.top);
    if (!code) return null;
    const t = readTask(root, code);
    if (taskEnded(t)) return null;
    if (!t.stateText) {
        const started = startedProblem(t);
        return started ? `G1 gate (${started.replace(": ", "): ")}` : null;
    }

    if (isInside(target, join(mindforge, "harness")) || target === join(mindforge, "project.json")) return `G1 gate (K-20): ${code} is a task. Do not change the harness or the manifest in a task. Propose the change in mr.md.`;
    const problems = g1Problems(t);
    if (problems.length > 0) return problems.map((p) => `G1 gate (${p.replace(": ", "): ")}`).join("\n");
    return scopeProblem(t, git, root);
}

const input = readInput();
const root = projectRoot(input);
const open = listTasks(root).filter((t) => !taskEnded(t));

// Without input, the hook cannot prove a safe edit while a task is open.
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
