#!/usr/bin/env node
// Harness CLI. It does the deterministic steps, so that the agent does not compute hashes or edit gate lines by hand.
// It works with any tool that runs Node 18 or later. Run it from the repository or from a worktree of it.
//
// Exit codes: 0 done · 1 check failed · 2 usage error.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { join, relative } from "node:path";
import { resolveProcess } from "./contracts.mjs";
import { doctor, INSTALL_USAGE, install, installGitHooks, sync } from "./mf-install.mjs";
import { ciCheck, done, escalate, goBack, guided, newSessionAdvice, next, route, runChecks, RuntimeError, start } from "./runtime.mjs";
import {
    BEFORE_G1,
    findRoot,
    g1Problems,
    humanTurn,
    listTasks,
    matchesEntry,
    missingRequiredLenses,
    planBundle,
    planHash,
    planPathOf,
    readApprovedFiles,
    readProject,
    readinessProblems,
    readRepositoryRows,
    readTask,
    TASK_CODE,
    taskAnchor,
    taskBranch,
    taskEnded,
} from "../hooks/lib.mjs";

const USAGE = `Usage: node .mindforge/harness/bin/mf.mjs <command> [arguments]

${INSTALL_USAGE}

  status [TASK]                          The anchor of TASK, or of each open task
  approve TASK [--who NAME]              Write the G1 line with the plan hash into state.md (K-03).
                                         The last message of the person must be only "approve TASK" or "duyệt TASK".
  approve TASK --manual --words TEXT     For a person in a terminal. The G2 hook blocks it for an agent.
  gate-check TASK                        Exit 0 only if product files can change now (K-03, K-04)
  scope-check TASK [--base REF]          Compare the task diff with plan.md §Approved files
  resolve [--step ID]                    Print the process of this project: the definition with .mindforge/project.json.
                                         With --step: that step and the project steps after it

  start TASK [--reuse|--new] [--base REF] Choose the branch of TASK, keep its process, and print the next step.
                                         On the target branch: create task/TASK. On another branch without own commits: use it.
                                         With own commits: ask the person, then give --reuse (keep it) or --new (task/TASK).
  route [TASK] [--base REF]              Measure the diff: files, lines, floors. Print op or task.
  next TASK                              The next step: its outputs, gate, skills, rules, and agents (IDs only)
  check TASK STEP [--sid ID] [--report F] Run the checks of a step and of the project steps after it. Exit 1 if one fails
  done TASK STEP [--proof TEXT]          Check the outputs of STEP and record it in the trail
  return TASK REASON|STEP                 Go back after a change (dev §Returns). Reasons: goal, scope, decision, code, none.
  escalate TASK                          Close the Op on this branch. Open TASK on the same branch with the diff.
  ci [--base REF]                        For CI: check the route of the merge request, the floors, and the Task trailers. Run the project commands`;

function fail(code, message) {
    process.stderr.write(`${message}\n`);
    process.exit(code);
}

/** One step of the process, and the project steps that follow it until the next base step. */
function stepView(effective, id) {
    const at = effective.steps.findIndex((s) => s.id === id);
    if (at < 0) fail(2, `Unknown step "${id}". Steps: ${effective.steps.map((s) => s.id).join(", ")}.`);
    const after = [];
    for (const s of effective.steps.slice(at + 1)) {
        if (s.layer === "base") break;
        after.push(s);
    }
    const ids = [effective.steps[at], ...after].flatMap((s) => s.checks ?? []);
    const unknown = ids.filter((c) => !effective.checks[c]);
    if (unknown.length) fail(1, `Unknown check IDs: ${unknown.join(", ")}. Add them to checks in .mindforge/project.json.`);
    return { step: effective.steps[at], then: after, ...(ids.length ? { run: Object.fromEntries(ids.map((c) => [c, effective.checks[c]])) } : {}) };
}

/** Positional arguments and `--name value` flags. A flag without a value is `true`. */
function parseArgs(argv) {
    const positional = [];
    const flags = {};
    for (let i = 0; i < argv.length; i++) {
        if (!argv[i].startsWith("--")) {
            positional.push(argv[i]);
            continue;
        }
        const name = argv[i].slice(2);
        const next = argv[i + 1];
        if (next === undefined || next.startsWith("--")) flags[name] = true;
        else flags[name] = argv[++i];
    }
    return { positional, flags };
}

function requireTask(code) {
    if (!code || !TASK_CODE.test(code)) fail(2, `Give a task code, for example CR-12.\n\n${USAGE}`);
    return code;
}

function status(root, code) {
    const tasks = code ? [readTask(root, code)].filter((t) => t.stateText) : listTasks(root).filter((t) => !taskEnded(t.stateText));
    if (tasks.length === 0) fail(1, code ? `${code} has no state.md.` : "No open tasks.");
    for (const t of tasks) process.stdout.write(`${taskAnchor(t, "status").join("\n")}\n\n`);
}

const APPROVAL_WORDS = ["approve", "duyệt"];
// NFC: a keyboard can send "ệ" as one code point or as more.
const norm = (text) => text.normalize("NFC").toLowerCase().replace(/\s+/g, " ").trim();
const clean = (text) => text.replace(/\r?\n/g, " ").replace(/\|/g, "/").replace(/"/g, "'").trim();

/**
 * Write the `g1` line from the words of the person (K-03).
 * The words come from the human-turn hook: the last message of the person, after the last change of the plan.
 * The full message must be an approval phrase. A part of a message can have the opposite meaning, such as "không duyệt".
 * `--manual` is for a person in a terminal without that hook. The G2 hook blocks it for an agent.
 */
function approve(root, code, flags) {
    const t = readTask(root, code);
    if (!t.stateText) fail(1, `${code} has no state.md.`);
    const bundle = planBundle(t);
    if (!bundle) fail(1, `${code} has no plan.md.`);
    if (!/^\|\s*g1\s*\|/m.test(t.stateText)) fail(1, `state.md of ${code} has no g1 row in §Header.`);
    // The person approves only the final plan: each required lens is selected and analyzed first.
    const notReady = readinessProblems(t);
    if (notReady.length > 0) fail(1, `G1 is not ready. Fix these, show the final plan, and ask again:\n${notReady.join("\n")}`);
    if (flags.words !== undefined && !flags.manual) fail(2, "Use --words only with --manual. Without it, approve reads the message of the person.");
    let words;
    if (flags.manual) {
        if (typeof flags.words !== "string" || !flags.words.trim()) fail(2, "With --manual, give --words with your exact words.");
        words = `${clean(flags.words)}" manual`;
    } else {
        const turn = humanTurn(t);
        if (!turn) fail(1, `K-03: no message of the person is recorded for ${code}. Show the plan, wait for the answer, then run approve again.`);
        // An analysis that is newer than the message can change the plan, so the person must see the result first.
        for (const file of bundle.files) {
            if (Date.parse(turn.time) < statSync(file).mtimeMs) fail(1, `K-03: the last message of the person (${turn.time}) is older than ${relative(root, file)}. Show the current plan, and wait for the answer.`);
        }
        const phrases = APPROVAL_WORDS.map((word) => `${word} ${code}`);
        const message = norm(turn.prompt).replace(/\.$/, "");
        if (!phrases.some((phrase) => norm(phrase) === message)) {
            fail(1, `K-03: the last message of the person is not a G1 approval. To approve, the person sends only: ${phrases.join(" or ")}. If the person refuses or asks for a change, do not ask for this phrase. Update the plan first.`);
        }
        words = `${clean(turn.prompt)}"`;
    }
    const who = typeof flags.who === "string" ? ` by ${clean(flags.who)}` : "";
    const line = `approved ${new Date().toISOString()} plan ${planHash(bundle.text)} "${words}${who}`;
    writeFileSync(join(t.dir, "state.md"), t.stateText.replace(/^(\|\s*g1\s*\|)[^|\n]*\|/m, `$1 ${line} |`));
    process.stdout.write(`g1: ${line}\n`);
    // approve also ends the approve step, so the agent needs no second call.
    if (existsSync(join(t.dir, "process.json")) && next(root, code).step?.id === "approve") {
        try {
            done(root, code, "approve");
            process.stdout.write(`step approve: done\n`);
        } catch (e) {
            if (!(e instanceof RuntimeError)) throw e;
            process.stdout.write(`step approve: ${e.message}\n`);
        }
    }
    const advice = newSessionAdvice(root, code);
    if (advice) process.stdout.write(`${advice}\n`);
}

function gateCheck(root, code) {
    const t = readTask(root, code);
    if (!t.stateText) fail(1, `${code} has no state.md.`);
    const problems = g1Problems(t);
    if (problems.length > 0) fail(1, problems.join("\n"));
    process.stdout.write(`G1 holds for ${code}.\n`);
}

function git(dir, args) {
    return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"], timeout: 15000 });
}

function scopeCheck(root, code, flags) {
    const planPath = join(readTask(root, code).dir, "plan.md");
    if (!existsSync(planPath)) fail(1, `${code} has no plan.md.`);
    const t = readTask(root, code);
    const entries = readApprovedFiles(readFileSync(planPath, "utf8"));
    let extra = 0;
    for (const { name: repo, path, target } of readRepositoryRows(root)) {
        const branch = taskBranch(path, code);
        try {
            git(path, ["rev-parse", "--verify", "--quiet", branch]);
        } catch {
            continue;
        }
        const base = typeof flags.base === "string" ? flags.base : `origin/${target ?? "main"}`;
        let changed;
        try {
            // --no-renames lists a move as a removal and an addition, so the old path is checked too.
            changed = git(path, ["diff", "--name-only", "--no-renames", `${base}...${branch}`]).split("\n").filter((f) => f && !planPathOf(code).test(f) && !BEFORE_G1.test(f));
        } catch (err) {
            fail(1, `${repo}: git diff ${base}...${branch} failed. ${String(err.stderr ?? err.message).trim()}`);
        }
        const mine = entries.filter((e) => e.repo === repo);
        const outside = changed.filter((f) => !mine.some((e) => matchesEntry(f, e.pattern)));
        const unused = mine.filter((e) => !changed.some((f) => matchesEntry(f, e.pattern)));
        extra += outside.length;
        process.stdout.write(`${repo} (${base}...${branch}): ${changed.length} changed · ${outside.length} outside the list · ${unused.length} approved entries not changed\n`);
        for (const f of outside) process.stdout.write(`  outside: ${repo}/${f}\n`);
        for (const e of unused) process.stdout.write(`  not changed: ${repo}/${e.pattern}\n`);
        for (const r of missingRequiredLenses(t, changed.map((f) => ({ repo, path: f })))) {
            extra += 1;
            process.stdout.write(`  L-11: the diff touches ${repo}/${r.pattern}, and the lens ${r.lens} is not selected\n`);
        }
    }
    if (extra > 0) process.exit(1);
}

function runtime(root, command, rest, flags) {
    const print = (value) => process.stdout.write(`${JSON.stringify(value, null, 2)}\n`);
    try {
        if (command === "ci") {
            const result = ciCheck(root, flags);
            print(result);
            if (result.problems.length) process.exit(1);
            return;
        }
        if (command === "route") {
            const result = route(root, rest[0] ? requireTask(rest[0]) : undefined, flags);
            print(result);
            return;
        }
        const code = requireTask(rest[0]);
        if (command === "start") print(start(root, code, flags));
        if (command === "escalate") print(escalate(root, code, flags));
        if (command === "next") print(guided(root, next(root, code)));
        if (command === "check") {
            if (!rest[1]) fail(2, `Give the step, for example: check ${code} review --sid <SID>`);
            const result = runChecks(root, code, rest[1], flags);
            print(result);
            if (!result.ok) process.exit(1);
        }
        if (command === "return") {
            if (!rest[1]) fail(2, `Give a reason or a step, for example: return ${code} code`);
            print(goBack(root, code, rest[1]));
        }
        if (command === "done") {
            if (!rest[1]) fail(2, `Give the step, for example: done ${code} plan`);
            print(done(root, code, rest[1], flags));
        }
    } catch (err) {
        if (err instanceof RuntimeError) fail(1, err.message);
        throw err;
    }
}

const { positional, flags } = parseArgs(process.argv.slice(2));
const [command, ...rest] = positional;
if (!command || flags.help) fail(command ? 0 : 2, USAGE);

// The install commands run before a manifest exists.
if (command === "install" || command === "upgrade") {
    try {
        await install(flags, { upgrade: command === "upgrade" });
    } catch (err) {
        fail(2, `${command}: ${err.message}`);
    }
    process.exit(0);
}
if (command === "doctor") process.exit(await doctor(flags));

const root = typeof flags.root === "string" ? flags.root : findRoot(process.cwd());
if (!root) fail(2, "No .mindforge/project.json found from this folder. Run from the repository, or pass --root.");

switch (command) {
    case "sync":
        sync(root, { check: Boolean(flags.check) });
        break;
    case "hooks":
        installGitHooks(root);
        break;
    case "status":
        status(root, rest[0] ? requireTask(rest[0]) : undefined);
        break;
    case "approve":
        approve(root, requireTask(rest[0]), flags);
        break;
    case "gate-check":
        gateCheck(root, requireTask(rest[0]));
        break;
    case "scope-check":
        scopeCheck(root, requireTask(rest[0]), flags);
        break;
    case "start":
    case "route":
    case "next":
    case "done":
    case "escalate":
    case "return":
    case "ci":
    case "check":
        runtime(root, command, rest, flags);
        break;
    case "resolve": {
        const { problems, process: effective } = resolveProcess(join(root, ".mindforge", "harness"), readProject(root));
        if (problems.length) fail(1, problems.map((p) => `.mindforge/project.json: ${p}`).join("\n"));
        process.stdout.write(`${JSON.stringify(typeof flags.step === "string" ? stepView(effective, flags.step) : effective, null, 2)}\n`);
        break;
    }
    default:
        fail(2, `Unknown command "${command}".\n\n${USAGE}`);
}
