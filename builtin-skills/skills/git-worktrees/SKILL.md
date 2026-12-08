---
name: git-worktrees
version: 1.0.0
description: Use when you start feature work that must be isolated from the current checkout, or when the work on a branch is complete and you must merge it, open a pull request, keep it, or discard it. Covers worktree setup, baseline tests, integration options, and safe cleanup.
license: MIT
metadata:
  labels: [common]
---

# Git Worktrees

Do the work in an isolated workspace. At the end, let the user choose how to integrate it.
For branch names, commit messages, and pull request rules, use the `git-workflow` skill.

## Part 1: Set up the workspace

### 1. Check for existing isolation

```bash
GIT_DIR=$(cd "$(git rev-parse --git-dir)" && pwd -P)
GIT_COMMON=$(cd "$(git rev-parse --git-common-dir)" && pwd -P)
git rev-parse --show-superproject-working-tree   # prints a path only in a submodule
```

- If `GIT_DIR` is not equal to `GIT_COMMON` and you are not in a submodule, you are already in a worktree. Go to step 4.
- Otherwise, you are in a normal checkout. If the user did not state a preference, ask: "Do you want an isolated worktree? It protects your current branch."
- If the user says no, work in place. Go to step 4.

### 2. Create the worktree

1. If your tool set has a worktree tool (for example `EnterWorktree`), use it. Go to step 4.
2. Otherwise, select the directory in this sequence:
   1. The directory in the project instructions.
   2. An existing `.worktrees/` directory, then an existing `worktrees/` directory.
   3. A new `.worktrees/` directory.
3. Make sure that git ignores the directory: `git check-ignore -q .worktrees`. If it does not, add it to `.gitignore` and commit.
4. Create the worktree: `git worktree add ".worktrees/<branch>" -b "<branch>"`.
5. If the sandbox blocks the command, tell the user. Work in the current directory.

### 3. Install dependencies

Use the project tool: for example `npm install`, `mvn -q -DskipTests install`, `pip install -r requirements.txt`, `go mod download`.
Use the project `Makefile` targets if they exist.

### 4. Run the baseline tests

Run the project test command.

- If the tests pass, report: "Worktree ready at `<path>`. `<N>` tests pass."
- If the tests fail, report the failures. Ask the user if you must continue or investigate.

## Part 2: Finish the branch

### 1. Verify

Run the full test suite on the branch. If a test fails, report the failures and stop.

### 2. Confirm the base branch

Find the branch that this work started from. If you are not sure, ask: "This branch started from `<branch>`. Is that correct?"

### 3. Give the options

Show exactly these options and wait for the answer:

```text
The implementation is complete. Select an option:
1. Merge into <base> locally.
2. Push and open a pull request.
3. Keep the branch as it is.
```

If HEAD is detached, give only options 2 and 3.
Do not offer to discard the work. Discard only when the user asks for it.

### 4. Do the selected option

**Option 1: merge locally**

1. Go to the main checkout: `cd "$(git -C "$(git rev-parse --git-common-dir)/.." rev-parse --show-toplevel)"`.
2. `git checkout <base>`, `git pull`, `git merge <branch>`.
3. Run the tests on the merged result. If a test fails, stop. Keep the branch and the worktree.
4. Remove the worktree (step 5). Then `git branch -d <branch>`.

**Option 2: pull request**

1. `git push -u origin <branch>`.
2. Open the pull request with the forge CLI (for example `gh pr create`). Use the template of the repository.
3. Give the URL to the user.
4. Keep the worktree. The user can fix review comments there.

**Option 3: keep**

Report: "Branch `<branch>` is kept. Worktree at `<path>`."

**Discard (only on explicit request)**

1. Show what you will delete: the branch, the commits, the worktree.
2. Ask the user to type `discard`. Wait for that exact word.
3. Go to the main checkout. Remove the worktree. Run `git branch -D <branch>`.

### 5. Remove the worktree

- Remove only worktrees under `.worktrees/` or `worktrees/`. A tool or host created the others. Leave them.
- Run `git worktree remove "<path>"`, then `git worktree prune`.
- If git refuses because of changed or untracked files, do not use `--force`. Show `git -C "<path>" status --porcelain -uall`. Ask the user to commit, move, or delete the files.

## Safety rules

- Do not force-push. If a push fails, the remote changed. Investigate.
- Do not merge before you confirm the base branch.
- A test pass earlier in the session is not evidence. Run the tests on the tree that you integrate.
