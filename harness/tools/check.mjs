#!/usr/bin/env node
// Maintainer check for the harness text and code. Run it before each harness change (SPEC §7).
// It is deterministic and has no dependencies. It does not prove that the meaning is right.
//
// Usage: node tools/check.mjs [--all]
//   --all  also list each warning. Without it, warnings show as counts.
// Exit codes: 0 no errors · 1 errors.
//
// To add a check, add one entry to CHECKS. Each check returns findings: { file, line, msg }.

import { spawnSync } from "node:child_process";
import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { definitionErrors, validate } from "../bin/contracts.mjs";

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), "..");

const CONFIG = {
    // Files without harness front matter: tool formats, pointer files, the change log.
    noFrontMatter: [/^CHANGELOG\.md$/, /-snippet\.md$/, /^adapters\/claude\/claude-rules\.md$/, /^adapters\/[^/]+\/agents\//, /^adapters\/[^/]+\/skills\//, /^packs\/[^/]+\/skills\//],
    // Files whose rule IDs are history, not live references.
    noReferenceCheck: [/^CHANGELOG\.md$/, /^ARCHITECTURE\.md$/],
    kinds: ["kernel", "flow", "profile", "source", "lens", "lens-router", "template", "adapter", "meta"],
    statuses: ["draft", "active", "deprecated"],
    loads: ["always", "on-demand", "never-at-runtime"],
    kindKeys: {
        kernel: ["prefix"],
        "lens-router": ["prefix"],
        flow: ["prefix", "role"],
        profile: ["flows"],
        lens: ["prefix"],
        template: ["artifact", "written_in"],
    },
    lensHeadings: ["Purpose", "Situation", "Questions", "Output"],
    lensMaxQuestions: 6,
    // Rule tables: the prefix and the file that defines it.
    ruleOwners: { K: "core/kernel.md", C: "core/flows/contract.md", L: "core/lenses/README.md" },
    // Runtime words: the files that an agent can load, so not `load: never-at-runtime`.
    // A task loads the kernel, one flow, and only the selected lenses. So each lens has its own cap.
    // The runtime cap limits the size of the whole catalogue.
    // runtime 12000: the dev flow writes the change files of a task (0.10.0).
    // runtime 12500: the integration and ui lenses. A task reads a lens only when a signal selects it.
    budgets: { kernel: 1500, flow: 3500, lens: 400, runtime: 12500 },
    totalSkip: [/^CHANGELOG\.md$/, /^ARCHITECTURE\.md$/],
    contract: {
        "core/templates/state.md": ["| g1 |", "| lenses |", "| stage |", "| role |"],
        "core/templates/plan.md": ["## Approved files", "## Decisions", "| Point | Lens | Chosen | Reason |"],
        "core/lenses/README.md": ["## Router", "| Lens | File | Index | Signals |"],
    },
    // A skill description loads in every session, and the body loads at each use. Keep both short.
    skillBudgets: { description: 40, body: 300 },
    sharedSnippets: ["adapters/claude/claude-rules.md", "adapters/codex/agents-md-snippet.md"],
    sharedSections: ["### Code comments (default)"],
    steWords: { utilize: "use", commence: "start", terminate: "stop", halt: "stop", ensure: "make sure", leverage: "use", "in order to": "to" },
    steMaxWords: 25,
};

// ---------- Load files ----------

function walk(dir) {
    // Skip hidden folders. `.github/` holds reference clones, not harness files.
    return readdirSync(dir).filter((name) => !name.startsWith(".") && name !== "node_modules").flatMap((name) => {
        const full = join(dir, name);
        return statSync(full).isDirectory() ? walk(full) : [full];
    });
}

const FILES = walk(ROOT).map((f) => relative(ROOT, f).split(sep).join("/"));
const MD = FILES.filter((f) => f.endsWith(".md"));
const TEXT = new Map(FILES.filter((f) => /\.(md|mjs|json|toml|rules)$/.test(f)).map((f) => [f, readFileSync(join(ROOT, f), "utf8")]));
const matchAny = (list, f) => list.some((re) => re.test(f));

function frontMatter(file) {
    const m = /^---\n([\s\S]*?)\n---\n/.exec(TEXT.get(file) ?? "");
    if (!m) return null;
    const data = {};
    for (const line of m[1].split("\n")) {
        const kv = /^([a-z_]+):\s*(.*)$/.exec(line);
        if (kv) data[kv[1]] = kv[2].trim();
    }
    return data;
}

function body(file) {
    return (TEXT.get(file) ?? "").replace(/^---\n[\s\S]*?\n---\n/, "");
}

function words(text) {
    return text.replace(/```[\s\S]*?```/g, " ").split(/\s+/).filter(Boolean).length;
}

function lineOf(file, needle) {
    const i = (TEXT.get(file) ?? "").split("\n").findIndex((l) => l.includes(needle));
    return i < 0 ? 1 : i + 1;
}

function runtimeWords() {
    // A pack skill is not harness flow text. Its own budget is in the check "packs".
    const all = MD.filter((f) => /^(core|adapters|packs)\//.test(f) && !/^packs\/[^/]+\/skills\//.test(f) && frontMatter(f)?.load !== "never-at-runtime").reduce((sum, f) => sum + words(TEXT.get(f)), 0);
    // A shared section has one copy in each pointer file, and a tool loads one pointer file. Count it once.
    const shared = (f, heading) => words(`${heading}\n${TEXT.get(f)?.split(`\n${heading}\n`)[1]?.split("\n#")[0] ?? ""}`);
    const copies = CONFIG.sharedSnippets.slice(1).reduce((sum, f) => sum + CONFIG.sharedSections.reduce((n, h) => n + shared(f, h), 0), 0);
    return all - copies;
}

function definedRules() {
    const out = new Map();
    for (const [prefix, file] of Object.entries(CONFIG.ruleOwners)) {
        for (const m of (TEXT.get(file) ?? "").matchAll(new RegExp(`^\\| (${prefix}-\\d{2}) \\|`, "gm"))) {
            out.set(m[1], (out.get(m[1]) ?? 0) + 1);
        }
    }
    return out;
}

// ---------- Checks ----------

// ---------- Contracts ----------

function parseJson(file, out) {
    try {
        return JSON.parse(TEXT.get(file));
    } catch (error) {
        out.push({ file, line: 1, msg: `not JSON: ${error.message}` });
        return null;
    }
}

const CHECKS = [
    ["front-matter", () => {
        const out = [];
        const ids = new Map();
        for (const f of MD.filter((f) => !matchAny(CONFIG.noFrontMatter, f))) {
            const fm = frontMatter(f);
            if (!fm) {
                out.push({ file: f, line: 1, msg: "no front matter" });
                continue;
            }
            for (const key of ["id", "kind", "version", "status"]) if (!fm[key]) out.push({ file: f, line: 1, msg: `front matter has no ${key}` });
            if (fm.kind && !CONFIG.kinds.includes(fm.kind)) out.push({ file: f, line: 1, msg: `unknown kind ${fm.kind}` });
            if (fm.status && !CONFIG.statuses.includes(fm.status)) out.push({ file: f, line: 1, msg: `unknown status ${fm.status}` });
            if (fm.load && !CONFIG.loads.includes(fm.load)) out.push({ file: f, line: 1, msg: `unknown load ${fm.load}` });
            if (fm.version && !/^\d+\.\d+\.\d+$/.test(fm.version)) out.push({ file: f, line: 1, msg: `version ${fm.version} is not semver` });
            for (const key of CONFIG.kindKeys[fm.kind] ?? []) if (!fm[key]) out.push({ file: f, line: 1, msg: `kind ${fm.kind} needs ${key}` });
            if (fm.id) {
                if (ids.has(fm.id)) out.push({ file: f, line: 1, msg: `id ${fm.id} is also in ${ids.get(fm.id)}` });
                ids.set(fm.id, f);
            }
        }
        return out;
    }],

    ["rule-definitions", () => {
        const out = [];
        for (const [id, count] of definedRules()) {
            if (count > 1) out.push({ file: CONFIG.ruleOwners[id[0]], line: lineOf(CONFIG.ruleOwners[id[0]], `| ${id} |`), msg: `${id} is defined ${count} times` });
        }
        return out;
    }],

    ["rule-references", () => {
        const out = [];
        const defined = definedRules();
        for (const [f, text] of TEXT) {
            if (matchAny(CONFIG.noReferenceCheck, f) || f === "tools/check.mjs") continue;
            text.split("\n").forEach((line, i) => {
                for (const m of line.matchAll(/\b([KCL]-\d{2})\b/g)) {
                    if (!defined.has(m[1])) out.push({ file: f, line: i + 1, msg: `${m[1]} is not defined` });
                }
            });
        }
        return out;
    }],

    ["paths", () => {
        const out = [];
        const roots = /^(core|hooks|bin|adapters|packs|tools)\//;
        for (const f of MD.filter((f) => !matchAny(CONFIG.noReferenceCheck, f))) {
            body(f).split("\n").forEach((line, i) => {
                for (const m of line.matchAll(/`(?:\.mindforge\/harness\/)?([a-z][\w./-]*)`/g)) {
                    const path = m[1].replace(/[.,:]$/, "");
                    if (!roots.test(path) || path.includes("<") || path.includes("*")) continue;
                    if (!existsSync(join(ROOT, path))) out.push({ file: f, line: i + 1, msg: `path ${path} does not exist` });
                }
            });
        }
        return out;
    }],

    ["contract", () => {
        const out = [];
        for (const [file, needles] of Object.entries(CONFIG.contract)) {
            for (const needle of needles) if (!(TEXT.get(file) ?? "").includes(needle)) out.push({ file, line: 1, msg: `the hooks read "${needle}", but the template has none` });
        }
        return out;
    }],

    ["versions", () => {
        const out = [];
        const pkg = JSON.parse(TEXT.get("package.json")).version;
        for (const f of ["core/kernel.md", "README.md"]) {
            const v = frontMatter(f)?.version;
            if (v !== pkg) out.push({ file: f, line: 1, msg: `version ${v} differs from package.json ${pkg}` });
        }
        return out;
    }],

    ["lenses", () => {
        const out = [];
        const router = TEXT.get("core/lenses/README.md") ?? "";
        const flowPrefixes = new Set(MD.filter((f) => frontMatter(f)?.kind === "flow").map((f) => frontMatter(f).prefix));
        const prefixes = new Map();
        for (const f of MD.filter((f) => frontMatter(f)?.kind === "lens")) {
            const fm = frontMatter(f);
            const text = body(f);
            for (const h of CONFIG.lensHeadings) if (!new RegExp(`^## ${h}$`, "m").test(text)) out.push({ file: f, line: 1, msg: `lens has no heading ${h}` });
            if (prefixes.has(fm.prefix)) out.push({ file: f, line: 1, msg: `lens prefix ${fm.prefix} is also in ${prefixes.get(fm.prefix)}` });
            if (flowPrefixes.has(fm.prefix)) out.push({ file: f, line: 1, msg: `lens prefix ${fm.prefix} is also a flow step prefix` });
            prefixes.set(fm.prefix, f);
            const questions = [...text.matchAll(new RegExp(`^\\| ${fm.prefix}\\d+ \\|`, "gm"))].length;
            if (questions === 0 || questions > CONFIG.lensMaxQuestions) out.push({ file: f, line: 1, msg: `lens has ${questions} questions (1 to ${CONFIG.lensMaxQuestions})` });
            if (!router.includes(`\`${f}\``)) out.push({ file: "core/lenses/README.md", line: 1, msg: `§Router has no row for ${f}` });
        }
        return out;
    }],

    ["adapter-install", () => {
        const out = [];
        const ops = new Set(["snippet", "drop-block", "merge-json", "merge-toml", "copy", "agents"]);
        for (const f of FILES.filter((f) => /^adapters\/[^/]+\/install\.json$/.test(f))) {
            const manifest = JSON.parse(TEXT.get(f));
            for (const step of manifest.steps ?? []) {
                if (!ops.has(step.op)) out.push({ file: f, line: lineOf(f, step.op), msg: `unknown op ${step.op}` });
                if (step.from && !existsSync(join(ROOT, dirname(f), step.from))) out.push({ file: f, line: lineOf(f, step.from), msg: `${step.from} does not exist` });
            }
        }
        for (const f of FILES.filter((f) => /^adapters\/.+\.json$/.test(f))) {
            const text = TEXT.get(f);
            for (const m of text.matchAll(/\.mindforge\/harness\/([\w./-]+\.mjs)/g)) {
                if (!existsSync(join(ROOT, m[1]))) out.push({ file: f, line: lineOf(f, m[1]), msg: `hook ${m[1]} does not exist` });
            }
        }
        return out;
    }],

    ["code", () => {
        const out = [];
        for (const f of FILES.filter((f) => f.endsWith(".mjs"))) {
            const run = spawnSync(process.execPath, ["--check", join(ROOT, f)], { encoding: "utf8" });
            if (run.status !== 0) out.push({ file: f, line: 1, msg: run.stderr.trim().split("\n")[0] });
        }
        return out;
    }],

    ["packs", () => {
        const out = [];
        const dir = join(ROOT, "packs");
        for (const name of readdirSync(dir).filter((d) => statSync(join(dir, d)).isDirectory())) {
            const file = `packs/${name}/pack.json`;
            let info = null;
            try {
                info = JSON.parse(readFileSync(join(ROOT, file), "utf8"));
            } catch {
                out.push({ file, line: 1, msg: "no pack.json, or it is not JSON" });
                continue;
            }
            if (info.name !== name) out.push({ file, line: 1, msg: `name ${info.name} differs from the folder ${name}` });
            for (const key of ["version", "core", "owner"]) if (!info[key]) out.push({ file, line: 1, msg: `no ${key}` });
            const skills = join(dir, name, "skills");
            for (const skill of existsSync(skills) ? readdirSync(skills) : []) {
                const f = `packs/${name}/skills/${skill}/SKILL.md`;
                const fm = TEXT.has(f) ? /^---\n([\s\S]*?)\n---/.exec(TEXT.get(f))?.[1] : null;
                if (!fm) {
                    out.push({ file: f, line: 1, msg: "no SKILL.md with front matter" });
                    continue;
                }
                if (/^name:\s*(.+)$/m.exec(fm)?.[1].trim() !== skill) out.push({ file: f, line: 1, msg: `name differs from the folder ${skill}` });
                if (!/^description:/m.test(fm)) out.push({ file: f, line: 1, msg: "no description" });
            }
        }
        return out;
    }],
    ["snippets", () => {
        // Claude Code reads .claude/rules/ and Codex reads AGENTS.md, so each pointer file has a copy of the shared sections.
        const [first, ...rest] = CONFIG.sharedSnippets;
        const section = (f, heading) => TEXT.get(f)?.split(`\n${heading}\n`)[1]?.split("\n#")[0].trim() ?? null;
        const out = [];
        for (const heading of CONFIG.sharedSections) {
            const want = section(first, heading);
            if (want === null) out.push({ file: first, line: 1, msg: `no section "${heading}"` });
            for (const f of rest) {
                if (section(f, heading) !== want) out.push({ file: f, line: lineOf(f, heading), msg: `section "${heading}" differs from ${first}` });
            }
        }
        return out;
    }],
    ["budget", () => {
        const out = [];
        const kernel = words(body("core/kernel.md"));
        if (kernel > CONFIG.budgets.kernel) out.push({ file: "core/kernel.md", line: 1, msg: `${kernel} words, the budget is ${CONFIG.budgets.kernel}` });
        for (const f of MD.filter((f) => frontMatter(f)?.kind === "flow")) {
            const n = words(body(f));
            if (n > CONFIG.budgets.flow) out.push({ file: f, line: 1, msg: `${n} words, the budget is ${CONFIG.budgets.flow}` });
        }
        for (const f of MD.filter((f) => frontMatter(f)?.kind === "lens")) {
            const n = words(body(f));
            if (n > CONFIG.budgets.lens) out.push({ file: f, line: 1, msg: `${n} words, the budget is ${CONFIG.budgets.lens}` });
        }
        const runtime = runtimeWords();
        // Warn before the limit, so that a release does not stop at the last minute.
        if (runtime > CONFIG.budgets.runtime * 0.95 && runtime <= CONFIG.budgets.runtime) {
            process.stdout.write(`WARN README.md:1  budget: the runtime files have ${runtime} words, ${Math.round((runtime / CONFIG.budgets.runtime) * 100)}% of ${CONFIG.budgets.runtime}\n`);
        }
        if (runtime > CONFIG.budgets.runtime) out.push({ file: "README.md", line: 1, msg: `the runtime files have ${runtime} words, the budget is ${CONFIG.budgets.runtime}` });
        return out;
    }],
    ["flow-steps", () => {
        // Each flow names its steps with `##` headings in the order of its definition. Other `##` headings come after them.
        const out = [];
        for (const f of MD.filter((f) => frontMatter(f)?.kind === "flow" && f.startsWith("core/flows/"))) {
            const def = TEXT.get(`core/workflows/${frontMatter(f).role}.json`);
            if (!def) {
                out.push({ file: f, line: 1, msg: `no definition core/workflows/${frontMatter(f).role}.json` });
                continue;
            }
            const ids = JSON.parse(def).steps.map((s) => s.id);
            const heads = [...body(f).matchAll(/^## (.+)$/gm)].map((m) => m[1]).slice(0, ids.length);
            if (heads.join(",") !== ids.join(",")) out.push({ file: f, line: 1, msg: `step headings ${heads.join(", ")} differ from the definition ${ids.join(", ")}` });
        }
        return out;
    }],

    ["contracts", () => {
        const out = [];
        const dir = "core/contracts/";
        const schemas = new Map();
        for (const f of FILES.filter((f) => f.startsWith(dir) && f.endsWith(".schema.json"))) {
            const s = parseJson(f, out);
            if (s) schemas.set(f.slice(dir.length), s);
        }
        for (const f of FILES.filter((f) => f.startsWith("core/workflows/") && f.endsWith(".json"))) {
            const doc = parseJson(f, out);
            if (!doc) continue;
            for (const msg of validate(doc, { $ref: "definition.schema.json" }, "", schemas, "definition.schema.json")) out.push({ file: f, line: 1, msg });
            for (const msg of definitionErrors(doc)) out.push({ file: f, line: 1, msg });
        }
        return out;
    }],

];

const WARNINGS = [
    ["skill-size", () => {
        const out = [];
        for (const f of MD.filter((f) => /^packs\/[^/]+\/skills\/[^/]+\/SKILL\.md$/.test(f))) {
            const fm = /^---\n([\s\S]*?)\n---/.exec(TEXT.get(f))?.[1] ?? "";
            const desc = words(fm.split(/^description:/m)[1]?.split(/^\w[\w-]*:/m)[0] ?? "");
            const all = words(TEXT.get(f));
            if (desc > CONFIG.skillBudgets.description) out.push({ file: f, line: 1, msg: `description has ${desc} words, the budget is ${CONFIG.skillBudgets.description}` });
            if (all > CONFIG.skillBudgets.body) out.push({ file: f, line: 1, msg: `SKILL.md has ${all} words, the budget is ${CONFIG.skillBudgets.body}. Move detail to references/.` });
        }
        return out;
    }],
    ["ste", () => {
        const out = [];
        for (const f of MD.filter((f) => !matchAny(CONFIG.noReferenceCheck, f))) {
            let fence = false;
            body(f).split("\n").forEach((line, i) => {
                if (line.startsWith("```")) fence = !fence;
                if (fence || line.startsWith("|") || line.startsWith("<!--")) return;
                for (const [bad, good] of Object.entries(CONFIG.steWords)) {
                    if (new RegExp(`\\b${bad}\\b`, "i").test(line)) out.push({ file: f, line: i + 1, msg: `"${bad}": use "${good}"` });
                }
                for (const sentence of line.replace(/`[^`]*`/g, "x").split(/(?<=[.!?])\s+/)) {
                    const n = sentence.split(/\s+/).filter(Boolean).length;
                    if (n > CONFIG.steMaxWords) out.push({ file: f, line: i + 1, msg: `sentence has ${n} words` });
                }
            });
        }
        return out;
    }],
];

// ---------- Run ----------

const all = process.argv.includes("--all");
let errors = 0;
const summary = [];
for (const [name, check] of CHECKS) {
    const found = check();
    errors += found.length;
    summary.push(`${name} ${found.length}`);
    for (const f of found) process.stdout.write(`ERR  ${f.file}:${f.line}  ${name}: ${f.msg}\n`);
}
for (const [name, check] of WARNINGS) {
    const found = check();
    summary.push(`${name} ${found.length} (warnings${all ? "" : ": --all"})`);
    if (all) for (const f of found) process.stdout.write(`WARN ${f.file}:${f.line}  ${name}: ${f.msg}\n`);
}
const total = MD.filter((f) => !matchAny(CONFIG.totalSkip, f)).reduce((sum, f) => sum + words(TEXT.get(f)), 0);
process.stdout.write(`${errors ? "FAIL" : "OK"} · ${summary.join(" · ")}\nwords: kernel ${words(body("core/kernel.md"))} · runtime ${runtimeWords()} · all Markdown ${total}\n`);
process.exit(errors ? 1 : 0);
