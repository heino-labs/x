#!/usr/bin/env node
// After-edit hook. Use it as a PostToolUse hook on file edit tools (Claude Code).
// It runs the manifest command `on_edit` for each changed file. `{file}` in the command becomes the file path.
// If the command fails, exit 2 gives its output to the agent. With no `on_edit` row, the hook does nothing.

import { spawnSync } from "node:child_process";
import { resolve } from "node:path";
import { manifestCommand, projectRoot, readInput } from "./lib.mjs";

const input = readInput();
const root = projectRoot(input);
const command = input ? manifestCommand(root, "on_edit") : null;
if (!command) process.exit(0);

const quote = (s) => `'${s.replace(/'/g, "'\\''")}'`;
const failures = [];
for (const file of input.tool_input?.file_paths ?? []) {
    const path = resolve(input.cwd ?? root, file);
    const run = spawnSync(command.replaceAll("{file}", quote(path)), { cwd: root, shell: true, encoding: "utf8", timeout: 60_000 });
    if (run.status !== 0) failures.push(`${file}: on_edit exit ${run.status}\n${`${run.stdout}${run.stderr}`.trim().slice(-2000)}`);
}
if (failures.length > 0) {
    process.stderr.write(`${failures.join("\n\n")}\n`);
    process.exit(2);
}
process.exit(0);
