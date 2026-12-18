#!/usr/bin/env node
// G2 gate (K-05, K-06, K-11) as a PreToolUse hook on shell and MCP tools.
// Tools: Claude Code and Codex CLI (`--host codex`).
// A permission pattern matches the command text only. This hook reads the command, so another spelling does not avoid it.
//
// It denies (exit 2) in every mode: force push, push to a protected branch, merge on the code host, print of the code host token,
// and a git command that skips the git hooks (`--no-verify`, `commit -n`, a change of `core.hooksPath`).
// It asks (JSON output): other pushes, code host writes, network writes, Mindforge MCP write tools.
// An indirect command, such as a script or an alias, can still avoid it. The git hooks and the code host stay the hard stop.
// The tool permissions and sandbox protect secret files. This hook does not check them.
// On the Skill tool of Claude Code, it only adds a `skill` event to the trail of the open task, and never blocks.
// Codex CLI cannot ask from a hook, so `--host codex` exits 0 without output.
// The Codex adapter asks through `.codex/rules/` and MCP `approval_mode` instead.

import { appendFileSync } from "node:fs";
import { join } from "node:path";
import { currentBranch, hasProject, isOpen, projectRoot, protectedBranches, readInput, readProject, readTask, taskEnded, taskOfBranch } from "./lib.mjs";

// `approve_plan` records the Yes of the person, so only the person can confirm it.
const MCP_WRITE_TOOLS = /^mcp__.+__(approve_plan|report_review|report_result|propose_finding)$/;
const SHELL_WRAPPERS = new Set(["bash", "sh", "zsh", "dash"]);
const PREFIX_WORDS = new Set(["env", "sudo", "nohup", "time", "command", "exec"]);
const GIT_GLOBAL_WITH_VALUE = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace"]);
const PUSH_WITH_VALUE = new Set(["-o", "--push-option", "--repo", "--receive-pack", "--exec"]);
const PUSH_DENY_FLAGS = /^(-f|--force|--force-with-lease(=.*)?|--force-if-includes|--mirror|--all|-[a-zA-Z]*f[a-zA-Z]*)$/;
// Short options of `git commit` that take a value. In a group such as `-am`, the rest of the word after one of them is its value.
const COMMIT_VALUE_SHORT = "mFCctSu";
const COMMIT_VALUE_LONG = new Set(["--message", "--file", "--author", "--date", "--template", "--reuse-message", "--reedit-message", "--fixup", "--squash", "--trailer", "--cleanup"]);
const SKIP_HOOKS = { kind: "deny", reason: "K-11, K-03: \"--no-verify\" skips the git hooks: the secret scan and the G1 check. Fix the cause. A person decides about a false match in their own terminal." };
const HOST_READ_ACTIONS = new Set(["view", "list", "ls", "status", "diff", "checks", "browse", "clone"]);
const API_WRITE_FLAGS = /^(-f|-F|--field|--raw-field|--input)$/;
const CURL_WRITE_FLAGS = /^(-d|--data.*|-F|--form.*|-T|--upload-file|--json|--post-data|--post-file|--body-data|--body-file)$/;

const RANK = { none: 0, ask: 1, deny: 2 };

function decide(current, next) {
    return RANK[next.kind] > RANK[current.kind] ? next : current;
}

/** Shell words of one segment with quotes removed. Good enough for a gate that only asks or denies. */
function words(segment) {
    return (segment.match(/"(?:[^"\\]|\\.)*"|'[^']*'|\S+/g) ?? []).map((w) => w.replace(/^(["'])([\s\S]*)\1$/, "$2"));
}

/** Split a command line at the shell operators. */
function segments(command) {
    return command.split(/&&|\|\||[;|\n]/).map((s) => s.trim()).filter(Boolean);
}

/** Remove leading `VAR=value` words and prefix commands such as `env` or `sudo`. */
function stripPrefixes(tokens) {
    let i = 0;
    while (i < tokens.length && (/^[A-Za-z_][A-Za-z0-9_]*=/.test(tokens[i]) || PREFIX_WORDS.has(tokens[i]))) i++;
    return tokens.slice(i);
}

/** The hosts of the project. An empty list turns the host check off. */
function allowedHosts(root) {
    return (readProject(root).hosts ?? []).filter((host) => !isOpen(host)).map((host) => host.toLowerCase());
}

function checkPush(args, dir, protectedSet) {
    const refspecs = [];
    let remoteSeen = false;
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (PUSH_DENY_FLAGS.test(arg)) return { kind: "deny", reason: `K-06: "git push ${arg}" can rewrite or overwrite shared history.` };
        if (PUSH_WITH_VALUE.has(arg)) {
            i++;
            continue;
        }
        if (arg.startsWith("-")) continue;
        if (!remoteSeen) {
            remoteSeen = true;
            continue;
        }
        refspecs.push(arg);
    }
    const here = currentBranch(dir);
    const targets = refspecs.length > 0 ? refspecs : [here ?? "HEAD"];
    for (const spec of targets) {
        if (spec.startsWith("+")) return { kind: "deny", reason: `K-06: the refspec "${spec}" forces the push.` };
        const dst = (spec.includes(":") ? spec.slice(spec.lastIndexOf(":") + 1) : spec).replace(/^refs\/heads\//, "");
        const branch = dst === "HEAD" || dst === "" ? here : dst;
        if (branch && protectedSet.has(branch)) return { kind: "deny", reason: `K-06: "${branch}" is a protected branch. Push the task branch only.` };
    }
    return { kind: "ask", reason: "G2 (K-05): a push is an external action. Approve this exact commit and target." };
}

/**
 * True if a git command skips the git hooks: `--no-verify` on commit, merge, or push, and `-n` on commit.
 * `git merge -n` means `--no-stat`, so only commit reads `-n`.
 */
function skipsHooks(sub, args) {
    for (let i = 0; i < args.length; i++) {
        const arg = args[i];
        if (arg === "--") return false;
        if (arg === "--no-verify") return true;
        if (sub !== "commit") continue;
        if (COMMIT_VALUE_LONG.has(arg)) {
            i++;
            continue;
        }
        if (!/^-[^-]/.test(arg)) continue;
        for (const [at, ch] of [...arg.slice(1)].entries()) {
            if (ch === "n") return true;
            if (COMMIT_VALUE_SHORT.includes(ch)) {
                if (at === arg.length - 2 && "mFCct".includes(ch)) i++;
                break;
            }
        }
    }
    return false;
}

/** A change of `core.hooksPath` turns the git hooks off. Reading it is allowed. */
function changesHooksPath(sub, args) {
    if (sub !== "config" || !args.some((a) => /^core\.hookspath$/i.test(a))) return false;
    return !args.some((a) => ["--get", "--get-all", "--get-regexp", "-l", "--list", "--show-origin", "get"].includes(a));
}

function checkCodeHost(tokens) {
    const [cli, group, action] = tokens;
    if (action === "merge" && (group === "pr" || group === "mr")) return { kind: "deny", reason: "K-06: do not merge on the code host. A person merges." };
    if (group === "api") {
        const method = tokens.find((t, i) => tokens[i - 1] === "-X" || tokens[i - 1] === "--method" || /^-X./.test(t));
        const writes = (method && !/GET$/i.test(method)) || tokens.some((t) => API_WRITE_FLAGS.test(t));
        return writes ? { kind: "ask", reason: `G2 (K-05): "${cli} api" with a write is an external action.` } : { kind: "none" };
    }
    if (group === "auth" && action === "token") return { kind: "deny", reason: "K-11: do not print the code host token." };
    if (!action || HOST_READ_ACTIONS.has(action)) return { kind: "none" };
    return { kind: "ask", reason: `G2 (K-05): "${cli} ${group} ${action}" writes to the code host.` };
}

function checkNetwork(tokens, hosts) {
    const writeMethod = tokens.find((t, i) => ["-X", "--request", "--method"].includes(tokens[i - 1]) || /^-X[A-Z]/.test(t));
    if ((writeMethod && !/(GET|HEAD)$/i.test(writeMethod)) || tokens.some((t) => CURL_WRITE_FLAGS.test(t))) {
        return { kind: "ask", reason: `G2 (K-05): "${tokens[0]}" sends data. A remote write is an external action.` };
    }
    if (hosts.length === 0) return { kind: "none" };
    for (const t of tokens) {
        const host = /^[a-z]+:\/\/([^/:?#]+)/i.exec(t)?.[1]?.toLowerCase();
        if (host && !hosts.some((h) => host === h || host.endsWith(`.${h}`))) {
            return { kind: "ask", reason: `${host} is not in the hosts of .mindforge/project.json.` };
        }
    }
    return { kind: "none" };
}

/** Only the person approves G1, and only the human-turn hook writes its record (K-03). */
function checkRecords(tokens, segment) {
    if (/\bmf\.mjs\b/.test(segment) && tokens.includes("approve") && tokens.includes("--manual")) {
        return { kind: "deny", reason: "K-03: \"approve --manual\" is for a person in a terminal. Ask the person, then run approve without --manual." };
    }
    const writes = /(>|\btee\b|\bsed\b|\bcp\b|\bmv\b|\brm\b|\btouch\b|\btruncate\b|\bnode\b|\bpython|\bperl\b)/.test(segment);
    if (/human-turn/.test(segment) && writes) {
        return { kind: "deny", reason: "K-03: only the human-turn hook writes the human-turn file." };
    }
    // The trail says if the task is closed and which risk G1 approved. A person may still allow a repair.
    const record = /(trail\.jsonl|process\.json)\b/;
    const recordWrite = /(>>?|\btee\b(\s+-a)?)\s*\S*(trail\.jsonl|process\.json)\b/.test(segment)
        || (record.test(segment) && (/\b(cp|mv|rm|touch|truncate|dd|node|python\d?|perl)\b/.test(segment) || /\bsed\b[^|]*\s-i/.test(segment)));
    if (recordWrite) {
        return { kind: "ask", strict: true, reason: "K-03: only mf.mjs writes trail.jsonl and process.json. They decide G1 and the approved risk. Allow only a repair that you asked for." };
    }
    return { kind: "none" };
}

function checkSegment(segment, ctx) {
    const raw = words(segment);
    let result = checkRecords(raw, segment);
    const tokens = stripPrefixes(raw);
    if (tokens.length === 0) return result;

    // Check the inner command of `sh -c "<command>"` and `eval <command>`.
    if (SHELL_WRAPPERS.has(tokens[0]) && tokens[1] === "-c" && tokens[2]) return decide(result, checkCommand(tokens[2], ctx));
    if (tokens[0] === "eval") return decide(result, checkCommand(tokens.slice(1).join(" "), ctx));

    if (tokens[0] === "git") {
        let i = 1;
        let dir = ctx.cwd;
        let hooksOff = false;
        while (i < tokens.length && tokens[i].startsWith("-")) {
            if (tokens[i] === "-C") dir = tokens[i + 1] ?? dir;
            if (tokens[i] === "-c" && /^core\.hookspath=/i.test(tokens[i + 1] ?? "")) hooksOff = true;
            i += GIT_GLOBAL_WITH_VALUE.has(tokens[i]) ? 2 : 1;
        }
        const [sub, args] = [tokens[i], tokens.slice(i + 1)];
        if (hooksOff || changesHooksPath(sub, args)) result = decide(result, { kind: "deny", reason: "K-11, K-03: a change of core.hooksPath turns the git hooks off." });
        if (skipsHooks(sub, args)) result = decide(result, SKIP_HOOKS);
        if (sub === "push") result = decide(result, checkPush(args, dir, ctx.protectedSet));
    } else if (tokens[0] === "gh" || tokens[0] === "glab") {
        result = decide(result, checkCodeHost(tokens));
    } else if (tokens[0] === "curl" || tokens[0] === "wget") {
        result = decide(result, checkNetwork(tokens, ctx.hosts));
    }
    return result;
}

function checkCommand(command, ctx) {
    if (/\|\s*g1\s*\|/.test(command) && /\bapproved\b/.test(command)) {
        return { kind: "deny", reason: "K-03: do not write the g1 line by hand. Run mf.mjs approve after the person answers." };
    }
    let result = segments(command).reduce((acc, segment) => decide(acc, checkSegment(segment, ctx)), { kind: "none" });
    if (result.kind === "none" && /\bgit\b[\s\S]*\bpush\b/.test(command)) {
        result = { kind: "ask", reason: "G2 (K-05): the command seems to push, but the hook cannot read it." };
    }
    return result;
}

const input = readInput();
if (!input) process.exit(0);

const root = projectRoot(input);
if (!hasProject(root)) process.exit(0);

// The use of each skill in a task: the data to move a project skill to the company layer (ARCHITECTURE §11).
if (input.tool_name === "Skill") {
    try {
        const skill = String(input.tool_input?.skill ?? "").slice(0, 200);
        const cwd = input.cwd ?? root;
        const code = skill ? taskOfBranch(currentBranch(cwd), root, cwd) : null;
        const t = code ? readTask(root, code) : null;
        if (t?.stateText && !taskEnded(t)) appendFileSync(join(t.dir, "trail.jsonl"), `${JSON.stringify({ at: new Date().toISOString(), task: code, event: "skill", skill })}\n`);
    } catch {
        // A record that fails must not stop the skill.
    }
    process.exit(0);
}

let result = { kind: "none" };
if (MCP_WRITE_TOOLS.test(input.tool_name ?? "")) {
    result = { kind: "ask", reason: "G2 (K-05): a Mindforge MCP write tool is an external action. Approve this exact content." };
} else if (input.tool_name === "Bash" && typeof input.tool_input?.command === "string") {
    const ctx = { cwd: input.cwd ?? root, protectedSet: protectedBranches(root), hosts: allowedHosts(root) };
    result = checkCommand(input.tool_input.command, ctx);
}

const host = process.argv.includes("--host") ? process.argv[process.argv.indexOf("--host") + 1] : "claude";
// A host that cannot ask denies a strict ask.
if (result.kind === "ask" && result.strict && host !== "claude") result = { kind: "deny", reason: result.reason };
if (result.kind === "deny") {
    process.stderr.write(`G2 gate (${result.reason})\n`);
    process.exit(2);
}
if (result.kind === "ask" && host === "claude") {
    process.stdout.write(JSON.stringify({
        hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: result.reason },
    }));
}
process.exit(0);
