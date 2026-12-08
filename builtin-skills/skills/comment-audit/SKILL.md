---
name: comment-audit
version: 1.0.0
description: Use when you clean up code comments in a diff or in files, or when comments explain workarounds, narrate code, or say "do not remove". Deletes comments that the code can express and marks the code that needs a better shape.
license: MIT
metadata:
  labels: [common]
---

# Comment Audit

A comment that explains surprising code usually shows a design problem.
Delete the comment. Then make the code clear without it.

## Scope

- Use the files or the diff that the user gives.
- Otherwise, use the current diff against the base branch (default `main`), including uncommitted changes.
- Do not change code outside the scope.

## Comments to keep

Keep a comment only if it is one of these:

1. A legal or license header.
2. An explanation of behavior that an external dependency, platform, vendor, or protocol forces, and that we cannot change.
3. A formatter directive, such as `// prettier-ignore`.
4. A documentation comment that defines a public API contract.
5. A link to an issue or a standard that explains a constraint that the code cannot express.

If you are not sure that a comment is in this list, delete it.

## Comments to delete

- Narration: the comment says what the next line does.
- Banners and section dividers.
- Code that is commented out.
- Explanations of a workaround in our own code.
- "TODO" without an issue link.

## Procedure

1. List all comments in the scope.
2. For each comment, decide: keep or delete. Use the lists above.
3. For a comment that says `IMPORTANT`, `do not remove`, or gives a long reason:
   1. Read the code near it.
   2. Trace the symbol or call that it names. Read `git log` and `git blame` for its history.
   3. Keep it only if the claim is true today and it is in the "keep" list.
4. For lint suppressions (`eslint-disable`, `@ts-ignore`, `@SuppressWarnings`, `# noqa`):
   - If the rule only checks style, keep the suppression.
   - If the rule protects correctness or safety, delete the suppression. Mark the code `MUST FIX`.
5. If a deleted comment explained surprising behavior in our code, mark the symbol `MUST FIX`. The fix is a rename, an extraction, a type, or a redesign that makes the behavior clear.
6. Fix simple items directly: delete dead code, remove an unused parameter, use the correct API.
7. If a fix needs a new shape, use the `architect` skill once for all such items.
8. For a constraint comment ("do not change this wording", "talk to X before you change this"), propose the cheapest check that enforces it: a type, a test, or a lint. Ask the user before you add it. If the user does not approve, delete the comment and report the constraint as open.

## Report

- Files changed and the number of deleted comments.
- Kept comments, with the reason from the "keep" list.
- `MUST FIX` items, one line each.
- Fixes made.
- Proposed checks, and the decision of the user for each.
- Open items.
