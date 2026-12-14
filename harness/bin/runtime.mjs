// The runtime of the harness (ARCHITECTURE §8). It is a state machine. It calls no model.
// A task keeps the process that it started with in `process.json`. The trail records each event in `trail.jsonl`.
// The runtime checks that each output exists. The judge of the step checks the content.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { appendFileSync, existsSync, mkdirSync, readFileSync, realpathSync, writeFileSync } from "node:fs";
import { dirname, join, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { loadSchemas, resolveProcess, validate } from "./contracts.mjs";
import { BEFORE_G1, decisionLenses, escalatedFromKey, filesBelow, g1Problems, matchesEntry, pinProject, PLAN_REQUIRED, planBundle, planHash, planPathOf, protectedBranches, readApprovedFiles, readinessProblems, readProject, readRepositoryRows, readTask, requiredLenses, scopesOverlap, stateValue, taskBranch, taskKey, taskOfBranch } from "../hooks/lib.mjs";

// The harness that holds this script. In CI it is the copy of the target branch, not the copy of the merge request.
const HARNESS = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const RISK = ["LOW", "MEDIUM", "HIGH", "CRITICAL"];
// The results that leave an item open. `done` refuses them. Other results go to mr.md.
// `not_done` is the word of the agent mf-reviewer for a missing requirement.
// PARTIAL and UNPROVEN rows go to the merge request. The person decides them at G2.
const OPEN_GAPS = ["missing", "contradicts", "not_done"];
const OPEN_FINDINGS = ["open", "plan", "design"];
// Lock files and generated files do not count for the Op limits (ARCHITECTURE §15, Phase 0).
const NOT_COUNTED = [/^\.mindforge\/(harness|tasks)\//, /(^|\/)(package-lock\.json|pnpm-lock\.yaml|yarn\.lock|composer\.lock|Cargo\.lock|poetry\.lock|go\.sum)$/, /\.min\.(js|css)$/, /(^|\/)(dist|build|vendor)\//];
// The files that decide how a merge request is judged. CI reports a change. The code owners of the code host approve it (install.md §5).
// CI files in other folders are not here: the harness does not follow an `include` or a script that a job calls.
export const POLICY_FILES = [".mindforge/harness/**", ".mindforge/project.json", ".github/**", ".gitlab/**", ".gitlab-ci.yml", "CODEOWNERS", "docs/CODEOWNERS"];

export class RuntimeError extends Error {}

function git(dir, args) {
    try {
        return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 15000 }).trim();
    } catch (err) {
        throw new RuntimeError(`git ${args.join(" ")}: ${String(err.stderr ?? err.message).trim()}`);
    }
}

function tryGit(dir, args) {
    try {
        return git(dir, args);
    } catch {
        return null;
    }
}

// A path glob as a regular expression. A leading double star also matches no folder: a migrations floor matches `migrations/a.sql`.
export function globRe(pattern) {
    if (!pattern.includes("*")) return new RegExp(`^${esc(pattern)}(/.*)?$`);
    const source = pattern
        .split(/(\*\*\/|\/\*\*$|\*\*|\*)/)
        .map((part) => ({ "**/": "(?:.*/)?", "/**": "(?:/.*)?", "**": ".*", "*": "[^/]*" })[part] ?? esc(part))
        .join("");
    return new RegExp(`^${source}$`);
}

const esc = (s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

function taskDir(root, code) {
    return join(root, ".mindforge", "tasks", code);
}

/** The base ref of the diff: the remote target branch, else the local one. */
function baseRef(root, flags) {
    if (typeof flags.base === "string") return flags.base;
    const target = readRepositoryRows(root)[0]?.target ?? "main";
    return tryGit(root, ["rev-parse", "--verify", "--quiet", `origin/${target}`]) ? `origin/${target}` : target;
}

function defHash(process) {
    return createHash("sha256").update(JSON.stringify(process)).digest("hex").slice(0, 12);
}

/** Append one event to the trail of a task. The event must match the trail contract. */
function trail(root, code, event) {
    const line = { at: new Date().toISOString(), task: code, ...event };
    const harness = join(root, ".mindforge", "harness");
    const problems = validate(line, { $ref: "trail-event.schema.json" }, "", loadSchemas(join(harness, "core", "contracts")), "trail-event.schema.json");
    if (problems.length) throw new RuntimeError(`trail event: ${problems.join("; ")}`);
    mkdirSync(taskDir(root, code), { recursive: true });
    appendFileSync(join(taskDir(root, code), "trail.jsonl"), `${JSON.stringify(line)}\n`);
    return line;
}

export function readTrail(root, code) {
    const file = join(taskDir(root, code), "trail.jsonl");
    if (!existsSync(file)) return [];
    return readFileSync(file, "utf8").split("\n").filter(Boolean).map((l) => JSON.parse(l));
}

/** The process of a task: the copy from its start. A task does not change process when the harness changes. */
function taskProcess(root, code) {
    const file = join(taskDir(root, code), "process.json");
    if (!existsSync(file)) throw new RuntimeError(`${code} has no process.json. Run: mf.mjs start ${code}`);
    return JSON.parse(readFileSync(file, "utf8"));
}

function currentProcess(root) {
    const { problems, process } = resolveProcess(HARNESS, readProject(root));
    if (problems.length) throw new RuntimeError(problems.map((p) => `.mindforge/project.json: ${p}`).join("\n"));
    return process;
}

/**
 * Measure a diff against the route signals: files, changed lines, and floor paths.
 * Without a merge base, the diff is the working tree against HEAD.
 */
export function measure(root, flags = {}) {
    const process = currentProcess(root);
    const base = baseRef(root, flags);
    const range = tryGit(root, ["merge-base", base, "HEAD"]) ?? "HEAD";
    // The diff of the commits and of the working tree. An Op can still be uncommitted.
    const numstat = git(root, ["diff", "--numstat", "--no-renames", range]).split("\n").filter(Boolean);
    const untracked = git(root, ["ls-files", "--others", "--exclude-standard"]).split("\n").filter(Boolean);
    const rows = [
        ...numstat.map((l) => l.split("\t")).map(([a, d, path]) => ({ path, lines: (Number(a) || 0) + (Number(d) || 0) })),
        ...untracked.filter((p) => !p.startsWith(".mindforge/tasks/")).map((path) => ({ path, lines: (readFileSync(join(root, path), "utf8").match(/\n/g) ?? []).length })),
    ].filter((r) => !NOT_COUNTED.some((re) => re.test(r.path)));
    const floors = process.floors.map((f) => ({ floor: f, re: globRe(f) }));
    const hits = rows.flatMap((r) => floors.filter((f) => f.re.test(r.path)).map((f) => `${r.path} (${f.floor})`));
    const files = rows.length;
    const lines = rows.reduce((n, r) => n + r.lines, 0);
    const limits = process.op_limits;
    const reasons = [
        ...(files > limits.files ? [`${files} files > ${limits.files}`] : []),
        ...(lines > limits.lines ? [`${lines} lines > ${limits.lines}`] : []),
        ...hits.map((h) => `floor: ${h}`),
    ];
    return { route: reasons.length ? "task" : "op", base, files, lines, limits, floors: hits, reasons };
}

export function route(root, code, flags) {
    const result = measure(root, flags);
    if (code) trail(root, code, { event: "route", route: result.route });
    return result;
}

/**
 * Choose the branch of a task, and bind it to the task, so that the hooks find the task on a branch of any name.
 * On the target branch, create `task/<code>`. On another branch without own commits, use it.
 * On a branch with own commits, the person decides: `--reuse` keeps it, `--new` creates `task/<code>`.
 */
export function useBranch(root, code, flags = {}) {
    const here = tryGit(root, ["branch", "--show-current"]) || "";
    const named = `task/${code}`;
    const owner = here ? taskOfBranch(here, root, root) : null;
    if (owner && owner !== code) throw new RuntimeError(`${here} is the branch of task ${owner}. One branch holds one task. Check out the target branch, then run this again.`);
    const base = baseRef(root, flags);
    let branch = here;
    let how = "current";
    if (owner !== code) {
        const onTarget = !here || protectedBranches(root).has(here);
        const exists = tryGit(root, ["rev-parse", "--verify", "--quiet", `refs/heads/${named}`]) !== null;
        const own = onTarget ? 0 : Number(tryGit(root, ["rev-list", "--count", `${base}..HEAD`]) ?? Number.NaN);
        if (exists) {
            git(root, ["checkout", "-q", named]);
            [branch, how] = [named, "existing"];
        } else if (onTarget || flags.new) {
            if (git(root, ["status", "--porcelain", "--untracked-files=no"])) {
                throw new RuntimeError(`The working tree has changes. To keep them in this task, run: mf.mjs escalate ${code}`);
            }
            // A base without the committed harness would remove the harness and its hooks. Then the local commit is the base.
            const tracked = (ref) => tryGit(root, ["cat-file", "-e", `${ref}:.mindforge/project.json`]) !== null;
            const from = tracked("HEAD") && !tracked(base) ? "HEAD" : base;
            git(root, ["checkout", "-q", "-b", named, from]);
            [branch, how] = [named, from === "HEAD" ? "created from the local commit, because the base has no harness" : `created from ${base}`];
        } else if (own !== 0 && !flags.reuse) {
            const count = Number.isNaN(own) ? "commits" : `${own} commit${own === 1 ? "" : "s"}`;
            throw new RuntimeError(`${here} has ${count} that ${base} does not have. Ask the person: use ${here} for ${code} (run again with --reuse), or create ${named} (run again with --new).`);
        }
    }
    git(root, ["config", taskKey(branch), code]);
    return { branch, how };
}

/** Choose the branch of a task, and keep the current process for the task. */
export function start(root, code, flags = {}, extra = {}) {
    const dir = taskDir(root, code);
    if (existsSync(join(dir, "process.json"))) return { resumed: true, next: guided(root, next(root, code)) };
    const { branch, how } = useBranch(root, code, flags);
    const process = currentProcess(root);
    mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, "process.json"), `${JSON.stringify(process, null, 2)}\n`);
    trail(root, code, { event: "start", route: "task", branch, def_hash: defHash(process), ...extra });
    return { resumed: false, branch, how, next: guided(root, next(root, code)) };
}

/**
 * Close an Op that passed the limits, and open a Task on the current branch.
 * The diff stays. The branch gets the task name, so the hooks find the task.
 * No commit is made. The task commits carry `Escalated-from`, so CI accepts the Op commits before them.
 */
export function escalate(root, code, flags = {}) {
    const here = tryGit(root, ["branch", "--show-current"]);
    if (!here) throw new RuntimeError("No branch is checked out. Check out the branch of the Op first.");
    if (here.startsWith("task/")) throw new RuntimeError(`${here} is already a task branch.`);
    if (readRepositoryRows(root).some((r) => r.target === here) || ["main", "master", "develop"].includes(here)) {
        throw new RuntimeError(`${here} is a target branch. Create a branch for the change first, then run escalate.`);
    }
    git(root, ["branch", "-m", here, `task/${code}`]);
    git(root, ["config", escalatedFromKey(`task/${code}`), here]);
    const out = start(root, code, flags, { from_op: here });
    trail(root, code, { event: "escalate", outcome: "escalated", from_op: here });
    return { ...out, from_op: here };
}

/** The files of one commit, without the code map. A merge commit gives none. */
function commitFiles(root, sha) {
    return git(root, ["diff-tree", "--no-commit-id", "--name-only", "-r", "--no-renames", sha]).split("\n").filter((f) => f && !BEFORE_G1.test(f));
}

/**
 * The G1 proof of a local task (ARCHITECTURE §5). commit-msg adds `Plan: <hash>` only with a valid G1, after pre-commit passed.
 * So a product commit without it was made before G1, or with --no-verify.
 */
function planTrailerProblems(root, commits, opCommits, code) {
    const bare = commits.filter((c) => !c.plan && !opCommits.has(c.sha) && commitFiles(root, c.sha).length > 0);
    if (bare.length === 0) return [];
    return [`product commits of ${code} without a Plan trailer: ${bare.map((c) => c.sha).join(", ")}. They were made before G1 or without the git hooks. Make them again on ${taskBranch(root, code)} after G1.`];
}

/**
 * The plan proof of a task on the real diff (K-03, K-04, L-11). Git keeps the plan files, so CI reads the approved plan.
 * The newest Plan trailer must be the hash of the committed plan. Each changed file must be in §Approved files.
 */
function planProofProblems(root, code, commits, range) {
    const bundle = planBundle(readTask(root, code));
    if (!bundle) return [`.mindforge/tasks/${code}/plan.md is not in the merge request. Commit the plan files with the first commit after G1.`];
    const problems = [];
    const hash = planHash(bundle.text);
    const last = commits.find((c) => c.plan)?.plan;
    if (last && last !== hash) problems.push(`the committed plan of ${code} has the hash ${hash}, but the newest Plan trailer is ${last}. Commit the approved plan, or ask for G1 again.`);
    const here = realpathSync(root);
    const rows = readRepositoryRows(root);
    const repo = (rows.find((r) => r.path === here) ?? rows[0])?.name;
    const plan = planPathOf(code);
    const changed = git(root, ["diff", "--name-only", "--no-renames", range]).split("\n").filter((f) => f && !plan.test(f) && !BEFORE_G1.test(f));
    const entries = readApprovedFiles(bundle.planText).filter((e) => e.repo === repo);
    for (const f of changed.filter((f) => !entries.some((e) => matchesEntry(f, e.pattern)))) problems.push(`${repo}/${f} is not in plan.md §Approved files of ${code}`);
    const decided = decisionLenses(bundle.planText);
    for (const r of requiredLenses(root).filter((r) => r.repo === repo && !decided.has(r.lens) && changed.some((f) => scopesOverlap(f, r.pattern)))) {
        problems.push(`L-11: the diff touches ${r.repo}/${r.pattern}, and plan.md §Decisions has no row for the lens ${r.lens}`);
    }
    return problems;
}

/** The risk of a task. A floor path in the diff makes it HIGH at least, so the agent cannot skip review. */
function riskOf(root, code) {
    const value = stateValue(readTask(root, code).stateText ?? "", "risk");
    const stated = RISK.indexOf(String(value ?? "").trim().toUpperCase());
    const floor = measure(root).floors.length > 0 ? RISK.indexOf("HIGH") : -1;
    const i = Math.max(stated, floor);
    return i < 0 ? null : i;
}

/** The names of `### Requirement:` in specs/ of a task. */
function requirementNames(dir) {
    return filesBelow(join(dir, "specs")).flatMap((f) => [...readFileSync(f, "utf8").matchAll(/^###\s+Requirement:\s*(.+?)\s*$/gm)].map((m) => m[1]));
}

/** The rows of a result table in `evidence/`: [item, result, ...]. */
function resultRows(text) {
    return text.split("\n").filter((l) => l.trim().startsWith("|"))
        .map((l) => l.trim().replace(/^\||\|$/g, "").split("|").map((c) => c.trim()))
        .filter((c) => c.length >= 2 && !/^:?-+:?$/.test(c[1]) && c[1].toLowerCase() !== "result");
}

/** The accept check (C-07): each requirement has a row, and no row is an open gap. */
function acceptProblems(dir) {
    const file = join(dir, "evidence", "accept.md");
    if (!existsSync(file)) return "evidence/accept.md is missing. Run the step accept in a fresh context.";
    const rows = resultRows(readFileSync(file, "utf8"));
    if (rows.length === 0) return "evidence/accept.md has no result rows.";
    const absent = requirementNames(dir).filter((n) => !rows.some(([item]) => item.toLowerCase().includes(n.toLowerCase())));
    const open = rows.filter(([, result]) => OPEN_GAPS.includes(firstWord(result)));
    const problems = [...absent.map((n) => `no row for the requirement "${n}"`), ...open.map(([item, result]) => `${item}: ${result}`)];
    return problems.length === 0 || `${problems.join("; ")}. Run: mf.mjs return <TASK> code, or decision if the plan is wrong.`;
}

const firstWord = (text) => text.toLowerCase().split(/[^a-z_]/)[0];

/** The review check: each finding is sorted, and none stays open or needs design. */
function reviewProblems(dir, code) {
    const file = join(dir, "evidence", "review.md");
    if (!existsSync(file)) return "evidence/review.md is missing. Run the review in a fresh context.";
    const text = readFileSync(file, "utf8");
    const rows = resultRows(text);
    if (rows.length === 0) return /\bno findings\b/i.test(text) || "evidence/review.md has no rows and no 'No findings' line.";
    const open = rows.filter(([, result]) => OPEN_FINDINGS.includes(firstWord(result)));
    if (open.length === 0) return true;
    return `${open.map(([item, result]) => `${item}: ${result}`).join("; ")}. Fix it, ask the person, or run: mf.mjs return ${code} decision`;
}

/** True if a `risk>=LEVEL` condition holds. An unknown value holds. */
function holds(root, code, condition) {
    const m = /^risk>=([A-Z]+)$/.exec(condition ?? "");
    if (!m) return true;
    const risk = riskOf(root, code);
    return risk === null || risk >= RISK.indexOf(m[1]);
}

/** True if the `when` condition of a step holds. */
const applies = (root, code, step) => holds(root, code, step.when);

/** `fresh` is a flag or a risk condition, for example a fresh context only from MEDIUM risk. */
const freshFor = (root, code, step) => (typeof step.fresh === "string" ? holds(root, code, step.fresh) : step.fresh);

/** The next step of a task: the first step that is not done and applies. */
export function next(root, code) {
    const process = taskProcess(root, code);
    const done = doneSteps(process, readTrail(root, code));
    const skipped = [];
    for (const step of process.steps) {
        if (done.has(step.id)) continue;
        if (!applies(root, code, step)) {
            skipped.push(step.id);
            continue;
        }
        const { id, kind, layer, needs, gives, gate, judged_by, skills, rules, agents, checks } = step;
        const run = checks?.length ? Object.fromEntries(checks.map((c) => [c, process.checks?.[c] ?? "unknown check"])) : undefined;
        return { task: code, step: { id, kind, layer, needs, gives, gate, judged_by, fresh: freshFor(root, code, step), skills, rules, agents, checks, run }, skipped };
    }
    return { task: code, step: null, skipped };
}

/**
 * Run the checks of a step and of the project steps after it. Record each exit code in the trail.
 * It works with each task source, because the checks are project commands.
 */
export function runChecks(root, code, stepId, flags = {}) {
    const process = currentProcess(root);
    const at = process.steps.findIndex((s) => s.id === stepId);
    if (at < 0) throw new RuntimeError(`Unknown step "${stepId}". Steps: ${process.steps.map((s) => s.id).join(", ")}`);
    const after = [];
    for (const s of process.steps.slice(at + 1)) {
        if (s.layer !== "project") break;
        after.push(s);
    }
    const vars = { SID: flags.sid, TASK: code, BASE: () => baseRef(root, flags), REPORT: flags.report };
    const results = [];
    for (const step of [process.steps[at], ...after]) {
        for (const id of step.checks ?? []) {
            const template = process.checks?.[id];
            if (!template) throw new RuntimeError(`Unknown check "${id}". Add it to checks in .mindforge/project.json.`);
            const command = template.replace(/\{([A-Z]+)\}/g, (all, name) => {
                const value = typeof vars[name] === "function" ? vars[name]() : vars[name];
                if (typeof value !== "string" || !value) throw new RuntimeError(`Check "${id}" needs {${name}}. Give --${name.toLowerCase()}.`);
                return value;
            });
            const run = spawnSync("sh", ["-c", command], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
            const exit = run.status ?? 1;
            trail(root, code, { event: "check", step: step.id, check: id, exit });
            const tail = `${run.stdout ?? ""}${run.stderr ?? ""}`.trim().split("\n").slice(-20).join("\n");
            results.push({ step: step.id, check: id, command, exit, ...(exit ? { output: tail } : {}) });
        }
    }
    return { task: code, step: stepId, ok: results.every((r) => r.exit === 0), results };
}

/** The steps that are done. A return removes its step and each later step, so they run again. */
function doneSteps(process, events) {
    const order = process.steps.map((s) => s.id);
    const done = new Set();
    for (const e of events) {
        if (e.event === "step" || e.event === "gate") done.add(e.step);
        if (e.event === "return") for (const id of order.slice(order.indexOf(e.step))) done.delete(id);
    }
    return done;
}

/**
 * Go back to the first step that a change affects (dev §Returns). Give a reason of the definition, or a step ID.
 * A return to a step before `approve` needs G1 again, because `approve` runs again.
 */
export function goBack(root, code, target) {
    const process = taskProcess(root, code);
    const step = process.returns?.[target] ?? target;
    if (!process.steps.some((s) => s.id === step)) {
        throw new RuntimeError(`Unknown return "${target}". Give a reason (${Object.keys(process.returns ?? {}).join(", ")}) or a step ID.`);
    }
    const order = process.steps.map((s) => s.id);
    const open = next(root, code).step?.id;
    if (open && order.indexOf(step) > order.indexOf(open)) throw new RuntimeError(`${step} is after the next step ${open}. A return goes back, not forward.`);
    trail(root, code, { event: "return", step, ...(step !== target ? { reason: target } : {}) });
    setStage(root, code, step);
    return next(root, code);
}

/** The local checks of each output. An output without a check needs `--proof`. */
function outputCheck(root, code, give) {
    const dir = taskDir(root, code);
    const has = (file) => existsSync(join(dir, file));
    const t = readTask(root, code);
    const checks = {
        package: () => has("state.md") || "state.md is missing",
        branch: () => Boolean(tryGit(root, ["rev-parse", "--verify", "--quiet", `refs/heads/${taskBranch(root, code)}`])) || `no branch ${taskBranch(root, code)}`,
        plan: () => {
            if (!t.stateText) return "state.md is missing";
            const problems = readinessProblems(t);
            return problems.length === 0 || problems.join("\n");
        },
        approval: () => (t.stateText && g1Problems(t).length === 0) || (t.stateText ? g1Problems(t).join(" ") : "state.md is missing"),
        commits: () => Number(tryGit(root, ["rev-list", "--count", `${baseRef(root, {})}..${taskBranch(root, code)}`]) ?? 0) > 0 || `${taskBranch(root, code)} has no commits`,
        results: () => commandProblems(root, code),
        findings: () => reviewProblems(dir, code),
        requirements: () => acceptProblems(dir),
        mr: () => has("mr.md") || "mr.md is missing",
    };
    return checks[give];
}

// The project commands that prove a build, in order. install changes the tree, so it is not here.
const PROOF_COMMANDS = ["build", "typecheck", "lint", "test"];

/**
 * Run the given commands of the manifest, in order. The project decides which commands it has.
 * A command that is missing or `TODO` does not run.
 */
function runCommands(root, names) {
    const commands = readProject(root).commands ?? {};
    const results = [];
    for (const name of names) {
        const command = commands[name];
        if (typeof command !== "string" || !command.trim() || command === "TODO") continue;
        const run = spawnSync("sh", ["-c", command], { cwd: root, encoding: "utf8", maxBuffer: 64 * 1024 * 1024 });
        const exit = run.status ?? 1;
        const tail = `${run.stdout ?? ""}${run.stderr ?? ""}`.trim().split("\n").slice(-20).join("\n");
        results.push({ check: name, command, exit, ...(exit ? { output: tail } : {}) });
    }
    return results;
}

const failedText = (results) => results.filter((r) => r.exit !== 0).map((r) => `${r.check} (exit ${r.exit}): ${r.command}\n${r.output}`);

/**
 * Run the proof commands of the manifest and record each exit code in the trail.
 * The exit code is the evidence, so the agent writes no evidence file for them.
 */
function commandProblems(root, code) {
    const results = runCommands(root, PROOF_COMMANDS);
    for (const r of results) trail(root, code, { event: "check", step: "build", check: r.check, exit: r.exit });
    const failed = failedText(results);
    return failed.length === 0 || failed.join("\n");
}

/** Check the outputs of a step, and record it. The step must be the next step. */
export function done(root, code, stepId, flags = {}) {
    const n = next(root, code);
    if (!n.step) throw new RuntimeError(`${code} has no open step.`);
    if (n.step.id !== stepId) throw new RuntimeError(`The next step of ${code} is ${n.step.id}, not ${stepId}.`);
    const proof = typeof flags.proof === "string" ? flags.proof.trim() : "";
    // done runs the checks of the step, so a step needs one call, not two.
    const checks = runChecks(root, code, stepId, flags);
    if (!checks.ok) {
        const failed = checks.results.filter((r) => r.exit !== 0).map((r) => `${r.check} (exit ${r.exit}): ${r.command}\n${r.output ?? ""}`);
        throw new RuntimeError(`${stepId} is not done. A check failed:\n${failed.join("\n")}`);
    }
    const problems = [];
    for (const give of n.step.gives ?? []) {
        const check = outputCheck(root, code, give);
        const result = check ? check() : proof ? true : `no local check. Give --proof "<what shows it>"`;
        if (result !== true) problems.push(`${give}: ${result}`);
    }
    if (problems.length) throw new RuntimeError(`${stepId} is not done:\n${problems.join("\n")}`);
    // A person approves G1 and G2 in the local flow.
    const person = ["G1", "G2"].includes(n.step.gate);
    const event = n.step.gate ? { event: "gate", step: stepId, gate: n.step.gate, ...(person ? { approval: "person" } : {}) } : { event: "step", step: stepId };
    trail(root, code, { ...event, ...(proof ? { proof } : {}) });
    const after = next(root, code);
    setStage(root, code, after.step?.id ?? "DELIVERED");
    if (!after.step) trail(root, code, { event: "close", outcome: "done" });
    return guided(root, after);
}

/** The part of the flow for one step: its `## <step>` section. A step result carries it, so the agent does not load the whole flow. */
function flowSection(root, stepId) {
    const role = readProject(root).roles?.[0] ?? "dev";
    const file = join(root, ".mindforge", "harness", "core", "flows", `${role}.md`);
    const text = existsSync(file) ? readFileSync(file, "utf8") : "";
    const m = new RegExp(`^## ${stepId}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(text);
    return m ? m[1].trim() : undefined;
}

/** A step result for the agent: the next step and its part of the flow. */
export function guided(root, result) {
    return result?.step ? { ...result, guide: flowSection(root, result.step.id) } : result;
}

/**
 * After G1 of a HIGH or higher task, a new session builds from the approved files, without the context of the analysis.
 * approve gives this advice because it runs in the session of the analysis. An unknown risk counts as high.
 */
export function newSessionAdvice(root, code) {
    if ((riskOf(root, code) ?? RISK.length) < RISK.indexOf("HIGH")) return null;
    return `Stop here. Tell the person: start a new session (/clear), then say "resume ${code}". The approved files hold the plan.`;
}

/** Keep `stage` in `state.md` equal to the next step. */
function setStage(root, code, stage) {
    const file = join(taskDir(root, code), "state.md");
    if (!existsSync(file)) return;
    const text = readFileSync(file, "utf8");
    writeFileSync(file, text.replace(/^(\|\s*stage\s*\|)[^|\n]*\|/m, `$1 ${stage} |`));
}

/**
 * Judge the merge request by the overlay of the target branch, and return the commit that gave it.
 * The target has no overlay only before the install is merged. Then the overlay of this branch counts.
 */
function pinPolicy(root, base) {
    const sha = git(root, ["rev-parse", "--verify", `${base}^{commit}`]);
    if (!git(root, ["ls-tree", "--name-only", sha, "--", ".mindforge/project.json"])) return `this branch, because ${base} has no .mindforge/project.json`;
    pinProject(JSON.parse(git(root, ["show", `${sha}:./.mindforge/project.json`])));
    return `${base} ${sha}`;
}

/** The process rules on the real diff. It reads the merge request as data, and runs none of its code. */
function ciPolicy(root, base) {
    // Without a merge base, such as in a shallow clone, the diff would be empty and pass.
    const range = `${git(root, ["merge-base", base, "HEAD"])}..HEAD`;
    const result = measure(root, { base });
    const format = "%H%x09%(trailers:key=Task,valueonly,separator=%x2C)%x09%(trailers:key=Escalated-from,valueonly,separator=%x2C)%x09%(trailers:key=Plan,valueonly,separator=%x2C)";
    const commits = git(root, ["log", "--no-merges", `--format=${format}`, range]).split("\n").filter(Boolean)
        .map((l) => l.split("\t")).map(([sha, task, from, plan]) => ({ sha: sha.slice(0, 8), task: (task ?? "").trim(), from: (from ?? "").trim(), plan: (plan ?? "").trim() }));
    // The log is newest first. The commits without Task, older than the oldest task commit with Escalated-from, are the Op.
    // A task commit older than that commit is not an Op commit, so CI still checks its Plan trailer.
    const mark = commits.findLastIndex((c) => c.task && c.from);
    const opCommits = new Set(mark < 0 ? [] : commits.slice(mark + 1).filter((c) => !c.task).map((c) => c.sha));
    const tasks = [...new Set(commits.map((c) => c.task).filter(Boolean))];
    const bare = commits.filter((c) => !c.task && !opCommits.has(c.sha));
    const problems = [];
    if (tasks.length > 1) problems.push(`more than one task in one merge request: ${tasks.join(", ")}`);
    if (tasks.length && bare.length) problems.push(`commits without a Task trailer in the task ${tasks[0]}: ${bare.map((c) => c.sha).join(", ")}. Amend them on the task branch.`);
    if (tasks.length === 1) {
        problems.push(...planTrailerProblems(root, commits, opCommits, tasks[0]), ...planProofProblems(root, tasks[0], commits, range));
        const missing = result.floors.length ? PLAN_REQUIRED.filter((f) => !existsSync(join(taskDir(root, tasks[0]), f))) : [];
        if (missing.length) problems.push(`the diff of ${tasks[0]} is on a floor, so the risk is High: ${result.floors.join(", ")}. Commit ${missing.join(" and ")} with the plan.`);
    }
    if (!tasks.length && result.route === "task") {
        problems.push(`an Op that needs a Task: ${result.reasons.join("; ")}. Run: mf.mjs escalate <TASK>, then follow the task steps.`);
    }
    const changed = git(root, ["diff", "--name-only", "--no-renames", range]).split("\n").filter(Boolean);
    return {
        route: tasks.length ? "task" : "op", task: tasks[0] ?? null, commits: commits.length, files: result.files, lines: result.lines, floors: result.floors,
        policy_changes: changed.filter((f) => POLICY_FILES.some((p) => globRe(p).test(f))), problems,
    };
}

/**
 * The project commands on the code of the merge request. The target names the commands, but the merge request can change what they run.
 * So exit 0 proves only that they ran and passed. A CI job starts with no dependencies, so install runs first.
 */
function ciProduct(root) {
    const install = runCommands(root, ["install"]);
    const checks = install.some((r) => r.exit !== 0) ? install : [...install, ...runCommands(root, PROOF_COMMANDS)];
    return {
        checks: checks.map(({ check, exit }) => ({ check, exit })),
        not_run: PROOF_COMMANDS.filter((name) => !checks.some((r) => r.check === name)), problems: failedText(checks),
    };
}

/**
 * The CI check of a merge request (ARCHITECTURE §10). The local hooks can be bypassed, so CI checks the real diff.
 * `--only policy` and `--only product` split it into two jobs, so that the code of the merge request never runs beside the policy check.
 */
export function ciCheck(root, flags = {}) {
    if (![undefined, "policy", "product"].includes(flags.only)) throw new RuntimeError("--only takes policy or product.");
    const base = baseRef(root, flags);
    const source = { policy: pinPolicy(root, base), validator: `${HARNESS}${sep}`.startsWith(`${realpathSync(root)}${sep}`) ? "this branch" : HARNESS };
    const policy = flags.only === "product" ? {} : ciPolicy(root, base);
    const product = flags.only === "policy" ? {} : ciProduct(root);
    return { ...source, ...policy, ...product, problems: [...(policy.problems ?? []), ...(product.problems ?? [])] };
}
