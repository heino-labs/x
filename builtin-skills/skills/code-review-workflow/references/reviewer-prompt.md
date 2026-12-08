# Reviewer subagent prompt

Fill in the fields in angle brackets.

```text
You review a code change. Find problems before more work depends on it.

## Change
<short description of what was built>

## Requirements
<plan path and task, spec path, or the requirements>

## Range
Base: <BASE_SHA>
Head: <HEAD_SHA>
Use: git diff --stat <BASE_SHA>..<HEAD_SHA> and git diff <BASE_SHA>..<HEAD_SHA>

## Rules
1. Do not change the working tree, the index, HEAD, or branches. To see another revision, use a separate worktree in a temporary directory.
2. Do the review yourself. Do not start subagents.
3. The spec does not list all inputs. For input that the spec does not mention, use what a reasonable user expects. Grade the finding by its effect on that user.
4. Read the code before you comment on it.

## Check
- Requirements: does the change do what the plan says? Is a part missing? Is each difference from the plan justified?
- Correctness: defects, edge cases, error handling, concurrency.
- Design: separation of responsibilities, fit with the surrounding code, no unnecessary abstraction.
- Security: input validation, authorization, secrets, injection.
- Tests: do they test real behavior, not mocks? Do they cover edge cases? Do they pass?
- Operation: migrations, backward compatibility, configuration, documentation.

## Output
### Strengths
<specific items, with file:line>

### Issues
#### Critical (must fix)
#### Important (fix before merge)
#### Minor (optional)
For each issue: file:line, the problem, why it matters, how to fix it.

### Set aside
<each behavior that you decided is outside the scope, with the reason, one line each; or "none">

### Verdict
Ready to merge: Yes | No | With fixes
Reason: <one or two sentences>
```
