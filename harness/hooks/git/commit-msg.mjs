#!/usr/bin/env node
// Git commit-msg hook. On a task branch (`task/<TASK>`, or a branch that `mf start` bound), it adds `Task: <TASK>` when the message has none.
// The trailer links each commit to its task. Other branches stay unchanged.
// With a valid G1, it also sets `Plan: <hash>`. Pre-commit passed first, so CI reads the trailer as the G1 proof.
// After `mf escalate`, it also sets `Escalated-from: <Op branch>`, so CI accepts the Op commits before it.

import { execFileSync } from "node:child_process";
import { readFileSync, writeFileSync } from "node:fs";
import { currentBranch, escalatedFromKey, findRoot, g1Approval, g1Problems, readTask, taskEnded, taskOfBranch } from "../lib.mjs";

const file = process.argv[2];
const root = findRoot(process.cwd());
const code = taskOfBranch(currentBranch(process.cwd()), root, process.cwd());
if (!file || !code) process.exit(0);

const trailer = `Task: ${code}`;
const strayLine = new RegExp(`\\n+${trailer}[ \\t]*(?=\\n\\n|\\n*$)`, "g");
const base = ["interpret-trailers", "--no-divider", "--where", "end", "--if-missing", "add"];

/** The plan hash of a valid G1 of the local task, or null. */
function planOf() {
    const t = root ? readTask(root, code) : null;
    if (!t?.stateText || taskEnded(t.stateText) || g1Problems(t).length > 0) return null;
    return g1Approval(t.stateText)?.hash ?? null;
}

/** The Op branch that `mf escalate` recorded, or null. */
function escalatedFrom() {
    try {
        return execFileSync("git", ["config", "--get", escalatedFromKey(`task/${code}`)], { encoding: "utf8" }).trim() || null;
    } catch {
        return null;
    }
}

try {
    let text = execFileSync("git", [...base, "--if-exists", "addIfDifferent", "--trailer", trailer], { input: readFileSync(file, "utf8").replace(strayLine, ""), encoding: "utf8" });
    const plan = planOf();
    if (plan) text = execFileSync("git", [...base, "--if-exists", "replace", "--trailer", `Plan: ${plan}`], { input: text, encoding: "utf8" });
    const from = escalatedFrom();
    if (from) text = execFileSync("git", [...base, "--if-exists", "replace", "--trailer", `Escalated-from: ${from}`], { input: text, encoding: "utf8" });
    writeFileSync(file, text);
} catch (error) {
    // A missing trailer must not stop a commit. CI refuses a product commit without Plan.
    process.stderr.write(`mindforge: the commit has no checked ${trailer}, Plan, or Escalated-from trailer: ${error.message}\n`);
}
