// Shared readers for the hooks and the CLI. This file is the single source for the task files.
// A task is found from its git branch: `task/<TASK>`, or a branch that `mf start` bound. There are no session locks.

import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { existsSync, readdirSync, readFileSync, realpathSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";

export const DEFAULT_PROTECTED = ["main", "master", "develop"];
const CHECKBOX = /^([ \t]*- )\[[ xX]\]/gm;
const TASK_BRANCH = /^task\/((?:[A-Za-z][A-Za-z0-9_]*-)*?\d+(?:-\d+)*)(?=[-/]|$)/;
const PATCH_FILE = /^\*\*\* (?:Add File|Update File|Delete File|Move to): (.+)$/gm;
const SHELL_WRAPPER = /^(?:\/bin\/|\/usr\/bin\/)?(?:bash|sh|zsh|dash)$/;
const G1_LINE = /^approved (\S+) plan ([0-9a-f]{12}) /;

// The steps before G1 commit the code map here. G1 does not cover it.
export const BEFORE_G1 = /^\.mindforge\/custom\/memory\//;
// A task does not change these files (K-20). The project owns `custom/`, so a task changes it through approved files.
export const COMPANY_FILES = /^\.mindforge\/(harness\/|project\.json$)/;

// `mf escalate` keeps the Op branch name in the local config of the task branch. commit-msg writes it as `Escalated-from`.
export const escalatedFromKey = (branch) => `branch.${branch}.mindforgeEscalatedFrom`;
// `mf.mjs start` binds a branch of any name to a task with this key.
export const taskKey = (branch) => `branch.${branch}.mindforgeTask`;
export const TASK_CODE = /^(?:[A-Za-z][A-Za-z0-9_]*-)*\d+(?:-\d+)*$/;

export function patchFiles(patch) {
    return typeof patch === "string" ? [...patch.matchAll(PATCH_FILE)].map((m) => m[1].trim()) : [];
}

/**
 * The hook input in one shape for every tool. Claude Code is the reference shape.
 * Codex CLI gives `apply_patch` text in `tool_input.command`, and a shell call can give an argument list.
 * After this, `tool_input.file_paths` lists every file that an edit tool changes.
 */
export function normalizeInput(input) {
    if (!input || typeof input !== "object") return input;
    const tool = input.tool_input ?? {};
    if (Array.isArray(tool.command)) {
        const argv = tool.command;
        tool.command = SHELL_WRAPPER.test(argv[0] ?? "") && /^-[a-z]*c$/.test(argv[1] ?? "") ? argv.slice(2).join(" ") : argv.join(" ");
    }
    const patch = tool.patch ?? tool.patchText ?? (input.tool_name === "apply_patch" ? tool.command : undefined);
    const single = tool.file_path ?? tool.notebook_path ?? tool.filePath;
    const paths = [...(single ? [single] : []), ...patchFiles(patch)];
    if (paths.length > 0) tool.file_paths = paths;
    input.tool_input = tool;
    return input;
}

export function readInput() {
    try {
        return normalizeInput(JSON.parse(readFileSync(0, "utf8")));
    } catch {
        return null;
    }
}

export function readText(path) {
    return existsSync(path) ? readFileSync(path, "utf8") : "";
}

// `mf ci` reads the overlay of the target branch, so a merge request cannot change the policy that judges it.
let pinnedProject = null;
export function pinProject(project) {
    pinnedProject = project;
}

/** The project overlay `.mindforge/project.json` (ARCHITECTURE §7), or an empty object. Hooks read project facts only from it. */
export function readProject(root) {
    if (pinnedProject) return pinnedProject;
    try {
        return JSON.parse(readFileSync(join(root, ".mindforge", "project.json"), "utf8"));
    } catch {
        return {};
    }
}

export function hasProject(dir) {
    return existsSync(join(dir, ".mindforge", "project.json"));
}

/** True if a value is empty, `TODO`, or a `<name>` slot. An install writes `TODO` when it cannot find a value. */
export function isOpen(value) {
    return typeof value !== "string" || value.trim() === "" || /^TODO\b/.test(value.trim()) || value.trim().startsWith("<");
}

/** The repository root: the tool value, else the nearest folder with `.mindforge/project.json`. */
export function projectRoot(input) {
    const start = input?.cwd || process.cwd();
    return process.env.CLAUDE_PROJECT_DIR || process.env.MINDFORGE_PROJECT_DIR || findRoot(start) || start;
}

/** The nearest folder with `.mindforge/project.json`. A worktree outside the repository folder asks git for the main worktree. */
export function findRoot(start) {
    const up = (dir) => {
        for (let d = resolve(dir); ; d = dirname(d)) {
            if (hasProject(d)) return d;
            if (dirname(d) === d) return null;
        }
    };
    const found = up(start);
    if (found) return found;
    const main = gitInfo(join(resolve(start), "x"))?.mainRoot;
    return main ? up(main) : null;
}

export function tasksDir(root) {
    return join(root, ".mindforge", "tasks");
}

export function sectionLines(text, heading) {
    const lines = text.split("\n");
    const start = lines.findIndex((line) => line.trim().toLowerCase() === `## ${heading.toLowerCase()}`);
    if (start < 0) return [];
    const end = lines.findIndex((line, i) => i > start && line.startsWith("## "));
    return lines.slice(start + 1, end < 0 ? undefined : end);
}

/**
 * The value of one `| key | value |` row, or null. A cell can hold an escaped `\\|`.
 * A template placeholder counts as empty: a value with a `<name>` slot, or a list of options such as `NEW \\| REWORK`.
 */
export function stateValue(text, key) {
    const row = new RegExp(`^\\|\\s*${key}\\s*\\|\\s*((?:[^|\\\\]|\\\\.)*)\\|`, "im").exec(text);
    const value = row?.[1].trim() ?? "";
    return value && !/<[^<>\s][^<>]*>/.test(value) && !value.includes("\\|") ? value : null;
}

/** Lens IDs from the `lenses` row, for example "security (always), load (batch job)". */
export function selectedLenses(value) {
    const ids = (value ?? "").replace(/\([^()]*\)/g, "").split(/[,·]/);
    return ids.map((part) => /^\s*([a-z][a-z0-9-]*)/i.exec(part)?.[1].toLowerCase()).filter(Boolean);
}

/** The plan hash. Every checkbox becomes `[ ]`, so a tick does not change it. */
export function planHash(planText) {
    return createHash("sha256").update(planText.replace(CHECKBOX, "$1[ ]")).digest("hex").slice(0, 12);
}

// The plan files of a task, as repository paths. Git keeps them and ignores the other task files, so CI can check the plan.
export const planPathOf = (code) => new RegExp(`^\\.mindforge/tasks/${code.replace(/[.+?^${}()|[\]\\]/g, "\\$&")}/(plan\\.md|proposal\\.md|design\\.md|tasks\\.md|specs/.+)$`);
export const TASKS_IGNORE = ["/.mindforge/tasks/*/*", "!/.mindforge/tasks/*/plan.md", "!/.mindforge/tasks/*/proposal.md", "!/.mindforge/tasks/*/design.md", "!/.mindforge/tasks/*/tasks.md", "!/.mindforge/tasks/*/specs/"];

// The plan files that G1 approves, in the task folder. Other task files, such as state.md and evidence/, stay outside.
const PLAN_FILES = ["plan.md", "proposal.md", "design.md", "tasks.md"];
// A HIGH or CRITICAL task also needs the full change files. A lower risk needs only plan.md.
export const PLAN_REQUIRED = ["proposal.md", "tasks.md"];
const FULL_PLAN_RISKS = ["HIGH", "CRITICAL"];
const RISKS = ["LOW", "MEDIUM", ...FULL_PLAN_RISKS];

export function filesBelow(dir) {
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
        .flatMap((d) => (d.isDirectory() ? filesBelow(join(dir, d.name)) : [join(dir, d.name)]))
        .sort();
}

/**
 * The text that G1 approves: the plan files and `specs/` of the task.
 * `files` are absolute paths, so `approve` can compare their times with the message of the person.
 */
export function planBundle(t) {
    const planPath = join(t.dir, "plan.md");
    if (!existsSync(planPath)) return null;
    const files = [...PLAN_FILES.map((f) => join(t.dir, f)).filter((f) => existsSync(f)), ...filesBelow(join(t.dir, "specs"))];
    const text = files.map((f) => `--- ${normPath(relative(t.dir, f))}\n${readFileSync(f, "utf8")}`).join("\n");
    return { planText: readFileSync(planPath, "utf8"), files, text };
}

/** The G1 line of `state.md`: `approved <ISO> plan <hash> "<words>"`, or null. */
export function g1Approval(stateText) {
    const m = G1_LINE.exec(stateValue(stateText, "g1") ?? "");
    return m ? { time: m[1], hash: m[2] } : null;
}

export function readTask(root, code) {
    const dir = join(tasksDir(root), code);
    return { task: code, dir, root, stateText: readText(join(dir, "state.md")) };
}

export function listTasks(root) {
    const dir = tasksDir(root);
    if (!existsSync(dir)) return [];
    return readdirSync(dir, { withFileTypes: true })
        .filter((d) => d.isDirectory())
        .map((d) => readTask(root, d.name))
        .filter((t) => t.stateText);
}

/** The events of `trail.jsonl` of a task. A line that is not JSON is skipped. `mf.mjs` writes it; the G2 hook adds only `skill` events. */
export function readTrailEvents(dir) {
    return readText(join(dir, "trail.jsonl")).split("\n").filter(Boolean).flatMap((line) => {
        try {
            return [JSON.parse(line)];
        } catch {
            return [];
        }
    });
}

const OPEN_EVENTS = new Set(["start", "return", "escalate"]);

/**
 * True if the runtime closed the task: its newest open-or-close event is `close`.
 * `done` writes `close` only after the last step of the process of the task, so the steps that the project adds count too.
 * `return` after a close opens the task again, for example for comments on the merge request.
 * The agent can edit the `stage` row of `state.md`, so the gates do not read it.
 * A task with no trail and no process.json is from a harness before the runtime. Only its `stage` row can tell.
 */
export function taskEnded(t) {
    const events = readTrailEvents(t.dir).filter((e) => e.event === "close" || OPEN_EVENTS.has(e.event));
    if (events.length > 0) return events.at(-1).event === "close";
    if (existsSync(join(t.dir, "process.json")) || existsSync(join(t.dir, "trail.jsonl"))) return false;
    return /^DELIVERED\b/i.test(stateValue(t.stateText ?? "", "stage") ?? "");
}

/**
 * The G1 problem of a task that `mf.mjs start` started but that has no `state.md` yet, as "RULE: text", or null.
 * The start writes `process.json` and the trail. Without this check, the gates would treat the task as no task.
 * A task folder without `process.json` is not started by the runtime, so it stays outside the gates, as before.
 */
export function startedProblem(t) {
    if (t.stateText || !existsSync(join(t.dir, "process.json"))) return null;
    return `K-03: ${t.task} is started, but .mindforge/tasks/${t.task}/state.md is missing. Write it in the step 'start', then plan, then ask for G1.`;
}

/**
 * The problems that stop G1 before approval: plan files, risk, the security lens, and required lenses.
 * `mf.mjs approve` refuses while one exists, so the person approves only the final plan.
 */
export function readinessProblems(t) {
    const out = [];
    const lenses = selectedLenses(stateValue(t.stateText, "lenses"));
    if (!lenses.includes("security")) {
        out.push(`K-14: the lenses row of ${t.task} does not hold security. Select the lenses in the step 'plan'.`);
    }
    const bundle = planBundle(t);
    if (!bundle) {
        out.push(`K-03: ${t.task} has no plan.md.`);
        return out;
    }
    const { planText } = bundle;
    const risk = String(stateValue(t.stateText, "risk") ?? "").trim().toUpperCase();
    if (!RISKS.includes(risk)) out.push(`K-03: the risk row of ${t.task} is not one of Low, Medium, High, Critical. Set it in the step 'plan'.`);
    if (FULL_PLAN_RISKS.includes(risk)) {
        for (const file of PLAN_REQUIRED) {
            if (!existsSync(join(t.dir, file))) out.push(`K-03: the risk of ${t.task} is ${risk}, so it needs ${file}. Write it in the step 'plan'.`);
        }
    }
    const decided = decisionLenses(planText);
    const entries = readApprovedFiles(planText);
    for (const r of requiredLenses(t.root).filter((r) => !decided.has(r.lens) && entries.some((e) => e.repo === r.repo && scopesOverlap(e.pattern, r.pattern)))) {
        out.push(`L-11: the approved files touch ${r.repo}/${r.pattern}, so the manifest requires the lens ${r.lens}. Use it, and name it in a filled row of plan.md §Decisions.`);
    }
    return out;
}

/**
 * The lens IDs of the filled rows in plan.md §Decisions. A row needs its Chosen and Reason cells.
 * It proves that a decision row names the lens, not that the decision is good. The person judges that at G1.
 */
export function decisionLenses(planText) {
    const lines = sectionLines(planText.replace(/<!--[\s\S]*?-->/g, ""), "Decisions").map((l) => l.trim());
    const cells = (line) => line.split(/(?<!\\)\|/).slice(1, -1).map((c) => c.trim());
    const isFilled = (v) => Boolean(v) && !/^<.*>$/.test(v);
    const start = lines.findIndex((l) => /^\|\s*Point\s*\|\s*Lens\s*\|\s*Chosen\s*\|\s*Reason\s*\|/i.test(l));
    const ids = new Set();
    if (start < 0) return ids;
    for (const line of lines.slice(start + 2)) {
        if (!line.startsWith("|")) break;
        const [, lens, chosen, reason] = cells(line);
        if (isFilled(chosen) && isFilled(reason)) selectedLenses(lens).forEach((id) => ids.add(id));
    }
    return ids;
}

/**
 * The reasons that product files cannot change yet, as "RULE: text". Empty means G1 holds.
 */
export function g1Problems(t) {
    const approval = g1Approval(t.stateText);
    const out = approval ? [] : [`K-03: ${t.task} has no G1 approval in state.md. Finish the step 'plan', then ask for G1.`];
    out.push(...readinessProblems(t));
    const bundle = planBundle(t);
    if (approval && bundle) {
        const now = planHash(bundle.text);
        if (now !== approval.hash) {
            out.push(`K-04: the plan of ${t.task} (plan.md, proposal.md, design.md, tasks.md, specs/) changed after G1 (approved ${approval.hash}, now ${now}). Show the change to the person and ask for G1 again.`);
        }
    }
    return out;
}

export function g1Status(t) {
    const approval = g1Approval(t.stateText);
    if (!approval) return "not approved";
    const bundle = planBundle(t);
    if (!bundle) return `approved ${approval.hash}, plan.md missing`;
    const now = planHash(bundle.text);
    return now === approval.hash ? `approved ${approval.hash}, plan matches` : `approved ${approval.hash}, plan changed (now ${now})`;
}

/** Short anchor for a new session or after a compaction: the task, the step, and the files to read again. */
export function taskAnchor(t, event) {
    const row = (key) => stateValue(t.stateText, key) ?? "—";
    return [
        `Task ${t.task} on branch ${taskBranch(t.root, t.task)} (event: ${event}).`,
        `- role ${row("role")} · mode ${row("mode")} · stage ${row("stage")} · baseline ${row("baseline")}`,
        `- G1: ${g1Status(t)}`,
        `- Before the next action, read .mindforge/harness/core/kernel.md and .mindforge/tasks/${t.task}/state.md.`,
        ...(existsSync(join(t.dir, "process.json")) ? [`- The next step: node .mindforge/harness/bin/mf.mjs next ${t.task}`] : []),
        "- The chat summary is not a source. The task files are the source.",
    ];
}

/**
 * Git facts for the worktree that holds `path`, or null outside git.
 * The file can be new, so start at the nearest folder that exists.
 */
export function gitInfo(path) {
    let dir = dirname(path);
    while (!existsSync(dir) && dirname(dir) !== dir) dir = dirname(dir);
    let out;
    try {
        out = execFileSync(
            "git",
            ["-C", dir, "rev-parse", "--abbrev-ref", "HEAD", "--show-toplevel", "--path-format=absolute", "--git-common-dir"],
            { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 3000 },
        ).split("\n");
    } catch {
        return null;
    }
    const [branch, top, commonDir] = out.map((line) => line.trim());
    if (!branch || !top || !commonDir) return null;
    // Git prints real paths. Resolve the folder in the same way before the compare.
    const realPath = join(realpathSync(dir), relative(dir, path));
    return {
        branch,
        top,
        relPath: relative(top, realPath).split(sep).join("/"),
        mainRoot: existsSync(commonDir) ? realpathSync(dirname(commonDir)) : dirname(commonDir),
    };
}

export function currentBranch(dir) {
    try {
        return execFileSync("git", ["-C", dir, "rev-parse", "--abbrev-ref", "HEAD"], {
            encoding: "utf8",
            stdio: ["ignore", "pipe", "ignore"],
            timeout: 3000,
        }).trim();
    } catch {
        return null;
    }
}

function gitOut(dir, args) {
    try {
        return execFileSync("git", ["-C", dir, ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 3000 }).trim();
    } catch {
        return null;
    }
}

/**
 * The task code of a branch, or null. A branch that `start` bound to a task wins; else `task/<TASK>` gives the code.
 * A description can look like part of the code, as in `task/CR-12-2-steps`, so the longest local task code wins.
 * @param dir - The repository of the branch. The default is the project root.
 */
export function taskOfBranch(branch, root, dir = root) {
    const bound = branch && branch !== "HEAD" && dir ? gitOut(dir, ["config", "--get", taskKey(branch)]) : null;
    if (bound) return bound;
    const found = TASK_BRANCH.exec(branch ?? "")?.[1] ?? null;
    if (!found || !root) return found;
    const rest = branch.slice("task/".length);
    const ends = [...rest.matchAll(/[-/]|$/g)].map((m) => m.index).reverse();
    const local = ends.map((end) => rest.slice(0, end)).find((code) => TASK_CODE.test(code) && existsSync(join(tasksDir(root), code, "state.md")));
    return local ?? found;
}

export function taskSource(root) {
    const source = readProject(root).source ?? {};
    const type = isOpen(source.type) ? null : source.type;
    return { source: type, server: type === "mindforge" && !isOpen(source.server) ? source.server : null };
}

/** The branch of a task in a repository: the branch bound to it, else `task/<TASK>`. */
export function taskBranch(dir, code) {
    const lines = (gitOut(dir, ["config", "--get-regexp", "^branch\\..*\\.mindforgetask$"]) ?? "").split("\n");
    const hit = lines.map((l) => /^branch\.(.+)\.mindforgetask (.+)$/.exec(l)).find((m) => m?.[2] === code);
    return hit?.[1] ?? `task/${code}`;
}

export function readRepositoryRows(root) {
    return (readProject(root).repositories ?? [])
        .filter((r) => !isOpen(r?.name) && !isOpen(r?.path))
        .map((r) => {
            const full = resolve(root, r.path);
            return { name: r.name, path: existsSync(full) ? realpathSync(full) : full, target: isOpen(r.target) ? null : r.target };
        });
}

export function protectedBranches(root) {
    return new Set([...DEFAULT_PROTECTED, ...readRepositoryRows(root).map((r) => r.target).filter(Boolean)]);
}

export function manifestCommand(root, key) {
    const command = readProject(root).commands?.[key];
    return isOpen(command) ? null : command;
}

/** A path in one form: forward slashes, no `./`, no leading or double slash, no trailing slash. */
export function normPath(p) {
    return String(p ?? "").replace(/\\/g, "/").replace(/\/{2,}/g, "/").replace(/^(\.\/)+/, "").replace(/^\/+/, "").replace(/\/+$/, "");
}

/** `plan.md` §Approved files as `{ repo, pattern }`. Format: `- <repo>/<path or glob>`. */
export function readApprovedFiles(planText) {
    return sectionLines(planText, "Approved files")
        .map((line) => /^\s*-\s+`?([^`\s]+)`?/.exec(line)?.[1])
        .filter((entry) => entry && !entry.startsWith("<") && entry.includes("/"))
        .map((entry) => {
            const cut = entry.indexOf("/");
            return { repo: entry.slice(0, cut), pattern: normPath(entry.slice(cut + 1)) };
        });
}

/**
 * The required lenses of the project (L-11): `{ lens, repo, pattern, reason }`.
 * The scope is a project path, not a word list, so the rule stays the same in every language.
 */
export function requiredLenses(root) {
    return (readProject(root).required_lenses ?? [])
        .filter((r) => /^[a-z][a-z0-9-]*$/.test(r?.lens ?? "") && String(r.scope ?? "").includes("/"))
        .map((r) => {
            const cut = r.scope.indexOf("/");
            return { lens: r.lens, repo: r.scope.slice(0, cut), pattern: normPath(r.scope.slice(cut + 1)), reason: r.reason ?? "" };
        });
}

/** Required lens rows that can never apply. Without this check, a wrong row turns L-11 off without a message. */
export function lensPolicyProblems(root) {
    const project = readProject(root);
    const repos = readRepositoryRows(root).map((r) => r.name);
    const own = (project.lenses ?? []).map((l) => l.id);
    return (project.required_lenses ?? []).flatMap(({ lens = "", scope = "" }) => {
        const repo = scope.split("/")[0];
        const out = [];
        if (!own.includes(lens) && (!/^[a-z][a-z0-9-]*$/.test(lens) || !existsSync(join(root, ".mindforge", "harness", "core", "lenses", `${lens}.md`)))) out.push(`L-11: there is no lens "${lens}"`);
        if (!scope.includes("/")) out.push(`L-11: the scope "${scope}" of ${lens} is not <repo>/<path>`);
        else if (!repos.includes(repo)) out.push(`L-11: "${repo}" is not in repositories (scope "${scope}" of ${lens})`);
        return out;
    });
}

/**
 * True if one file can match both patterns. It uses the same rules as `matchesEntry`:
 * `*` stays in one folder, `**` crosses folders, and a path without a glob is a file or a folder. An empty pattern is the whole repository.
 */
export function scopesOverlap(a, b) {
    const forms = (p) => (p === "" ? ["**"] : p.includes("*") ? emptyFolderForms(p) : [p, `${p}/**`]);
    return forms(a).some((x) => forms(b).some((y) => globsMeet(x, y)));
}

/** The forms of a glob in which each double star that stands for whole folders is there or matches no folder. */
function emptyFolderForms(pattern) {
    const [head, ...rest] = pattern.replace(/(\*\*\/)+/g, "**/").split(/(?<=^|\/)\*\*\//);
    const forms = rest.reduce((list, part) => list.flatMap((p) => [`${p}**/${part}`, `${p}${part}`]), [head]);
    return forms.flatMap((p) => (p.endsWith("/**") ? [p, p.slice(0, -3)] : [p]));
}

function globsMeet(a, b) {
    const [x, y] = [a, b].map((p) => p.match(/\*\*|[\s\S]/g) ?? []);
    const isGlob = (t) => t === "*" || t === "**";
    const takes = (t, c) => t === "**" || (t === "*" && c !== "/");
    const seen = new Map();
    const meet = (i, j) => {
        if (i === x.length && j === y.length) return true;
        const key = `${i},${j}`;
        if (seen.has(key)) return seen.get(key);
        const [p, q] = [x[i], y[j]];
        // A glob can match nothing, or take one plain character of the other side.
        const found =
            (isGlob(p) && (meet(i + 1, j) || (q !== undefined && !isGlob(q) && takes(p, q) && meet(i, j + 1)))) ||
            (isGlob(q) && (meet(i, j + 1) || (p !== undefined && !isGlob(p) && takes(q, p) && meet(i + 1, j)))) ||
            (p !== undefined && p === q && !isGlob(p) && meet(i + 1, j + 1));
        seen.set(key, found);
        return found;
    };
    return meet(0, 0);
}

/** The rows of the lens router: [lens, file, index, signals]. */
export function lensRows(root) {
    const router = sectionLines(readText(join(root, ".mindforge", "harness", "core", "lenses", "README.md")), "Router");
    return router.map((l) => l.split("|").slice(1, -1).map((c) => c.trim())).filter((c) => c.length >= 3 && /^[a-z][a-z0-9-]*$/.test(c[0]));
}

export function lensIndex(root) {
    const rows = lensRows(root);
    if (rows.length === 0) return [];
    const file = "`.mindforge/harness/core/lenses/<lens>.md`";
    const how = `read ${file} and apply its questions before you edit.`;
    const lines = [
        `Harness lenses. If a change matches a signal, ${how}`,
        ...rows.map((c) => `- ${c[0]}: ${c[2]}`),
    ];
    const required = requiredLenses(root);
    if (required.length > 0) lines.push("Required by this project:", ...required.map((r) => `- ${r.lens} for ${r.repo}/${r.pattern}${r.reason ? ` (${r.reason})` : ""}`));
    return lines;
}

export const esc = (s) => s.replace(/[.+?^${}()|[\]\\]/g, "\\$&");

/**
 * A path glob as a regular expression. The hooks, the runtime, and CI all use it, so one pattern has one meaning.
 * A double star for whole folders also matches no folder, so a migrations floor matches `migrations/a.sql`.
 */
export function globRe(pattern) {
    if (!pattern.includes("*")) return new RegExp(`^${esc(pattern)}(/.*)?$`);
    const source = pattern
        .split(/((?<=^|\/)\*\*\/|\/\*\*$|\*\*|\*)/)
        .map((part) => ({ "**/": "(?:.*/)?", "/**": "(?:/.*)?", "**": ".*", "*": "[^/]*" })[part] ?? esc(part))
        .join("");
    return new RegExp(`^${source}$`);
}

/** True if `relPath` is the entry, is inside the entry folder, or matches the entry glob. */
export function matchesEntry(relPath, pattern) {
    return globRe(pattern).test(relPath);
}

export function isInside(path, folder) {
    return path.startsWith(folder + sep);
}

/** The last message of the person for a task, from the human-turn hook, or null. */
export function humanTurn(t) {
    try {
        const data = JSON.parse(readText(join(t.dir, "human-turn")));
        return typeof data?.prompt === "string" && typeof data?.time === "string" ? data : null;
    } catch {
        return null;
    }
}

/** Approved `g1` lines in a text. The G1 hook uses it to stop an agent that writes the line by hand. */
export function g1Lines(text) {
    return [...String(text ?? "").matchAll(/^\|\s*g1\s*\|\s*(approved [^|\n]*)\|/gim)].map((m) => m[1].trim());
}
