// Install, upgrade, and check the harness in a project: `mf.mjs install | upgrade | doctor`.
// Run it from the harness source folder, or from the pinned copy for `doctor`.
// Each adapter declares its files in `adapters/<agent>/install.json`. Add an agent with an adapter folder that has this file.
// Every step is idempotent, so a second run repairs a project.

import { execFileSync, spawnSync } from "node:child_process";
import { createHash } from "node:crypto";
import { chmodSync, cpSync, existsSync, mkdirSync, readdirSync, readFileSync, renameSync, rmSync, statSync, writeFileSync } from "node:fs";
import { homedir } from "node:os";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import { isOpen, lensPolicyProblems, readProject, sectionLines, stateValue, TASKS_IGNORE, taskSource } from "../hooks/lib.mjs";
import { CUSTOM_DIR, PROJECT_FILE, resolveProcess } from "./contracts.mjs";
import { globRe, POLICY_FILES } from "./runtime.mjs";

const SOURCE = resolve(dirname(fileURLToPath(import.meta.url)), "..");
const DEFAULTS_FILE = join(homedir(), ".config", "mindforge", "install.json");
const TOKEN_DIR = join(homedir(), ".config", "mindforge", "tokens");
const BEGIN = "<!-- BEGIN:mindforge-harness -->";
const END = "<!-- END:mindforge-harness -->";
const LITERAL_BEARER = /^Bearer\s+(?!\$\{|\{env:)(\S{12,})$/;
// `.github/` in the harness source holds reference clones of other projects. Projects do not need them.
// `tools/` is for maintainers. `.gitignore` is for the source repository, and npm drops it, so every install method skips it.
const COPY_SKIP = new Set([".git", ".github", ".gitignore", "node_modules", ".DS_Store", "tools"]);
const GIT_HOOKS = ["pre-commit", "commit-msg", "pre-push"];
const GIT_HOOK_MARK = "# mindforge-harness";
const GIT_BLOCK_BEGIN = "# BEGIN mindforge-harness";
const GIT_BLOCK_END = "# END mindforge-harness";
const HARNESS_TEXT = /\.mindforge\/|Mindforge (Delivery )?Harness/i;
const SCAN_SKIP = new Set([".git", ".mindforge", "node_modules", "vendor", "dist", "build", "out", "coverage", "target"]);

// ---------- Small helpers ----------

const log = {
    step: (msg) => process.stdout.write(`  ${msg}\n`),
    ok: (msg) => process.stdout.write(`  ok    ${msg}\n`),
    warn: (msg) => process.stdout.write(`  warn  ${msg}\n`),
    err: (msg) => process.stdout.write(`  ERR   ${msg}\n`),
    head: (msg) => process.stdout.write(`\n${msg}\n`),
};

function readText(path) {
    return existsSync(path) ? readFileSync(path, "utf8") : null;
}

function run(cmd, args, cwd) {
    try {
        return execFileSync(cmd, args, { cwd, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], timeout: 10_000 }).trim();
    } catch {
        return null;
    }
}

function onPath(cmd) {
    return run("sh", ["-c", `command -v ${cmd}`]) !== null;
}

function harnessVersion(dir) {
    return /^version:\s*(\S+)/m.exec(readText(join(dir, "core", "kernel.md")) ?? "")?.[1] ?? null;
}

function fill(text, vars) {
    return text.replace(/\{\{([A-Z_]+)\}\}/g, (m, key) => (key in vars ? vars[key] : m));
}

/** A writer that records each change, and changes nothing with --dry-run. */
function makeWriter(root, dryRun, quiet = false) {
    const changed = [];
    const write = (path, text, mode) => {
        const full = join(root, path);
        if (existsSync(full) && readFileSync(full).equals(Buffer.from(text))) return false;
        changed.push(path);
        if (dryRun) return quiet || log.step(`would write ${path}`), true;
        mkdirSync(dirname(full), { recursive: true });
        writeFileSync(full, text);
        if (mode) chmodSync(full, mode);
        log.step(`wrote ${path}`);
        return true;
    };
    /** Write a whole file of the harness. A team file with the same name stays. */
    const writeOwned = (path, text) => {
        const current = readText(join(root, path));
        if (current === null || HARNESS_TEXT.test(current)) return write(path, text);
        log.warn(`${path}: the team has its own file with this name. Not changed. Rename it, then run the command again.`);
        return false;
    };
    /** Remove a file or a folder that the harness wrote. */
    const remove = (path) => {
        if (!existsSync(join(root, path))) return false;
        changed.push(path);
        if (dryRun) return quiet || log.step(`would remove ${path}`), true;
        rmSync(join(root, path), { recursive: true, force: true });
        log.step(`removed ${path}`);
        return true;
    };
    return { write, writeOwned, remove, changed, dryRun };
}

// ---------- JSON, JSONC, TOML ----------

/** Parse JSON with comments and trailing commas. Strings keep `//` and `/*`. */
export function parseJsonc(text) {
    let out = "";
    let inString = false;
    for (let i = 0; i < text.length; i++) {
        const c = text[i];
        if (inString) {
            out += c;
            if (c === "\\") out += text[++i] ?? "";
            else if (c === '"') inString = false;
        } else if (c === '"') {
            inString = true;
            out += c;
        } else if (c === "/" && text[i + 1] === "/") {
            while (i < text.length && text[i] !== "\n") i++;
            out += "\n";
        } else if (c === "/" && text[i + 1] === "*") {
            i = text.indexOf("*/", i + 2);
            if (i < 0) break;
            i++;
        } else out += c;
    }
    return JSON.parse(out.replace(/,(\s*[}\]])/g, "$1"));
}

function safeJson(text) {
    try {
        return JSON.parse(text);
    } catch {
        return undefined;
    }
}

/** Deep merge. Objects merge by key. Arrays add new items. The harness value wins for scalars. */
export function mergeJson(base, add) {
    if (Array.isArray(base) && Array.isArray(add)) {
        const seen = new Set(base.map((x) => JSON.stringify(x)));
        return [...base, ...add.filter((x) => !seen.has(JSON.stringify(x)))];
    }
    if (base && add && typeof base === "object" && typeof add === "object" && !Array.isArray(base) && !Array.isArray(add)) {
        const out = { ...base };
        for (const [k, v] of Object.entries(add)) out[k] = k in base ? mergeJson(base[k], v) : v;
        return out;
    }
    return add;
}

/** Split TOML text into the top-level part and the tables, by header line. */
function tomlParts(text) {
    const lines = text.split("\n");
    const first = lines.findIndex((l) => /^\s*\[/.test(l));
    const top = first < 0 ? lines : lines.slice(0, first);
    const tables = [];
    for (let i = first < 0 ? lines.length : first; i < lines.length; i++) {
        const h = /^\s*\[([^\]]+)\]\s*$/.exec(lines[i]);
        if (h) tables.push({ header: h[1].trim(), lines: [lines[i]] });
        else tables.at(-1)?.lines.push(lines[i]);
    }
    return { top, tables };
}

/** Merge the harness TOML into a TOML file. Top-level keys and whole tables of the harness replace the same ones. */
export function mergeToml(baseText, addText) {
    const base = tomlParts(baseText ?? "");
    const add = tomlParts(addText);
    const keyOf = (l) => /^\s*([A-Za-z0-9_.-]+)\s*=/.exec(l)?.[1];
    const top = [...base.top];
    const addKeys = add.top.filter((l) => keyOf(l));
    for (const line of addKeys) {
        const at = top.findIndex((l) => keyOf(l) === keyOf(line));
        if (at >= 0) top[at] = line;
        else {
            while (top.length > 0 && top.at(-1).trim() === "") top.pop();
            top.push(line);
        }
    }
    const tables = [...base.tables];
    for (const t of add.tables) {
        const at = tables.findIndex((b) => b.header === t.header);
        const block = { header: t.header, lines: t.lines.filter((l) => !/^\s*#/.test(l)) };
        if (at >= 0) tables[at] = block;
        else tables.push(block);
    }
    const body = tables.map((t) => {
        const lines = [...t.lines];
        while (lines.length > 1 && lines.at(-1).trim() === "") lines.pop();
        return lines.join("\n");
    });
    const head = baseText ? top.join("\n").trimEnd() : add.top.join("\n").trimEnd();
    return `${[head, ...body].filter(Boolean).join("\n\n")}\n`;
}

// ---------- Project facts ----------

function gitRoot(dir) {
    return run("git", ["-C", dir, "rev-parse", "--show-toplevel"]);
}

function readDefaults() {
    return safeJson(readText(DEFAULTS_FILE) ?? "") ?? {};
}

function saveDefaults(values, dryRun) {
    if (dryRun) return;
    const next = { ...readDefaults(), ...Object.fromEntries(Object.entries(values).filter(([, v]) => v)) };
    mkdirSync(dirname(DEFAULTS_FILE), { recursive: true });
    writeFileSync(DEFAULTS_FILE, `${JSON.stringify(next, null, 4)}\n`);
}

/** The token variable that an agent config of this project already reads. */
function existingTokenEnv(root, name) {
    const auth = safeJson(readText(join(root, ".mcp.json")) ?? "")?.mcpServers?.[name]?.headers?.Authorization;
    const fromJson = /\$\{(\w+)\}/.exec(typeof auth === "string" ? auth : "")?.[1];
    if (fromJson) return fromJson;
    const toml = readText(join(root, ".codex", "config.toml")) ?? "";
    return new RegExp(`\\[mcp_servers\\.${name}\\][^\\[]*?bearer_token_env_var\\s*=\\s*"(\\w+)"`).exec(toml)?.[1] ?? null;
}

/** The Mindforge MCP URL that an agent config of this project already has. */
function existingMcpUrl(root, name) {
    const mcp = safeJson(readText(join(root, ".mcp.json")) ?? "");
    if (mcp?.mcpServers?.[name]?.url) return mcp.mcpServers[name].url;
    const toml = readText(join(root, ".codex", "config.toml")) ?? "";
    return new RegExp(`\\[mcp_servers\\.${name}\\][^\\[]*?url\\s*=\\s*"([^"]+)"`).exec(toml)?.[1] ?? null;
}

function remoteInfo(root) {
    const url = run("git", ["-C", root, "remote", "get-url", "origin"]);
    if (!url) return { url: null, port: "gitlab", base: "TODO" };
    const ssh = /^[^@]+@([^:]+):/.exec(url);
    const base = ssh ? `https://${ssh[1]}` : (() => {
        try {
            return new URL(url).origin;
        } catch {
            return "TODO";
        }
    })();
    return { url, port: /github\.com/.test(url) ? "github" : "gitlab", base };
}

function targetBranch(root, flag) {
    if (flag) return flag;
    const remote = run("git", ["-C", root, "branch", "-r", "--format=%(refname:short)"]) ?? "";
    if (/^origin\/develop$/m.test(remote)) return "develop";
    const head = run("git", ["-C", root, "symbolic-ref", "--short", "refs/remotes/origin/HEAD"]);
    return head ? head.replace(/^origin\//, "") : "main";
}

function packageFacts(root) {
    const pkg = safeJson(readText(join(root, "package.json")) ?? "") ?? null;
    const has = (f) => existsSync(join(root, f));
    const pm = has("pnpm-lock.yaml") ? "pnpm" : has("yarn.lock") ? "yarn" : has("bun.lockb") || has("bun.lock") ? "bun" : "npm";
    const install = {
        pnpm: "pnpm install --frozen-lockfile --ignore-scripts",
        yarn: "yarn install --frozen-lockfile --ignore-scripts",
        bun: "bun install --frozen-lockfile",
        npm: "npm ci --ignore-scripts",
    }[pm];
    const runScript = (s) => (pm === "npm" ? `npm run ${s}` : `${pm} ${s}`);
    const scripts = pkg?.scripts ?? {};
    const commands = [];
    if (pkg) commands.push(["install", install]);
    for (const [key, names] of [["build", ["build"]], ["typecheck", ["typecheck", "type-check", "tsc"]], ["lint", ["lint"]], ["test", ["test"]], ["test_e2e", ["e2e", "test:e2e"]], ["coverage", ["coverage", "test:coverage"]]]) {
        const hit = names.find((n) => scripts[n]);
        if (hit) commands.push([key, runScript(hit)]);
        else if (key === "typecheck" && has("tsconfig.json")) commands.push([key, pm === "npm" ? "npx tsc --noEmit" : `${pm} exec tsc --noEmit`]);
    }
    return { name: pkg?.name ?? basename(root), commands, hasTests: Boolean(scripts.test) };
}

/** Folders of the project, as paths relative to the root. Hidden folders and build output stay out. */
function projectDirs(root, depth = 6) {
    const out = [""];
    const walk = (rel, level) => {
        if (level >= depth) return;
        let names;
        try {
            names = readdirSync(join(root, rel), { withFileTypes: true });
        } catch {
            return;
        }
        for (const d of names) {
            if (!d.isDirectory() || d.name.startsWith(".") || SCAN_SKIP.has(d.name)) continue;
            const child = rel ? `${rel}/${d.name}` : d.name;
            out.push(child);
            walk(child, level + 1);
        }
    };
    walk("", 0);
    return out;
}

const mdIn = (root, rel, skip = "") => {
    try {
        return readdirSync(join(root, rel)).some((n) => n.endsWith(".md") && n !== skip);
    } catch {
        return false;
    }
};

/**
 * Instruction files of the project that no tool loads by itself, as overlay rules.
 * A tool loads the root files, `.claude/rules/`, and `.cursor/rules/` itself, so they stay out (ARCHITECTURE §2.2).
 */
function ruleFiles(root) {
    const STEPS = ["plan", "build"];
    const out = [];
    const rule = (file, paths, steps) => out.push({ id: ruleId(file), level: "required", steps, paths, file });
    if (mdIn(root, ".github/instructions")) rule(".github/instructions/*.instructions.md", ["**"], STEPS);
    for (const dir of projectDirs(root)) {
        const paths = [dir ? `${dir}/**` : "**"];
        if (dir) for (const f of ["AGENTS.md", "CLAUDE.md"]) if (existsSync(join(root, dir, f))) rule(`${dir}/${f}`, paths, STEPS);
        const rulesDir = dir ? `${dir}/rules` : "rules";
        if (mdIn(root, rulesDir)) rule(`${rulesDir}/*.md`, paths, ["build"]);
    }
    return out;
}

/** A rule ID from a file path: `app_api/rules/*.md` gives `app-api-rules`. */
function ruleId(file) {
    return file.replace(/\.(instructions\.)?md$/, "").replace(/\*/g, "").replace(/[^A-Za-z0-9]+/g, "-").replace(/^-+|-+$/g, "").toLowerCase() || "rule";
}

function hostOf(url) {
    try {
        return new URL(url).host;
    } catch {
        return null;
    }
}

const KINDS = ["maintenance", "migration", "new"];
const NEW_TESTS = ["always", "when-behavior-changes", "existing-only", "never"];

/** Build `.mindforge/project.json` from the facts of the project. A value that the install cannot find is `TODO`. */
function buildProject(root, opts) {
    const pkg = packageFacts(root);
    const remote = remoteInfo(root);
    const hosts = [...new Set([hostOf(opts.mcpUrl), hostOf(remote.base), pkg.commands.length ? "registry.npmjs.org" : null].filter(Boolean))];
    return projectJson({
        harness: harnessVersion(SOURCE),
        extends: "dev@1",
        kind: KINDS.includes(opts.kind) ? opts.kind : undefined,
        language: opts.lang,
        roles: opts.roles,
        packs: Object.fromEntries(opts.packs.map((p) => [p, packVersion(p) ?? "0.0.0"])),
        source: opts.source === "mindforge" ? { type: "mindforge", server: opts.mcpName, token_env: opts.tokenEnv } : { type: "prompt" },
        repositories: [{ name: basename(root), path: ".", role: "TODO (backend, frontend, or fullstack)", target: targetBranch(root, opts.target) }],
        rules: ruleFiles(root),
        commands: pkg.commands.length ? Object.fromEntries(pkg.commands) : { build: "TODO" },
        testing: { new_tests: pkg.hasTests ? "when-behavior-changes" : "existing-only", coverage_floor: null, required_suites: pkg.hasTests ? ["unit"] : [] },
        hosts: hosts.length ? hosts : ["TODO"],
    });
}

/** The JSON text of an overlay, without empty lists, empty objects, and undefined values. */
function projectJson(data) {
    const empty = (v) => v === undefined || (Array.isArray(v) && v.length === 0) || (v && typeof v === "object" && !Array.isArray(v) && Object.keys(v).length === 0);
    const clean = Object.fromEntries(Object.entries(data).filter(([, v]) => !empty(v)));
    return `${JSON.stringify(clean, null, 4)}\n`;
}

// ---------- Adapter steps ----------

function loadManifests(names) {
    return names.map((name) => {
        const path = join(SOURCE, "adapters", name, "install.json");
        if (!existsSync(path)) throw new Error(`No adapter "${name}". Known: ${knownAgents().join(", ")}.`);
        return { ...JSON.parse(readFileSync(path, "utf8")), dir: dirname(path) };
    });
}

function knownAgents() {
    return readdirSync(join(SOURCE, "adapters")).filter((d) => existsSync(join(SOURCE, "adapters", d, "install.json")));
}

/** Agents that this project has: the adapter files exist. */
function installedAgents(root) {
    const marks = { claude: ".claude/settings.json", codex: ".codex/hooks.json", copilot: ".github/agents/mf-reviewer.agent.md" };
    return Object.entries(marks).filter(([, f]) => existsSync(join(root, f))).map(([a]) => a);
}

/** The snippet text inside the marker block, without its leading "append this block" comments. */
function snippetBlock(text) {
    const body = text.replace(/^(?:<!--[\s\S]*?-->\s*\n)+/, "").trim();
    return `${BEGIN}\n${body}\n${END}`;
}

/** True if a comment line at the top of the file says that a tool writes the file. */
function isGenerated(text) {
    return text.split("\n", 10).some((l) => /^\s*(<!--|#|\/\/)/.test(l) && /\b(DO NOT EDIT|generated by|auto-?generated)\b|@generated/i.test(l));
}

function applySnippet(root, step, text, w) {
    const target = join(root, step.to);
    const block = snippetBlock(text);
    const current = readText(target);
    // A generator of the team writes the file again and removes the block. Its source must hold the block.
    if (current !== null && isGenerated(current)) {
        log.warn(`${step.to}: a tool of the team writes this file. Not changed. Put this block in the source of the file, then run its generator:\n${block}`);
        return;
    }
    let next;
    if (current === null) {
        const header = step.headerIfNew && existsSync(join(root, step.headerIfExists)) ? `${step.headerIfNew}\n\n` : "";
        next = `${header}${block}\n`;
    } else if (current.includes(BEGIN) && current.includes(END)) {
        next = current.replace(new RegExp(`${BEGIN}[\\s\\S]*?${END}`), block);
    } else if (/^## Mindforge Delivery Harness/m.test(current)) {
        // A manual install before this installer: replace the old section up to the next heading of the same level.
        next = current.replace(/## Mindforge Delivery Harness[\s\S]*?(?=\n## |$)/, block);
    } else {
        next = `${current.trimEnd()}\n\n${block}\n`;
    }
    w.write(step.to, next);
}

/** Remove the harness marker block. The rest of the file stays. */
function dropBlock(root, step, w) {
    const current = readText(join(root, step.to));
    const at = current?.indexOf(BEGIN) ?? -1;
    const end = current?.indexOf(END, at) ?? -1;
    if (at < 0 || end < 0) return;
    const before = current.slice(0, at).trimEnd();
    const after = current.slice(end + END.length).trim();
    const next = [before, after].filter(Boolean).join("\n\n");
    if (next) w.write(step.to, `${next}\n`);
    else w.remove(step.to);
}

/** Pick the first target that exists, else the last name. */
function pickTarget(root, to) {
    const list = Array.isArray(to) ? to : [to];
    return list.find((f) => existsSync(join(root, f))) ?? list.at(-1);
}

/** The literal bearer tokens in `base` at the paths that the harness template `add` sets. Other servers stay out of scope. */
function literalTokens(base, add, found = []) {
    if (!base || !add || typeof base !== "object" || typeof add !== "object") return found;
    for (const [k, v] of Object.entries(add)) {
        const old = base[k];
        if (typeof old === "string" && typeof v === "string" && LITERAL_BEARER.test(old)) found.push(LITERAL_BEARER.exec(old)[1]);
        else literalTokens(old, v, found);
    }
    return found;
}

function applyMergeJson(root, step, text, w, ctx) {
    const to = pickTarget(root, step.to);
    const current = readText(join(root, to));
    let base = {};
    if (current !== null && current.trim() !== "") {
        try {
            base = parseJsonc(current);
        } catch (err) {
            throw new Error(`${to} is not valid JSON: ${err.message}`);
        }
        if (safeJson(current) === undefined && !w.dryRun) {
            writeFileSync(join(root, `${to}.bak`), current);
            log.warn(`${to} has comments. JSON output removes them. The old file is in ${to}.bak.`);
        }
    }
    const add = JSON.parse(text);
    ctx.tokens.push(...literalTokens(base, add));
    const merged = mergeJson(dropHarnessHooks(base), add);
    w.write(to, `${JSON.stringify(merged, null, 4)}\n`);
}

/** Remove the harness hook entries. An upgrade then keeps no hook to a removed file. */
function dropHarnessHooks(config) {
    if (!config?.hooks || typeof config.hooks !== "object") return config;
    const ours = (entry) => (entry?.hooks ?? []).length > 0 && entry.hooks.every((h) => String(h.command ?? "").includes(".mindforge/harness/"));
    const hooks = Object.fromEntries(Object.entries(config.hooks).map(([event, list]) => [event, Array.isArray(list) ? list.filter((e) => !ours(e)) : list]));
    return { ...config, hooks };
}

function applyMergeToml(root, step, text, w, ctx) {
    // A table of the harness replaces the same table, so a literal `bearer_token` in it goes away. Keep its value first.
    const current = readText(join(root, step.to));
    const ours = new Set(tomlParts(text).tables.map((t) => t.header));
    for (const t of tomlParts(current ?? "").tables.filter((t) => ours.has(t.header))) {
        for (const line of t.lines) {
            const m = /^\s*bearer_token\s*=\s*"([^"]{12,})"/.exec(line);
            if (m) ctx.tokens.push(m[1]);
        }
    }
    w.write(step.to, mergeToml(current, text));
}

// An agent source is neutral (ARCHITECTURE §6.1). `tools` uses the words below.
// `tier` names a model class. A block named for a tool (`claude:`, `codex:`) holds keys that only that tool reads.
// A source with Claude tool names and `model` still works.
const TOOL_WORDS = { read: ["Read"], search: ["Grep", "Glob"], edit: ["Edit"], write: ["Write"], shell: ["Bash"], web: ["WebFetch", "WebSearch"] };
const TOOL_BLOCKS = ["claude", "codex", "copilot"];
const NEUTRAL_KEYS = new Set(["name", "description", "tools", "tier", "model"]);

/**
 * The front matter and body of an agent file.
 * A key with indented lines below it gets one value. A list (`- x`) joins with commas.
 * Other lines join as text, and `|` keeps the line breaks.
 */
function parseAgent(text) {
    const m = /^---\n([\s\S]*?)\n---\n?([\s\S]*)$/.exec(text);
    const data = {};
    let block = null;
    let open = null;
    const close = () => {
        if (!open?.lines.length) return;
        const list = open.lines.every((l) => l.startsWith("- "));
        data[open.key] = list ? open.lines.map((l) => l.slice(2).trim()).join(", ") : open.lines.join(open.style === "|" ? "\n" : " ");
    };
    for (const line of (m?.[1] ?? "").split("\n")) {
        const inner = /^\s+([A-Za-z_]+):\s*(.*)$/.exec(line);
        if (inner && block) {
            data[block][inner[1]] = inner[2];
            continue;
        }
        if (open && /^\s+\S/.test(line)) {
            open.lines.push(line.trim());
            continue;
        }
        close();
        const kv = /^([A-Za-z_]+):\s*(.*)$/.exec(line);
        block = kv && kv[2] === "" && TOOL_BLOCKS.includes(kv[1]) ? kv[1] : null;
        open = kv && !block && /^[>|]?[-+]?$/.test(kv[2]) ? { key: kv[1], style: kv[2][0], lines: [] } : null;
        if (block) data[block] = {};
        else if (kv) data[kv[1]] = kv[2];
    }
    close();
    return { data, body: (m?.[2] ?? text).trim() };
}

function yamlString(s) {
    return JSON.stringify(s);
}

/** A front matter value as it was, or quoted if it is not a safe plain value. */
function yamlValue(s) {
    return /^["']/.test(s) || !/\n|: | #|^[>|&*!%@`[{-]/.test(s) ? s : yamlString(s);
}

/** The tool names of Claude Code for the `tools` of a source. A word that is not neutral stays as it is. */
function claudeTools(tools) {
    return [...new Set(tools.split(",").map((t) => t.trim()).filter(Boolean).flatMap((t) => TOOL_WORDS[t] ?? [t]))];
}

/** The tool names of Copilot custom agents for the Claude tool names. MCP tools use `server/tool`. */
const COPILOT_TOOLS = { Read: "read", Grep: "search", Glob: "search", Edit: "edit", Write: "edit", Bash: "execute", WebFetch: "web", WebSearch: "web" };

function copilotTools(tools) {
    const mcp = (t) => (t.startsWith("mcp__") ? `${t.split("__")[1]}/${t.split("__").slice(2).join("__")}` : t);
    return [...new Set(tools.map((t) => COPILOT_TOOLS[t] ?? mcp(t)))];
}

function agentFile(format, id) {
    return `${id}.${{ codex: "toml", copilot: "agent.md" }[format] ?? "md"}`;
}

/**
 * The model of an agent for one tool. A `tier` uses the `models` of the adapter step.
 * A tier with no model there uses the default model of the tool.
 * A bare `model` key is a Claude model name, so only Claude reads it.
 */
function agentModel(format, data, models) {
    if (data.tier) return models?.[data.tier] ?? null;
    return format === "claude" ? data.model ?? null : null;
}

function agentFor(format, text, vars, models = {}) {
    const name = vars.MCP_NAME;
    const { data, body } = parseAgent(text.replaceAll("mcp__mindforge__", `mcp__${name}__`));
    const tools = claudeTools(data.tools ?? "");
    const model = agentModel(format, data, models);
    const own = data[format] ?? {};
    if (format === "claude") {
        // An old source keeps Claude keys at the top level. They stay for Claude only.
        const legacy = Object.entries(data).filter(([k, v]) => !NEUTRAL_KEYS.has(k) && typeof v === "string");
        const head = [
            `name: ${data.name}`,
            `description: ${yamlValue(data.description ?? "")}`,
            ...(tools.length ? [`tools: ${tools.join(", ")}`] : []),
            ...(model ? [`model: ${model}`] : []),
            ...[...legacy, ...Object.entries(own)].map(([k, v]) => `${k}: ${yamlValue(v)}`),
        ];
        return ["---", ...head, "---", "", body, ""].join("\n");
    }
    if (format === "copilot") {
        const head = [
            `name: ${data.name}`,
            `description: ${yamlString(data.description ?? "")}`,
            ...(tools.length ? [`tools: ${JSON.stringify(copilotTools(tools))}`] : []),
            ...(model ? [`model: ${model}`] : []),
            ...Object.entries(own).map(([k, v]) => `${k}: ${v}`),
        ];
        return ["---", ...head, "---", "", body, ""].join("\n");
    }
    if (format === "codex") {
        const limits = [
            "",
            "Host limits (Codex CLI cannot restrict tools per agent, so follow them yourself):",
            `- Tools you may use: ${tools.join(", ") || "all"}.`,
            ...(tools.includes("Bash") ? [] : ["- Do not run shell commands."]),
            ...(tools.includes("Edit") || tools.includes("Write") ? [] : ["- Change no file except one that these instructions tell you to write."]),
            "- Do not call a Mindforge MCP write tool. Never push.",
        ];
        const instructions = `${body}\n${limits.join("\n")}`;
        if (instructions.includes("'''")) throw new Error(`agent ${data.name} has ''' in its text`);
        return [
            `name = ${JSON.stringify(data.name)}`,
            `description = ${JSON.stringify(data.description ?? "")}`,
            ...(model ? [`model = ${JSON.stringify(model)}`] : []),
            ...Object.entries(own).map(([k, v]) => `${k} = ${JSON.stringify(v)}`),
            `developer_instructions = '''\n${instructions}\n'''`,
            "",
        ].join("\n");
    }
    throw new Error(`unknown agent format ${format}`);
}

function applyAgents(root, step, dir, w, vars) {
    const from = join(dir, step.from);
    for (const file of readdirSync(from).filter((f) => f.endsWith(".md")).sort()) {
        const text = readFileSync(join(from, file), "utf8");
        const out = agentFor(step.format, text, vars, step.models);
        const name = agentFile(step.format, file.replace(/\.md$/, ""));
        w.writeOwned(join(step.to, name), out);
    }
}

function applyCommand(root, step, text, w) {
    const { data, body } = parseAgent(text);
    const out = ["---", `description: ${yamlString(data.description ?? "")}`, "---", "", "Task: $ARGUMENTS", "", body, ""].join("\n");
    w.writeOwned(step.to, out);
}

function applyAdapter(root, manifest, w, ctx) {
    log.head(`${manifest.label}`);
    for (const step of manifest.steps) {
        if (step.if === "mcp" && !ctx.mcp) continue;
        const text = step.op === "agents" || !step.from ? null : fill(readFileSync(join(manifest.dir, step.from), "utf8"), ctx.vars);
        if (step.op === "snippet") applySnippet(root, step, text, w);
        else if (step.op === "drop-block") dropBlock(root, step, w);
        else if (step.op === "merge-json") applyMergeJson(root, step, text, w, ctx);
        else if (step.op === "merge-toml") applyMergeToml(root, step, text, w, ctx);
        else if (step.op === "copy") w.writeOwned(step.to, step.to.endsWith(".md") ? text.replaceAll("mcp__mindforge__", `mcp__${ctx.vars.MCP_NAME}__`) : text);
        else if (step.op === "agents") applyAgents(root, step, manifest.dir, w, ctx.vars);
        else if (step.op === "command") applyCommand(root, step, text, w);
        else throw new Error(`unknown step "${step.op}" in adapters/${manifest.agent}/install.json`);
    }
}

// ---------- Harness copy, project files ----------

function copyHarness(root, packs, w, { replace }) {
    const target = join(root, ".mindforge", "harness");
    if (resolve(target) === SOURCE) return log.step("the harness copy is the source. No copy.");
    const have = harnessVersion(target);
    const want = harnessVersion(SOURCE);
    if (have && !replace) {
        if (have !== want) log.warn(`.mindforge/harness is ${have}, the source is ${want}. Run "upgrade" to replace it.`);
        else log.ok(`.mindforge/harness ${have}`);
        return;
    }
    if (w.dryRun) return log.step(`would copy the harness ${want} to .mindforge/harness`);
    const tmp = `${target}.new`;
    rmSync(tmp, { recursive: true, force: true });
    const wanted = (src) => {
        const [top, name] = relative(SOURCE, src).split(sep);
        return top !== "packs" || (name ? packs.includes(name) : packs.length > 0);
    };
    cpSync(SOURCE, tmp, { recursive: true, filter: (src) => !COPY_SKIP.has(basename(src)) && wanted(src) });
    rmSync(target, { recursive: true, force: true });
    mkdirSync(dirname(target), { recursive: true });
    renameSync(tmp, target);
    w.changed.push(".mindforge/harness/");
    log.step(`copied the harness ${want} to .mindforge/harness${have ? ` (was ${have})` : ""}`);
}

function projectFiles(root, opts, w) {
    log.head("Project files");
    const current = readText(join(root, PROJECT_FILE));
    if (current === null) w.write(PROJECT_FILE, buildProject(root, opts));
    else {
        // Keep the values of the team. Only the harness version follows the install.
        const project = safeJson(current);
        if (project && project.harness !== harnessVersion(SOURCE)) w.write(PROJECT_FILE, projectJson({ ...project, harness: harnessVersion(SOURCE) }));
        else log.ok(`${PROJECT_FILE} exists. Not changed.`);
    }
    const decisions = `${CUSTOM_DIR}/memory/decisions.md`;
    if (!existsSync(join(root, decisions))) w.write(decisions, readFileSync(join(SOURCE, "core", "templates", "decisions.md"), "utf8"));
    // The old line ignores the whole folder. Git then cannot keep the plan files, so the install removes it.
    // Match the whole line only: a prefix match eats the start of `/.mindforge/tasks/*/*` on each later run.
    const ignoreText = readText(join(root, ".gitignore")) ?? "";
    const ignore = ignoreText.replace(/^(# Mindforge harness task files\n)?\/?\.mindforge\/tasks\/?[ \t]*(?:\n|$)/m, "");
    const block = ignore.includes(TASKS_IGNORE[0]) ? "" : `${ignore.trim() ? "\n\n" : ""}# Mindforge harness task files\n${TASKS_IGNORE.join("\n")}\n`;
    if (block || ignore !== ignoreText) w.write(".gitignore", block ? `${ignore.trimEnd()}${block}` : ignore);
}

// ---------- Packs ----------

// The generated-file record, the project component folders, and the default packs.
const GENERATED = ".mindforge/generated.json";
const PROJECT_SKILLS = `${CUSTOM_DIR}/skills`;
const PROJECT_AGENTS = `${CUSTOM_DIR}/agents`;
const DEFAULT_PACKS = ["core"];

function packInfo(name) {
    return safeJson(readText(join(SOURCE, "packs", name, "pack.json")) ?? "") ?? null;
}

function packVersion(name) {
    return packInfo(name)?.version ?? null;
}

function knownPacks() {
    return existsSync(join(SOURCE, "packs")) ? readdirSync(join(SOURCE, "packs")).filter((d) => packInfo(d)) : [];
}

/** The default packs of a new project: the ones that exist in this source. */
function defaultPacks() {
    return DEFAULT_PACKS.filter((p) => packInfo(p));
}

/** True if `version` meets each comparator of `range`, for example ">=0.7.0 <0.8.0". */
export function inRange(version, range) {
    const num = (v) => v.split(".").map(Number);
    const cmp = (a, b) => {
        for (let i = 0; i < 3; i++) if ((a[i] ?? 0) !== (b[i] ?? 0)) return (a[i] ?? 0) - (b[i] ?? 0);
        return 0;
    };
    const ops = { ">=": (c) => c >= 0, ">": (c) => c > 0, "<=": (c) => c <= 0, "<": (c) => c < 0, "=": (c) => c === 0 };
    return range.trim().split(/\s+/).every((part) => {
        const m = /^(>=|<=|>|<|=)?(\d+(?:\.\d+){0,2})$/.exec(part);
        if (!m) throw new Error(`Cannot read the version range "${range}".`);
        return ops[m[1] ?? "="](cmp(num(version), num(m[2])));
    });
}

/** The packs of the project. A --packs flag wins. Else the overlay packs apply. A new project gets the default packs. */
function selectedPacks(root, opts) {
    if (opts.packsFlag) return opts.packs;
    const project = safeJson(readText(join(root, PROJECT_FILE)) ?? "");
    return project ? Object.keys(project.packs ?? {}) : defaultPacks();
}

/** Stop before the first write if a pack does not exist, does not support this harness, or repeats a rule ID. */
function checkPacks(packs) {
    const core = harnessVersion(SOURCE);
    const ids = new Map();
    for (const name of packs) {
        const info = packInfo(name);
        if (!info) throw new Error(`No pack "${name}" in packs/. Known: ${knownPacks().join(", ") || "none"}.`);
        if (info.core && !inRange(core, info.core)) throw new Error(`The pack ${name} supports the harness ${info.core}. This harness is ${core}.`);
        const rules = join(SOURCE, "packs", name, "rules");
        for (const file of existsSync(rules) ? readdirSync(rules).filter((f) => f.endsWith(".md")) : []) {
            const id = /^id:\s*(\S+)/m.exec(readFileSync(join(rules, file), "utf8"))?.[1];
            if (!id) throw new Error(`packs/${name}/rules/${file} has no id.`);
            if (ids.has(id)) throw new Error(`The rule id ${id} is in ${ids.get(id)} and in packs/${name}/rules/${file}.`);
            ids.set(id, `packs/${name}/rules/${file}`);
        }
    }
}

function writeManifestPacks(root, packs, w) {
    const project = safeJson(readText(join(root, PROJECT_FILE)) ?? "");
    if (!project) return;
    w.write(PROJECT_FILE, projectJson({ ...project, packs: Object.fromEntries(packs.map((p) => [p, packVersion(p) ?? "0.0.0"])) }));
}

function filesIn(dir, base = dir) {
    return readdirSync(dir).flatMap((name) => {
        const full = join(dir, name);
        return statSync(full).isDirectory() ? filesIn(full, base) : [relative(base, full)];
    });
}

/** Make the folder `to` equal to the skill folder `from`. */
function syncSkill(root, from, to, w) {
    const want = new Set(filesIn(from));
    for (const f of want) w.write(join(to, f), readFileSync(join(from, f)));
    if (existsSync(join(root, to))) for (const f of filesIn(join(root, to)).filter((f) => !want.has(f))) w.remove(join(to, f));
}

/**
 * The generated pack skills that the team replaced with its own, for example from a skill registry.
 * An upgrade must call this before it replaces the installed harness: an old harness skill is not a team skill.
 */
function replacedSkills(root) {
    const record = safeJson(readText(join(root, GENERATED)) ?? "") ?? {};
    return Object.keys(record).filter((to) => {
        const path = join("packs", record[to], "skills", basename(to), "SKILL.md");
        const now = readText(join(root, to, "SKILL.md"));
        const ours = [join(root, ".mindforge", "harness", path), join(SOURCE, path)].map(readText).filter((t) => t !== null);
        return now !== null && ours.length > 0 && !ours.includes(now);
    });
}

/** The front matter block of a skill file, without the `---` lines. */
function frontMatter(text) {
    return { head: /^---\n([\s\S]*?)\n---/.exec(text)?.[1] ?? "" };
}

/** The project skills (`.mindforge/custom/skills/<id>/SKILL.md`) and agents (`.mindforge/custom/agents/<id>.md`). */
export function projectComponents(root) {
    const skillDir = join(root, PROJECT_SKILLS);
    const agentDir = join(root, PROJECT_AGENTS);
    return {
        skills: existsSync(skillDir) ? readdirSync(skillDir).filter((d) => existsSync(join(skillDir, d, "SKILL.md"))).sort() : [],
        agents: existsSync(agentDir) ? readdirSync(agentDir).filter((f) => f.endsWith(".md")).map((f) => f.slice(0, -3)).sort() : [],
    };
}

/**
 * A tool skill that points to the project skill. The source folder keeps the scripts and references, so one copy exists.
 * The front matter stays, so that the tool lists the skill with its own description.
 */
function skillPointer(id, text) {
    const { head } = frontMatter(text);
    const src = `${PROJECT_SKILLS}/${id}/SKILL.md`;
    // With `context: fork`, Claude Code gives the forked agent only this text, so it must name the task.
    const task = /^context:/m.test(head) ? [`Run \`${src}\` for $ARGUMENTS.`, ""] : [];
    return [
        "---",
        head,
        "---",
        "",
        `<!-- Generated by mf sync from ${src}. Do not edit. -->`,
        "",
        ...task,
        `Read and follow \`${src}\`. Its scripts and references are in that folder.`,
        "",
    ].join("\n");
}

/**
 * Generate the tool files: the skills of the selected packs, and the project skills and agents.
 * If a pack and the project have a skill with the same name, the project skill wins. A generated file without a source goes away.
 * Returns the problems that stop the sync.
 */
function syncGenerated(root, packs, manifests, w, vars, replaced = replacedSkills(root)) {
    const before = safeJson(readText(join(root, GENERATED)) ?? "") ?? {};
    for (const to of replaced) delete before[to];
    const after = {};
    const problems = [];
    const skillRoots = manifests.filter((m) => m.skills).map((m) => m.skills);
    const agentSteps = manifests.flatMap((m) => m.steps.filter((s) => s.op === "agents"));
    const own = (to) => !existsSync(join(root, to)) || Boolean(before[to]);
    // A project component must own its tool file, else two sources exist.
    const take = (to, owner) => {
        if (own(to)) return (after[to] = owner), true;
        if (owner !== "project") log.ok(`${to}: the project skill is used, not the skill of the pack ${owner}`);
        else problems.push(`${to}: a team file has this name. Move it to .mindforge/, then run mf.mjs sync.`);
        return false;
    };

    const { skills, agents } = projectComponents(root);
    for (const name of packs) {
        const packSkills = join(SOURCE, "packs", name, "skills");
        for (const skill of existsSync(packSkills) ? readdirSync(packSkills).filter((d) => existsSync(join(packSkills, d, "SKILL.md"))) : []) {
            if (skills.includes(skill)) {
                log.ok(`${PROJECT_SKILLS}/${skill}: the project skill is used, not the skill of the pack ${name}`);
                continue;
            }
            for (const base of skillRoots) if (take(`${base}/${skill}`, name)) syncSkill(root, join(packSkills, skill), `${base}/${skill}`, w);
        }
    }
    for (const id of skills) {
        const text = readFileSync(join(root, PROJECT_SKILLS, id, "SKILL.md"), "utf8");
        const name = parseAgent(text).data.name;
        if (name !== id) problems.push(`${PROJECT_SKILLS}/${id}/SKILL.md: name is "${name ?? ""}". It must be the folder name ${id}.`);
        for (const base of skillRoots) {
            const to = `${base}/${id}`;
            if (take(to, "project")) writeFolder(root, to, { "SKILL.md": skillPointer(id, text) }, w);
        }
    }
    for (const id of agents) {
        const text = readFileSync(join(root, PROJECT_AGENTS, `${id}.md`), "utf8");
        if (parseAgent(text).data.name !== id) problems.push(`${PROJECT_AGENTS}/${id}.md: name must be ${id}.`);
        for (const step of agentSteps) {
            const to = `${step.to}/${agentFile(step.format, id)}`;
            const out = agentFor(step.format, text, vars, step.models);
            const mark = `<!-- Generated by mf sync from ${PROJECT_AGENTS}/${id}.md. Do not edit. -->`;
            if (take(to, "project")) w.write(to, step.format !== "codex" ? out.replace(/^(---\n[\s\S]*?\n---\n)/, `$1\n${mark}\n`) : out);
        }
    }
    if (problems.length) return problems;
    for (const to of Object.keys(before).filter((p) => !after[p])) w.remove(to);
    if (Object.keys(after).length > 0) w.write(GENERATED, `${JSON.stringify(Object.fromEntries(Object.entries(after).sort()), null, 4)}\n`);
    else w.remove(GENERATED);
    return [];
}

function writeFolder(root, to, files, w) {
    for (const [f, text] of Object.entries(files)) w.write(join(to, f), text);
    if (existsSync(join(root, to))) for (const f of filesIn(join(root, to)).filter((f) => !(f in files))) w.remove(join(to, f));
}

function applyGenerated(root, packs, manifests, w, vars, replaced) {
    log.head("Generated tool files");
    const problems = syncGenerated(root, packs, manifests, w, vars, replaced);
    for (const p of problems) log.err(p);
    if (!problems.length) log.ok(`packs ${packs.join(", ") || "none"} · project ${Object.values(projectComponents(root)).flat().length} skills and agents`);
    return problems;
}

/**
 * `mf sync`: generate the tool files again from `.mindforge/custom/skills`, `.mindforge/custom/agents`, and the packs.
 * With `check`, write nothing and fail if a file differs.
 */
export function sync(root, { check = false } = {}) {
    const manifests = loadManifests(installedAgents(root));
    const project = readProject(root) ?? {};
    const w = makeWriter(root, check);
    const vars = { MCP_NAME: project.source?.server ?? "mindforge" };
    const problems = applyGenerated(root, Object.keys(project.packs ?? {}), manifests, w, vars);
    if (problems.length) process.exit(1);
    if (check && w.changed.length) {
        log.err(`${w.changed.length} generated files differ from the source. Run: node .mindforge/harness/bin/mf.mjs sync`);
        process.exit(1);
    }
}

// ---------- Git hooks ----------

function gitHooksDir(root) {
    const path = run("git", ["-C", root, "rev-parse", "--git-path", "hooks"]);
    return path ? resolve(root, path) : null;
}

/** The marked block that calls one harness hook from a shell hook of the team. */
function gitHookBlock(name) {
    const call = name === "pre-push"
        // Git gives the refs on stdin. Read them once, then give them again to the rest of the team hook.
        ? ['    mf_refs="$(cat)"', `    printf '%s\\n' "$mf_refs" | node "$mf_hook" "$@" || exit 1`,
            '    if [ -n "$mf_refs" ]; then', "        exec 0<<MF_REFS", "$mf_refs", "MF_REFS", "    else", "        exec 0</dev/null", "    fi"]
        : ['    node "$mf_hook" "$@" || exit 1'];
    return [GIT_BLOCK_BEGIN, `mf_hook="$(git rev-parse --show-toplevel)/.mindforge/harness/hooks/git/${name}.mjs"`, 'if [ -f "$mf_hook" ]; then', ...call, "fi", GIT_BLOCK_END].join("\n");
}

/**
 * Put the harness block in the shell hooks of a hook folder that the repository tracks (`core.hooksPath`).
 * The block goes after the first line, so it runs before an `exec` or an `exit` of the team.
 * Return false if the folder is not tracked. Then the caller prints the line to add.
 */
function installTrackedHooks(root, dir, dryRun) {
    const inside = relative(root, dir);
    if (!inside || inside.startsWith("..") || run("git", ["-C", root, "check-ignore", "-q", inside]) !== null) return false;
    const blockAt = new RegExp(`${GIT_BLOCK_BEGIN}[\\s\\S]*?${GIT_BLOCK_END}`);
    for (const name of GIT_HOOKS) {
        const path = join(inside, name);
        const current = readText(join(root, path));
        const block = gitHookBlock(name);
        let next;
        if (current === null) next = `#!/bin/sh\n\n${block}\n`;
        else if (blockAt.test(current)) next = current.replace(blockAt, () => block);
        else if (/^#!.*\b(ba|da|k|z)?sh\b/.test(current)) next = current.replace(/^(.*\n?)/, (first) => `${first}\n${block}\n`);
        else {
            log.warn(`${path}: not a shell script. Add a call to .mindforge/harness/hooks/git/${name}.mjs to it.`);
            continue;
        }
        if (next === current) {
            log.ok(name);
            continue;
        }
        if (!dryRun) {
            writeFileSync(join(root, path), next);
            if (current === null) chmodSync(join(root, path), 0o755);
        }
        log.ok(`${name}: ${dryRun ? "would write" : "wrote"} ${path}. Commit it, so that each clone gets it.`);
    }
    return true;
}

/**
 * Install the shared git hooks in this clone. They are local, so each clone runs this once.
 * A tracked hook folder (`core.hooksPath`) gets a marked block in each hook. Each clone gets it with git.
 * Another hook manager or a hook file of the team stays. Then the command prints the line to add.
 */
export function installGitHooks(root, dryRun = false) {
    log.head("Git hooks");
    const hooksPath = run("git", ["-C", root, "config", "core.hooksPath"]);
    const dir = gitHooksDir(root);
    const line = (name) => `node "$(git rev-parse --show-toplevel)/.mindforge/harness/hooks/git/${name}.mjs" "$@"`;
    if (!dir) return log.warn("not a git repository. No git hooks.");
    if (hooksPath && installTrackedHooks(root, dir, dryRun)) return "tracked";
    for (const name of GIT_HOOKS) {
        const target = join(dir, name);
        const current = readText(target);
        if (hooksPath || (current !== null && !current.includes(GIT_HOOK_MARK))) {
            log.warn(`${name}: the team has its own hook${hooksPath ? ` (core.hooksPath ${hooksPath})` : ""}. Add this line to it: ${line(name)}`);
            continue;
        }
        if (!dryRun) {
            mkdirSync(dir, { recursive: true });
            const script = `"$(git rev-parse --show-toplevel)/.mindforge/harness/hooks/git/${name}.mjs"`;
            writeFileSync(target, `#!/bin/sh\n${GIT_HOOK_MARK}\nf=${script}\n[ -f "$f" ] || exit 0\nexec node "$f" "$@"\n`);
            chmodSync(target, 0o755);
        }
        log.ok(`${name}`);
    }
}

/** Keep a literal token out of the repository (SEC-04). It saves the token outside and prints how to load it. */
function saveTokens(root, opts, tokens, dryRun) {
    const unique = [...new Set(tokens)];
    if (unique.length === 0) return;
    log.head("Token");
    if (unique.length > 1) log.warn(`${unique.length} different literal tokens were in the configs. The first one is saved.`);
    // Two projects can have the same folder name. The path hash keeps their tokens apart.
    const file = join(TOKEN_DIR, `${basename(root)}-${createHash("sha256").update(resolve(root)).digest("hex").slice(0, 8)}`);
    const shown = file.replace(homedir(), "~");
    if (dryRun) return log.warn(`a literal Mindforge token is in a config file. The install would move it to ${shown}, and the configs would read $${opts.tokenEnv}.`);
    mkdirSync(TOKEN_DIR, { recursive: true, mode: 0o700 });
    writeFileSync(file, unique[0], { mode: 0o600 });
    log.warn(`a literal Mindforge token was in a config file. It is now in ${shown} (mode 600), and the configs read $${opts.tokenEnv}.`);
    log.step(`Load it before you start the agent: export ${opts.tokenEnv}="$(cat ${shown})"`);
}

// ---------- Commands ----------

function parseList(value, fallback) {
    if (typeof value !== "string") return fallback;
    return value.split(",").map((s) => s.trim()).filter(Boolean);
}

function resolveRoot(flags) {
    const start = resolve(typeof flags.root === "string" ? flags.root : process.cwd());
    return gitRoot(start) ?? start;
}

function options(root, flags) {
    // The source, the server name, and the token variable belong to one project. Only the URL and the language have a default for the machine.
    const d = readDefaults();
    const project = taskSource(root);
    const mcpName = typeof flags["mcp-name"] === "string" ? flags["mcp-name"] : project.server ?? "mindforge";
    const urlFlag = typeof flags["mcp-url"] === "string" ? flags["mcp-url"] : null;
    const mcpUrl = urlFlag ?? existingMcpUrl(root, mcpName);
    const detected = mcpUrl ? "mindforge" : "prompt";
    const source = typeof flags.source === "string" ? flags.source : urlFlag ? "mindforge" : project.source ?? detected;
    return {
        mcpName,
        mcpUrl: source === "mindforge" ? (mcpUrl ?? process.env.MINDFORGE_MCP_URL ?? d.mcpUrl ?? null) : null,
        source,
        tokenEnv: typeof flags["token-env"] === "string" ? flags["token-env"] : existingTokenEnv(root, mcpName) ?? "MINDFORGE_MCP_TOKEN",
        lang: typeof flags.lang === "string" ? flags.lang : d.lang ?? "en",
        kind: typeof flags.kind === "string" ? flags.kind : "TODO (maintenance, migration, new, or none)",
        roles: parseList(flags.roles, ["dev"]),
        packs: parseList(flags.packs, defaultPacks()).filter((p) => p !== "none"),
        packsFlag: typeof flags.packs === "string",
        target: typeof flags.target === "string" ? flags.target : null,
        dryRun: Boolean(flags["dry-run"]),
    };
}

export async function install(flags, { upgrade = false } = {}) {
    await installProject(resolveRoot(flags), flags, upgrade);
}

async function installProject(root, flags, upgrade) {
    const opts = options(root, flags);
    if (resolve(root) === SOURCE || resolve(root) === resolve(SOURCE, "..")) throw new Error("Run install in a project folder, not in the harness source.");
    const agents = parseList(flags.agents, upgrade ? installedAgents(root) : []);
    if (agents.length === 0) {
        throw new Error(upgrade
            ? "No adapter found in this project. Give --agents claude,codex."
            : `Give --agents, for example --agents claude,codex. Known: ${knownAgents().join(", ")}.`);
    }
    if (!["prompt", "mindforge"].includes(opts.source)) throw new Error(`Unknown --source ${opts.source}. Known: prompt, mindforge.`);
    if (opts.source === "mindforge" && !opts.mcpUrl) throw new Error("The Mindforge source needs --mcp-url, for example --mcp-url http://localhost:8787/mcp.");
    for (const role of opts.roles) if (!existsSync(join(SOURCE, "core", "flows", `${role}.md`))) throw new Error(`No flow for the role "${role}". Known: dev.`);
    const declared = taskSource(root);
    const manifests = loadManifests(agents);
    const packs = selectedPacks(root, opts);
    checkPacks(packs);
    const w = makeWriter(root, opts.dryRun);
    const ctx = { mcp: Boolean(opts.mcpUrl), vars: { MCP_NAME: opts.mcpName, MCP_URL: opts.mcpUrl ?? "", TOKEN_ENV: opts.tokenEnv }, tokens: [] };

    process.stdout.write(`Mindforge harness ${harnessVersion(SOURCE)} → ${root}\nagents: ${agents.join(", ")} · source: ${opts.source}${opts.mcpUrl ? ` (${opts.mcpName} ${opts.mcpUrl}, token env ${opts.tokenEnv})` : ""}${opts.dryRun ? " · dry run" : ""}\n`);
    if (!gitRoot(root)) log.warn("this folder is not a git repository. The G1 hook needs git. Run git init.");

    if (declared.source && (declared.source !== opts.source || (opts.source === "mindforge" && declared.server !== opts.mcpName))) {
        log.warn(`${PROJECT_FILE} has source ${declared.source}, server ${declared.server ?? "none"}. The install does not change it. Set source.type ${opts.source}${opts.source === "mindforge" ? `, source.server ${opts.mcpName}` : ""}, or run again without the flags.`);
    }

    log.head("Harness");
    const replaced = replacedSkills(root);
    copyHarness(root, packs, w, { replace: upgrade });
    projectFiles(root, opts, w);
    if (opts.packsFlag) writeManifestPacks(root, packs, w);
    for (const m of manifests) applyAdapter(root, m, w, ctx);
    if (applyGenerated(root, packs, manifests, w, ctx.vars, replaced).length) throw new Error("Fix the generated tool files above, then run the command again.");
    const hooks = installGitHooks(root, opts.dryRun);
    saveTokens(root, opts, ctx.tokens, opts.dryRun);
    saveDefaults({ mcpUrl: opts.mcpUrl ?? readDefaults().mcpUrl, lang: opts.lang }, opts.dryRun);

    log.head("Next");
    if (openValues(safeJson(readText(join(root, PROJECT_FILE)) ?? "") ?? {}).length) log.step(`Open ${PROJECT_FILE} and replace each TODO.`);
    if (opts.mcpUrl && !process.env[opts.tokenEnv]) log.step(`Set ${opts.tokenEnv} in the shell that starts the agent.`);
    if (opts.source === "mindforge" && agents.includes("claude")) log.step("Claude Code: approve the project MCP server when Claude Code asks.");
    for (const m of manifests) for (const n of m.next ?? []) log.step(`${m.label}: ${n}`);
    log.step("Run: node .mindforge/harness/bin/mf.mjs doctor");
    log.step(`Commit the changes on a branch, and merge them through a merge request. ${w.changed.length} paths changed.`);
    const hooksPath = run("git", ["-C", root, "config", "core.hooksPath"]);
    if (hooks === "tracked") log.step(`Each other clone runs once: git config core.hooksPath ${hooksPath}`);
    else log.step("Each other clone runs once: node .mindforge/harness/bin/mf.mjs hooks");
}

// ---------- Doctor ----------

function hookRun(root, file, args, payload) {
    const out = spawnSync(process.execPath, [join(root, ".mindforge", "harness", "hooks", file), ...args], {
        input: JSON.stringify(payload),
        encoding: "utf8",
        timeout: 10_000,
        env: { ...process.env, MINDFORGE_PROJECT_DIR: root, CLAUDE_PROJECT_DIR: root },
    });
    return { status: out.status, stdout: out.stdout ?? "", stderr: out.stderr ?? "" };
}

async function checkMcp(url, token) {
    try {
        const res = await fetch(url, {
            method: "POST",
            headers: { "content-type": "application/json", accept: "application/json, text/event-stream", authorization: `Bearer ${token}` },
            body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "initialize", params: { protocolVersion: "2025-06-18", capabilities: {}, clientInfo: { name: "mf-doctor", version: "1" } } }),
            signal: AbortSignal.timeout(8000),
        });
        if (res.status !== 200) return res.status;
        // A proxy can answer 200 with no body when no site matches the host. Only an MCP answer counts.
        return /"serverInfo"/.test(await res.text()) ? 200 : "HTTP 200 without an MCP answer. Check the host and the port of the URL against the proxy";
    } catch (err) {
        return err.name === "TimeoutError" ? "timeout" : "unreachable";
    }
}

/** Config files with a literal token for the MCP server `name` (K-11). */
function scanLiteralTokens(root, name) {
    const hits = [];
    const auth = (headers) => typeof headers?.Authorization === "string" && LITERAL_BEARER.test(headers.Authorization);
    if (auth(safeJson(readText(join(root, ".mcp.json")) ?? "")?.mcpServers?.[name]?.headers)) hits.push(".mcp.json");
    const codex = tomlParts(readText(join(root, ".codex", "config.toml")) ?? "").tables.find((t) => t.header === `mcp_servers.${name}`);
    if (codex?.lines.some((l) => /^\s*bearer_token\s*=/.test(l))) hits.push(".codex/config.toml");
    return hits;
}

/** The MCP server `name` in the Claude Code config of the person: the local scope of this project, and the user scope. */
function claudeUserServers(root, name) {
    const config = safeJson(readText(join(homedir(), ".claude.json")) ?? "");
    return { local: config?.projects?.[resolve(root)]?.mcpServers?.[name] ?? null, user: config?.mcpServers?.[name] ?? null };
}

/** The JSON paths of the open values (`TODO`, `<name>`) in an overlay. */
function openValues(value, path = "") {
    if (typeof value === "string") return isOpen(value) && value.trim() !== "" ? [path || "/"] : [];
    if (value && typeof value === "object") return Object.entries(value).flatMap(([k, v]) => openValues(v, `${path}/${k}`));
    return [];
}

// Skills of the company store that bring their own plan, approval, review, or branch steps. With the harness, two processes run at once (kernel §4).
const PROCESS_SKILLS = ["brainstorming", "writing-plans", "executing-plans", "code-review-workflow", "git-worktrees"];

/**
 * The registry check: each skill, agent, and check that a step names exists, and each project component has a use.
 * A skill or an agent can also come from a pack or from the team folder of a tool.
 */
function componentProblems(root, effective, project) {
    const errors = [];
    const warnings = [];
    const manifests = loadManifests(installedAgents(root));
    const { skills, agents } = projectComponents(root);
    const skillRoots = manifests.filter((m) => m.skills).map((m) => m.skills);
    const agentDirs = manifests.flatMap((m) => m.steps.filter((s) => s.op === "agents").map((s) => ({ dir: s.to, ext: agentFile(s.format, "").slice(1) })));
    const hasSkill = (id) => skills.includes(id) || skillRoots.some((r) => existsSync(join(root, r, id, "SKILL.md")));
    const hasAgent = (id) => agents.includes(id) || agentDirs.some((d) => existsSync(join(root, d.dir, `${id}.${d.ext}`)));
    const used = new Set(project.standalone ?? []);
    const rivals = PROCESS_SKILLS.filter(hasSkill);
    if (rivals.length) warnings.push(`skills with their own process: ${rivals.join(", ")}. Remove them from this project, because the harness already has these steps.`);
    for (const step of effective.steps) {
        for (const id of step.skills ?? []) (used.add(id), hasSkill(id) || errors.push(`step ${step.id}: no skill ${id} in ${PROJECT_SKILLS}/ or a tool skill folder`));
        for (const id of step.agents ?? []) (used.add(id), hasAgent(id) || errors.push(`step ${step.id}: no agent ${id} in ${PROJECT_AGENTS}/ or a tool agent folder`));
        for (const id of step.checks ?? []) if (!effective.checks[id]) errors.push(`step ${step.id}: the check ${id} is not in checks of ${PROJECT_FILE}`);
    }
    for (const [id, command] of Object.entries(effective.checks)) {
        const program = command.trim().split(/\s+/)[0];
        if (/\//.test(program) && !existsSync(join(root, program))) errors.push(`check ${id}: ${program} does not exist`);
        if (!effective.steps.some((s) => (s.checks ?? []).includes(id))) warnings.push(`check ${id} is not used by a step`);
    }
    for (const id of [...skills, ...agents]) if (!used.has(id)) warnings.push(`${id} is not used by a step. Add it to a slot, or to standalone in ${PROJECT_FILE}.`);
    return { errors, warnings };
}

/** The policy files of this project that have no owner in CODEOWNERS. The first file counts, and its last line that matches wins. */
function unownedPolicyFiles(root) {
    const file = [".github/CODEOWNERS", "CODEOWNERS", "docs/CODEOWNERS", ".gitlab/CODEOWNERS"].find((f) => existsSync(join(root, f)));
    const lines = (file ? readText(join(root, file)) : "").split("\n").map((l) => l.replace(/#.*/, "").trim().split(/\s+/)).filter(([pattern]) => pattern);
    const matches = (pattern, path) => {
        const glob = (/\/./.test(pattern) ? "" : "**/") + pattern.replace(/^\/|\/$/g, "");
        return globRe(glob).test(path) || (!glob.endsWith("*") && globRe(`${glob}/**`).test(path));
    };
    return POLICY_FILES.filter((p) => p.startsWith(".mindforge/") || p === file || existsSync(join(root, p.replace("/**", ""))))
        .filter((p) => !lines.findLast(([pattern]) => matches(pattern, p.replace("**", "any/file")))?.[1]);
}

export async function doctor(flags) {
    const root = resolveRoot(flags);
    const errors = [];
    const fail = (m) => (errors.push(m), log.err(m));
    const harness = join(root, ".mindforge", "harness");
    const projectText = readText(join(root, PROJECT_FILE));
    process.stdout.write(`Mindforge doctor → ${root}\n`);

    log.head("Base");
    const major = Number(process.versions.node.split(".")[0]);
    if (major >= 18) log.ok(`node ${process.versions.node}`);
    else fail(`node ${process.versions.node}: the hooks need Node 18 or later`);
    if (gitRoot(root)) log.ok("git repository");
    else fail("not a git repository: run git init");
    const have = harnessVersion(harness);
    if (!have) fail(".mindforge/harness is missing: run install");
    else if (SOURCE !== resolve(harness) && harnessVersion(SOURCE) !== have) log.warn(`.mindforge/harness is ${have}, the source is ${harnessVersion(SOURCE)}: run upgrade`);
    else log.ok(`.mindforge/harness ${have}`);
    const project = safeJson(projectText ?? "");
    if (projectText === null) fail(`${PROJECT_FILE} is missing: run install`);
    else if (!project) fail(`${PROJECT_FILE} is not valid JSON`);
    else {
        const open = openValues(project);
        if (open.length) log.warn(`${PROJECT_FILE} has ${open.length} open values: ${open.join(", ")}`);
        else log.ok(`${PROJECT_FILE} has no open values`);
        if (have) {
            const { problems, process: effective } = resolveProcess(harness, project);
            for (const p of problems) fail(`${PROJECT_FILE}: ${p}`);
            if (effective) {
                log.ok(`the process resolves: ${effective.definition}, ${effective.steps.length} steps, ${effective.floors.length} floors`);
                const { errors: wrong, warnings } = componentProblems(root, effective, project);
                for (const p of wrong) fail(p);
                for (const p of warnings) log.warn(p);
                if (!wrong.length) log.ok("each skill, agent, and check of the steps exists");
                const w = makeWriter(root, true, true);
                const syncProblems = syncGenerated(root, Object.keys(project.packs ?? {}), loadManifests(installedAgents(root)), w, { MCP_NAME: project.source?.server ?? "mindforge" });
                for (const p of syncProblems) fail(p);
                if (!syncProblems.length && w.changed.length) fail(`${w.changed.length} generated tool files differ from .mindforge/: run mf.mjs sync`);
                else if (!syncProblems.length) log.ok("the generated tool files match .mindforge/");
            }
        }
        for (const p of lensPolicyProblems(root)) fail(`${PROJECT_FILE} required_lenses: ${p}`);
        // Without a test command, `done build` runs no test. For old code, add characterization tests first.
        if (!Object.entries(project.commands ?? {}).some(([k, c]) => /^test/.test(k) && !isOpen(c))) {
            log.warn(`${PROJECT_FILE} has no test command. \`done build\` cannot prove a change. Add a test runner, or characterization tests for old code.`);
        }
    }
    if (run("gitleaks", ["version"]) === null) log.warn("gitleaks is not on this machine. It is optional: pre-commit then finds only common secrets (install.md §5).");
    const open = unownedPolicyFiles(root);
    if (open.length) log.warn(`no code owner for ${open.join(", ")}: a merge request can change its own rules with no owner approval (install.md §5)`);
    console.log("Doctor does not see the settings of the code host. Test them with a merge request (install.md §6).");
    const ignored = readText(join(root, ".gitignore")) ?? "";
    if (TASKS_IGNORE.every((line) => ignored.includes(line)) && !/^\/?\.mindforge\/tasks\/?$/m.test(ignored)) log.ok(".gitignore keeps the plan files and ignores the other task files");
    else fail(`.gitignore needs these lines, and no line /.mindforge/tasks/: ${TASKS_IGNORE.join(" ")}. Run upgrade.`);

    const source = taskSource(root).source ?? "prompt";
    log.head(`Task source: ${source}`);
    if (source === "mindforge") {
        const { mcpName: name, tokenEnv } = options(root, flags);
        const url = existingMcpUrl(root, name);
        const leaks = scanLiteralTokens(root, name);
        if (leaks.length) fail(`literal token in ${leaks.join(", ")} (K-11): run install again, it moves the token out`);
        else log.ok("no literal token in the agent configs");
        // Claude Code uses the local scope before .mcp.json. A local server with the same name hides the project server.
        const personal = claudeUserServers(root, name);
        const hidden = `~/.claude.json has a local MCP server "${name}" for this project. It replaces .mcp.json. Run: claude mcp remove ${name} -s local`;
        if (personal.local && personal.local.url !== url) fail(`${hidden}. Its URL is ${personal.local.url}`);
        else if (personal.local) log.warn(hidden);
        for (const [scope, server] of Object.entries(personal)) {
            if (server && typeof server.headers?.Authorization === "string" && LITERAL_BEARER.test(server.headers.Authorization)) log.warn(`~/.claude.json has a literal token in the ${scope} MCP server "${name}". Use \${${tokenEnv}}`);
        }
        if (!url) fail(`no MCP server "${name}" in the agent configs`);
        else if (!process.env[tokenEnv]) log.warn(`${tokenEnv} is not set in this shell. The MCP check is skipped.`);
        else {
            const status = await checkMcp(url, process.env[tokenEnv]);
            if (status === 200) log.ok(`${url} answers initialize`);
            else if (status === 401 || status === 403) fail(`${url} rejects the token (HTTP ${status})`);
            else fail(`${url}: ${typeof status === "number" ? `HTTP ${status}` : status}`);
        }
    } else log.ok("prompt or file: no connection to check");

    if (have) {
        log.head("Tool hooks");
        const g2 = hookRun(root, "g2-gate.mjs", [], { tool_name: "Bash", tool_input: { command: "git push origin HEAD:refs/heads/main" }, cwd: root });
        if (g2.status === 2) log.ok("G2 denies a push to main");
        else fail(`G2 did not deny a push to main (exit ${g2.status}) ${g2.stderr.trim()}`);
        const ask = hookRun(root, "g2-gate.mjs", [], { tool_name: "Bash", tool_input: { command: "git push origin task/CR-1" }, cwd: root });
        if (/"ask"/.test(ask.stdout)) log.ok("G2 asks before a push");
        else fail("G2 did not ask before a push");
        const start = hookRun(root, "session-start.mjs", [], { hook_event_name: "SessionStart", cwd: root });
        if (start.status === 0) log.ok("session start");
        else fail(`session start failed (exit ${start.status})`);
        const self = hookRun(root, "g2-gate.mjs", [], { tool_name: "Bash", tool_input: { command: "node .mindforge/harness/bin/mf.mjs approve CR-1 --manual --words ok" }, cwd: root });
        if (self.status === 2) log.ok("G2 denies a self-approval with --manual");
        else fail("G2 did not deny approve --manual");
        const g1 = hookRun(root, "g1-gate.mjs", [], { tool_name: "apply_patch", tool_input: { command: "*** Begin Patch\n*** Update File: README.md\n*** End Patch" }, cwd: root });
        if (g1.status === 0 || g1.status === 2) log.ok(`G1 reads an apply_patch call (exit ${g1.status})`);
        else fail(`G1 crashed (exit ${g1.status}) ${g1.stderr.trim()}`);
    }

    log.head("Git hooks");
    const dir = gitHooksDir(root);
    for (const name of GIT_HOOKS) {
        const text = dir ? readText(join(dir, name)) : null;
        if (text?.includes(`hooks/git/${name}.mjs`)) log.ok(name);
        else log.warn(`${name} does not call the harness hook: run node .mindforge/harness/bin/mf.mjs hooks`);
    }

    const agents = installedAgents(root);
    if (agents.length === 0) fail("no tool adapter is installed: run install --agents ...");
    if (agents.includes("claude")) doctorClaude(root, fail);
    if (agents.includes("codex")) doctorCodex(root, fail);

    process.stdout.write(`\n${errors.length ? `${errors.length} problem(s).` : "No problems."}\n`);
    return errors.length ? 1 : 0;
}

// The first Claude Code version that reads "onFailure" of a hook.
const CLAUDE_MIN = [2, 1, 295];

/** True if version a is b or later. */
function newer(a, b) {
    const i = a.findIndex((n, k) => n !== b[k]);
    return i < 0 || a[i] > b[i];
}

function doctorClaude(root, fail) {
    log.head("Claude Code");
    const settings = safeJson(readText(join(root, ".claude", "settings.json")) ?? "");
    if (!settings) return fail(".claude/settings.json is not valid JSON");
    const commands = Object.values(settings.hooks ?? {}).flat().flatMap((e) => e.hooks ?? []).map((h) => h.command);
    for (const hook of ["g1-gate.mjs", "g2-gate.mjs", "session-start.mjs", "after-edit.mjs", "human-turn.mjs", "subagent-start.mjs"]) {
        if (commands.some((c) => c.includes(`hooks/${hook}`))) log.ok(`hook ${hook}`);
        else fail(`.claude/settings.json has no ${hook} hook`);
    }
    // A gate that crashes must block the call. The default of Claude Code lets the call go ahead.
    const gates = Object.values(settings.hooks ?? {}).flat().flatMap((e) => e.hooks ?? []).filter((h) => /hooks\/g[12]-gate\.mjs/.test(h.command ?? ""));
    if (gates.length >= 2 && gates.every((h) => h.onFailure === "block")) log.ok("G1 and G2 block the call if the hook fails");
    else fail(`.claude/settings.json: set "onFailure": "block" on the G1 and G2 hooks, or run upgrade`);
    const version = onPath("claude") ? /(\d+)\.(\d+)\.(\d+)/.exec(run("claude", ["--version"]) ?? "") : null;
    if (!version) log.warn(`claude is not on PATH, or did not give its version. "onFailure": "block" needs Claude Code ${CLAUDE_MIN.join(".")} or later.`);
    else if (newer(version.slice(1).map(Number), CLAUDE_MIN)) log.ok(`Claude Code ${version[0]} keeps the gates closed if a hook fails`);
    else fail(`Claude Code ${version[0]} ignores "onFailure": "block", so a gate that crashes lets the call go ahead. Update Claude Code to ${CLAUDE_MIN.join(".")} or later.`);
    if (!(readText(join(root, ".claude", "rules", "mindforge-harness.md")) ?? "").includes(".mindforge/harness/core/kernel.md")) fail(".claude/rules/mindforge-harness.md does not point to the kernel: run upgrade");
    const reviewer = readText(join(root, ".claude", "agents", "mf-reviewer.md"));
    if (reviewer === null) fail(".claude/agents/mf-reviewer.md is missing");
    else if (!HARNESS_TEXT.test(reviewer)) fail(".claude/agents/mf-reviewer.md is not the harness file. Rename the team file, then run upgrade");
}

function doctorCodex(root, fail) {
    log.head("Codex CLI");
    if (!(readText(join(root, "AGENTS.md")) ?? "").includes(".mindforge/harness/core/kernel.md")) fail("AGENTS.md does not point to the kernel");
    const hooks = readText(join(root, ".codex", "hooks.json")) ?? "";
    if (!safeJson(hooks)) fail(".codex/hooks.json is not valid JSON");
    else for (const hook of ["g1-gate.mjs", "g2-gate.mjs", "session-start.mjs", "human-turn.mjs"]) if (!hooks.includes(`hooks/${hook}`)) fail(`.codex/hooks.json has no ${hook} hook`);
    const user = readText(join(homedir(), ".codex", "config.toml")) ?? "";
    const trusted = new RegExp(`\\[projects\\."${root.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}"\\][^\\[]*trust_level\\s*=\\s*"trusted"`).test(user);
    if (trusted) log.ok("the project is trusted in ~/.codex/config.toml");
    else log.warn(`the project is not trusted, so Codex skips .codex/. Add to ~/.codex/config.toml:\n          [projects."${root}"]\n          trust_level = "trusted"`);
    if (!onPath("codex")) return log.warn("codex is not on PATH. The rules check is skipped.");
    const out = spawnSync("codex", ["execpolicy", "check", "--rules", join(root, ".codex", "rules", "mindforge.rules"), "git", "push", "--force"], { cwd: root, encoding: "utf8", timeout: 20_000 });
    if (/forbidden/i.test(`${out.stdout}${out.stderr}`)) log.ok("rules forbid git push --force");
    else fail(`codex execpolicy did not forbid git push --force: ${(out.stdout || out.stderr).trim().slice(0, 200)}`);
}

export const INSTALL_USAGE = `  install --agents A,B [--source prompt|mindforge] [--mcp-url URL] [--mcp-name NAME] [--token-env VAR]
          [--kind maintenance|migration|new|none] [--roles dev] [--packs A,B] [--lang en|vi|ja] [--target BRANCH] [--root DIR] [--dry-run]
                                         Install the harness into a project. Agents: claude, codex.
                                         The default source is prompt. --mcp-url selects the Mindforge source.
  upgrade [--agents A,B] [--dry-run]     Replace .mindforge/harness with this source, and refresh the adapter files
  hooks                                  Install the git hooks in this clone (each clone runs it once)
  doctor                                 Check the install: files, task source, tool hooks, git hooks, each tool
  sync [--check]                         Generate the tool skills and agents from .mindforge/custom/skills, .mindforge/custom/agents, and the packs`;
