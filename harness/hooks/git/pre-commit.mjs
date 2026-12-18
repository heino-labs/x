#!/usr/bin/env node
// Git pre-commit hook for every tool and for a person. `git commit --no-verify` skips it.
// Secrets (K-11): it scans the staged diff and runs gitleaks when available. The CI secret scan stays the hard stop.
// G1 (K-03, K-04): on an open local task branch, a staged product file needs G1 and an approved path.
// The G1 tool hook sees edit tools only, but a shell command can write a file, so the commit checks again.

import { execFileSync, spawnSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { BEFORE_G1, COMPANY_FILES, currentBranch, findRoot, g1Problems, gitInfo, matchesEntry, planPathOf, readApprovedFiles, readRepositoryRows, readTask, startedProblem, taskEnded, taskOfBranch } from "../lib.mjs";

const SECRET_FILE = /(^|\/)(\.env(\.[^/]*)?|[^/]*\.env|\.mcp-token[^/]*|id_rsa|id_ed25519|[^/]*\.pem|[^/]*\.p12)$/;
const SAFE_SUFFIX = /\.(example|sample|template)$/;
const PATTERNS = [
    ["private key", /-----BEGIN [A-Z ]*PRIVATE KEY-----/],
    ["AWS access key", /\bAKIA[0-9A-Z]{16}\b/],
    ["GitHub token", /\bgh[pousr]_[A-Za-z0-9]{36,}\b/],
    ["GitLab token", /\bglpat-[A-Za-z0-9_-]{20,}\b/],
    ["Slack token", /\bxox[baprs]-[A-Za-z0-9-]{10,}\b/],
    ["key or password value", /\b(api[_-]?key|secret|token|passw(or)?d)\b\s*[:=]\s*["'][^"'\s]{12,}["']/i],
];

const git = (args) => execFileSync("git", args, { encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });

/** The staged secret files and secret values, as messages. */
function secretProblems() {
    const hits = [];
    for (const file of git(["diff", "--cached", "--name-only", "--diff-filter=ACM"]).split("\n").filter(Boolean)) {
        if (SECRET_FILE.test(file) && !SAFE_SUFFIX.test(file)) hits.push(`${file}: a secret file is staged`);
    }
    let file = "";
    for (const line of git(["diff", "--cached", "-U0", "--diff-filter=ACM"]).split("\n")) {
        if (line.startsWith("+++ b/")) file = line.slice(6);
        else if (line.startsWith("+") && !line.startsWith("+++")) {
            for (const [name, re] of PATTERNS) if (re.test(line)) hits.push(`${file}: ${name}`);
        }
    }
    return [...new Set(hits)];
}

/**
 * The problems that gitleaks finds. It knows more secret kinds than PATTERNS, so add no patterns here.
 * Exit 3 means a secret; another error only warns, and a machine without gitleaks uses PATTERNS.
 */
function gitleaksProblems() {
    const run = spawnSync("gitleaks", ["git", "--staged", "--redact", "--verbose", "--no-banner", "--no-color", "--exit-code", "3"], { encoding: "utf8" });
    if (run.error?.code === "ENOENT" || run.status === 0) return [];
    if (run.status === 3) return [`gitleaks:\n${run.stdout.trim()}`];
    process.stderr.write(`Mindforge pre-commit: gitleaks did not run, and only the built-in scan checked this commit. ${run.error?.message ?? run.stderr.trim()}\n`);
    return [];
}

/** The G1 problems of the staged files. Only an open local task branch is checked. */
function g1CommitProblems() {
    const cwd = process.cwd();
    const root = findRoot(cwd);
    const code = root ? taskOfBranch(currentBranch(cwd), root, cwd) : null;
    if (!code) return [];
    const t = readTask(root, code);
    const started = startedProblem(t);
    if (taskEnded(t) || (!t.stateText && !started)) return [];
    if (existsSync(git(["rev-parse", "--git-path", "MERGE_HEAD"]).trim())) return [];

    const staged = git(["diff", "--cached", "--name-only", "--no-renames"]).split("\n").filter(Boolean).filter((f) => !BEFORE_G1.test(f));
    if (staged.length === 0) return [];
    if (started) return [started];
    const problems = g1Problems(t);
    if (problems.length > 0) return problems;

    const info = gitInfo(join(git(["rev-parse", "--show-toplevel"]).trim(), "x"));
    const repo = readRepositoryRows(root).find((r) => r.path === info?.mainRoot)?.name;
    const entries = readApprovedFiles(readFileSync(join(t.dir, "plan.md"), "utf8")).filter((e) => e.repo === repo);
    const plan = planPathOf(code);
    const outside = staged.filter((f) => !plan.test(f) && (COMPANY_FILES.test(f) || !entries.some((e) => matchesEntry(f, e.pattern))));
    return outside.map((f) => `K-04: ${repo ?? "<repository not in the manifest repositories>"}/${f} is not in plan.md §Approved files of ${code}.`);
}

const found = secretProblems();
const secrets = found.length ? found : gitleaksProblems();
if (secrets.length > 0) {
    process.stderr.write(`Mindforge pre-commit (K-11): possible secrets in the staged changes.\n${secrets.map((h) => `- ${h}`).join("\n")}\nRemove them, or unstage the file. If it is a false match, a person can commit with --no-verify.\n`);
    process.exit(1);
}
let g1;
try {
    g1 = g1CommitProblems();
} catch (error) {
    g1 = [`the G1 check failed: ${error.message}`];
}
if (g1.length > 0) {
    process.stderr.write(`Mindforge pre-commit (G1): this commit is not covered by the approved plan.\n${g1.map((p) => `- ${p}`).join("\n")}\nUnstage these files, or show the change to the person and ask for G1 again.\n`);
    process.exit(1);
}
