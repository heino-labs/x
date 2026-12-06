# Development and Delivery Flow

## Lightweight Use Layers

| Situation | How to use |
|---|---|
| Copy text, small fix, or spec supplement | Read the related rules, edit and verify directly. Do not force a task. |
| Multi-step feature | Use a task record to store requirements, context, progress and verification. Respect the user's existing choice not to create a task. |
| Large requirement or architecture adjustment | [OpenSpec](./openspec.md) defines the formal requirement design. Trellis organizes execution and continuation. |
| Existing authoritative document | Cite the detailed contract. Key rules may repeat in AGENTS. On change, check that the entry and the body agree. |
| Switching worktree | Explicitly sync reusable rules and tool configuration from the local template. Tasks are managed separately. Tracked specs follow the branch content. Compare template updates and apply them explicitly. |

## The Agent Prepares the Entry

For a new task, a new session, or a missing entry, the Agent checks the installed local sync entry. When necessary, it runs the safe default sync. It does not ask the user to trigger it manually. When no local tool exists, read the project entry and applicable bodies directly. Use optional integrations per the public setup already in the current branch. Report manual customization conflicts and missing dependencies clearly. Do not silently overwrite. Do not auto-install dependencies. Do not treat `--update-spec` or template publishing as start-up preparation. After file preparation, still read the actual spec bodies.

## Implementation and Handoff

Select domains and topics from [the master index](../index.md). Engineering Skills do not trigger automatically.
When the requirement analysis has material ambiguity, the Agent proactively uses the installed `grill-with-docs` per [the requirement clarification flow](./grill-with-docs.md). The user does not need to name it or run a command. Clear small fixes skip the interview.
Before implementation, state the behavior gap, affected files, sources and verification method. Implementation and checking use the same set of bodies. Checking adds [the testing entry](../testing/index.md).
With a task, reuse the existing context list. Without a task, pass paths and scope directly. Do not create a task just for this.
A file that exists, a visible Skill or a hook configuration does not mean it was actually read.

When an OpenSpec change exists, use its native apply, verify and archive as the main flow. Read engineering bodies per [OpenSpec integration steps](./openspec.md). Trellis cites its requirements and formal tasks. Do not plan again. The main session executes by default. Use sub-agents by explicit choice.
OpenSpec verify stays a report-style check. Return fixes to apply. Do not directly apply the full check flow that allows self-fix.

## Development Environment

Commands follow [the Makefile](../../../Makefile) and [the development manual](../../../docs/dev-workflow.md). Check versions in the POM/package.json.
Before start or stop, confirm the service and data. Reset, push, PR and release are not ordinary checks. Hot reload does not replace verification.
For parallel environments, see [the manual](../../../docs/13-parallel-workflow.md). Do not operate other instances by default.

## Checks and PR

Use the testing entry to separate fast feedback from the delivery gate. For API changes, check consumers and generated types. For operational changes, check Smoke. For documentation, check references.
Before commit, inspect the diff, generated files and sensitive information. Do not commit, push, create a PR or deploy automatically.
Use `<type>(<scope>): <description>` for titles and commits. type is feat/fix/docs/test/refactor/chore. scope is the affected domain.
One commit for one logical change. The PR explains the problem, the changed behavior, necessary implementation details, verification and compatibility impact. Refer to [the contribution guide](../../../CONTRIBUTING.md) and [the PR template](../../../.github/pull_request_template.md).
A review gives applicable specs and source evidence. Do not replace rules with personal preference.

## Wrap-up

Distinguish passed, failed, not run and environment-blocked. Write reusable lessons into the owning topic. An ordinary fix does not force a new rule.
For an existing task or worktree cleanup, read [archive](./task-archive.md). Do not create a task for archiving when no record exists.
