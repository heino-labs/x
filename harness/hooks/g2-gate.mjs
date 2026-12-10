#!/usr/bin/env node
// G2 gate (K-05, K-06, K-11). Use it as a PreToolUse hook on shell and MCP tools.
// Tools: Claude Code, Codex CLI (`--host codex`).
// A permission pattern matches the command text only. This hook reads the command, so a changed spelling does not avoid it.
//
// Decisions:
// - Deny (exit 2) in every permission mode: force push, push to a protected branch, merge on the code host, print of the code host token.
// - Ask (JSON output) the person: other pushes, code host writes, network writes, Mindforge MCP write tools.
// Indirect commands (a script, an alias) can still avoid it. The git hooks and the code host stay the hard stop.
// The permissions and the sandbox of the tool protect secret files. This hook does not check them.
// Codex CLI cannot ask from a hook. With `--host codex`, an ask result exits 0 without output.
// The Codex adapter asks through `.codex/rules/` and MCP `approval_mode` instead.

import { currentBranch, hasProject, isOpen, projectRoot, protectedBranches, readInput, readProject } from "./lib.mjs";

// `approve_plan` records the Yes of the person, so only the person can confirm it.
const MCP_WRITE_TOOLS = /^mcp__.+__(approve_plan|report_review|report_result|propose_finding)$/;
const SHELL_WRAPPERS = new Set(["bash", "sh", "zsh", "dash"]);
const PREFIX_WORDS = new Set(["env", "sudo", "nohup", "time", "command", "exec"]);
const GIT_GLOBAL_WITH_VALUE = new Set(["-C", "-c", "--git-dir", "--work-tree", "--namespace"]);
const PUSH_WITH_VALUE = new Set(["-o", "--push-option", "--repo", "--receive-pack", "--exec"]);
const PUSH_DENY_FLAGS = /^(-f|--force|--force-with-lease(=.*)?|--force-if-includes|--mirror|--all|-[a-zA-Z]*f[a-zA-Z]*)$/;
const HOST_READ_ACTIONS = new Set(["view", "list", "ls", "status", "diff", "checks", "browse", "clone"]);
const API_WRITE_FLAGS = /^(-f|-F|--field|--raw-field|--input)$/;
const CURL_WRITE_FLAGS = /^(-d|--data.*|-F|--form.*|-T|--upload-file|--json|--post-data|--post-file|--body-data|--body-file)$/;

const RANK = { none: 0, ask: 1, deny: 2 };

function decide(current, next) {
    return RANK[next.kind] > RANK[current.kind] ? next : current;
}

/** Shell words of one segment. Quotes are removed. Good enough for a gate that only asks or denies. */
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
    if (/human-turn/.test(segment) && /(>|\btee\b|\bsed\b|\bcp\b|\bmv\b|\brm\b|\btouch\b|\bnode\b|\bpython)/.test(segment)) {
        return { kind: "deny", reason: "K-03: only the human-turn hook writes the human-turn file." };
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
        while (i < tokens.length && tokens[i].startsWith("-")) {
            if (tokens[i] === "-C") dir = tokens[i + 1] ?? dir;
            i += GIT_GLOBAL_WITH_VALUE.has(tokens[i]) ? 2 : 1;
        }
        if (tokens[i] === "push") result = decide(result, checkPush(tokens.slice(i + 1), dir, ctx.protectedSet));
    } else if (tokens[0] === "gh" || tokens[0] === "glab") {
        result = decide(result, checkCodeHost(tokens));
    } else if (tokens[0] === "curl" || tokens[0] === "wget") {
        result = decide(result, checkNetwork(tokens, ctx.hosts));
    }
    return result;
}

function checkCommand(command, ctx) {
    // The shell split cuts at "|", so check a hand-written g1 table row on the whole command.
    if (/\|\s*g1\s*\|/.test(command) && /\bapproved\b/.test(command)) {
        return { kind: "deny", reason: "K-03: do not write the g1 line by hand. Run mf.mjs approve after the person answers." };
    }
    let result = segments(command).reduce((acc, segment) => decide(acc, checkSegment(segment, ctx)), { kind: "none" });
    // If "git" and "push" appear but no push was parsed, the spelling is unusual. Ask.
    if (result.kind === "none" && /\bgit\b[\s\S]*\bpush\b/.test(command)) {
        result = { kind: "ask", reason: "G2 (K-05): the command seems to push, but the hook cannot read it." };
    }
    return result;
}

const input = readInput();
if (!input) process.exit(0);

const root = projectRoot(input);
if (!hasProject(root)) process.exit(0);

let result = { kind: "none" };
if (MCP_WRITE_TOOLS.test(input.tool_name ?? "")) {
    result = { kind: "ask", reason: "G2 (K-05): a Mindforge MCP write tool is an external action. Approve this exact content." };
} else if (input.tool_name === "Bash" && typeof input.tool_input?.command === "string") {
    const ctx = { cwd: input.cwd ?? root, protectedSet: protectedBranches(root), hosts: allowedHosts(root) };
    result = checkCommand(input.tool_input.command, ctx);
}

if (result.kind === "deny") {
    process.stderr.write(`G2 gate (${result.reason})\n`);
    process.exit(2);
}
const host = process.argv.includes("--host") ? process.argv[process.argv.indexOf("--host") + 1] : "claude";
if (result.kind === "ask" && host === "claude") {
    process.stdout.write(JSON.stringify({
        hookSpecificOutput: { hookEventName: "PreToolUse", permissionDecision: "ask", permissionDecisionReason: result.reason },
    }));
}
process.exit(0);
