#!/usr/bin/env node
// Git pre-push hook (K-06). It blocks a push to a protected branch: main, master, develop, and each manifest target.
// `git push --no-verify` skips it. The code host protection stays the hard stop.

import { readFileSync } from "node:fs";
import { findRoot, protectedBranches } from "../lib.mjs";

const guarded = protectedBranches(findRoot(process.cwd()) ?? process.cwd());
const denied = readFileSync(0, "utf8").split("\n").filter(Boolean)
    .map((line) => line.split(" ")[2]?.replace(/^refs\/heads\//, ""))
    .filter((branch) => guarded.has(branch));
if (denied.length > 0) {
    process.stderr.write(`Mindforge pre-push (K-06): ${[...new Set(denied)].join(", ")} is a protected branch. Push another branch, and open a merge request.\n`);
    process.exit(1);
}
