#!/usr/bin/env node
// Git pre-push hook (K-06). It blocks a push to a protected branch: main, master, develop, and each target branch of the manifest.
// It works for every tool and for a person. A person can skip it with `git push --no-verify`. The code host protection stays the hard stop.
// Hotfix override (ARCHITECTURE B5): if each new commit has a `Hotfix: <reason>` trailer, the push continues.
// The trailer is the audit record. The code host decides who can push. The G2 hook still stops an agent.

import { execFileSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { findRoot, HOTFIX_REASON, protectedBranches } from "../lib.mjs";

const ZERO = /^0+$/;

/** The new commits of one push, with the Hotfix reason of each, or null. */
function newCommits(localSha, remoteSha) {
    const range = ZERO.test(remoteSha) ? [localSha, "--not", "--remotes"] : [`${remoteSha}..${localSha}`];
    const out = execFileSync("git", ["log", "--format=%h%x09%(trailers:key=Hotfix,valueonly,separator=%x20)", ...range], { encoding: "utf8" });
    return out.split("\n").filter(Boolean).map((l) => l.split("\t")).map(([sha, reason]) => ({ sha, reason: (reason ?? "").trim() }));
}

const root = findRoot(process.cwd()) ?? process.cwd();
const guarded = protectedBranches(root);
const denied = [];
const hotfixes = [];
for (const line of readFileSync(0, "utf8").split("\n").filter(Boolean)) {
    const [, localSha, remoteRef, remoteSha] = line.split(" ");
    const branch = remoteRef?.replace(/^refs\/heads\//, "");
    if (!branch || !guarded.has(branch)) continue;
    const commits = ZERO.test(localSha ?? "0") ? [] : newCommits(localSha, remoteSha ?? "0");
    if (commits.length > 0 && commits.every((c) => HOTFIX_REASON.test(c.reason))) hotfixes.push(...commits.map((c) => `${branch} ${c.sha}: ${c.reason}`));
    else denied.push(branch);
}
if (denied.length > 0) {
    process.stderr.write(`Mindforge pre-push (K-06): ${[...new Set(denied)].join(", ")} is a protected branch. Push the task branch, and open a merge request.\n`);
    process.stderr.write("For an urgent hotfix, a person adds a trailer to each new commit: Hotfix: <reason, 10 characters or more>.\n");
    process.exit(1);
}
for (const h of hotfixes) process.stderr.write(`Mindforge pre-push: hotfix override, ${h}\n`);
