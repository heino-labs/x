# HT PLUS Engineering Specification Index

This directory is the authoritative body of HT PLUS engineering conventions. It is maintained with the code versions. It does not depend on automatic discovery by engineering Skills.
Applicable AGENTS instructions still take priority. First select the domain, then read the topic that matches the trigger condition. Do not load the whole directory by default.

## Read by Task

| Task | Entry | Conditional addition |
|---|---|---|
| Page, component, state, request | [Frontend](./frontend/index.md) | For a public interface change, add the backend API topic. For motion, read the existing motion body |
| Java, interface, persistence, scanning integration | [Backend](./backend/index.md) | Select topics by transaction, error, log and scanning. For business state, read the formal contract |
| Test, CI, delivery acceptance | [Testing](./testing/index.md) | Behavior acceptance for the affected domains. For cross-domain work, take the union |
| Configuration, image, release, migration | [Deployment](./deployment/index.md) | Operations manual and environment checks. Reading a specification is not deployment authorization |
| CLI | [CLI](./cli/index.md) | Add backend API contract, test and configuration topics by actual impact |
| Requirement, development, PR, closure | [Workflow](./workflow/index.md) | For a large requirement, read OpenSpec. For the closure of an existing task, read the archive |
| Reuse decision or cross-layer analysis | [Thinking guides](./guides/index.md) | Select a guide by the question. Do not replace a contract with a question list |

Implementation and review use the same applicable body. Review can add acceptance material. The existence of a directory, the visibility of a Skill, a hook configuration or a valid link does not mean that the body was read, that the rule was executed or that the behavior was verified. When there is no task, read directly. Do not create a task just to load a specification.

Do reading and continuation per [Bounded context reading](./workflow/context-reading.md). Avoid merging large bodies. After truncation, read the rest.

## Lightweight Usage

| Situation | Usage |
|---|---|
| Text change, specification addition or small fix | Read the related rules. Edit and verify directly. Do not force a task record |
| Multi-step feature | The task record holds the requirement, context, progress and verification. Respect the user's existing choice about task creation |
| Large requirement or architecture change | OpenSpec defines the requirement and design. The workflow organizes execution and continuation |
| Existing authoritative document | Reference the full contract. A key rule can repeat in AGENTS and in a topic. Check consistency when you change it |
| Change worktree | Explicitly reuse general rules and tool configuration from the local template. Task records are managed separately. Tracked specifications follow the branch content |

## Responsibilities of the Five Content Types

| Type | What to write |
|---|---|
| Engineering convention | Scope, responsibility, pattern, reason, exception |
| Interface and behavior contract | Input and output, success and failure, cancel, concurrency, persistence and assertion. For specific product semantics, reference the formal source |
| Quality requirement | Change trigger condition, check, observable result, evidence limit |
| Project experience | Real trigger, root cause, prevention and regression anchor. Keep a one-time process in the task record |
| Thinking guide | Decision questions and rule links. Do not add hidden hard rules |

The five types are review dimensions. They do not require every document to be full. Do not mechanically create five directory sets.
Topics split by independent applicability conditions. A detailed contract has a clear owner. A key rule can repeat in AGENTS and in a topic. Check both when you change it. Conflicting versions must not appear.
A rule needs an applicable scope, exceptions and a source in code, test or design.
The current code is not automatically the correct standard. Mark the target, the known deviation and the verified behavior separately. Do not silently decide a conflict.

## How Specific the Body Should Be

The index selects. A thinking guide can ask questions. An implementation topic must not only say "mind compatibility", "test reasonably" or "reuse existing capability".
For a new or changed rule, review must answer:

- **When to read:** Which change triggers it? Which cases do not apply? For example, a translation text change alone is not a request behavior change.
- **Where to change:** Point to a real class, function, configuration field or test. When a name is only a suggestion, mark it clearly. Do not invent an existing helper.
- **How to do it:** Give a representative example from this project. Add a counter-example when necessary. Do not copy the framework and business rules of a third-party project.
- **How to decide:** State the input and the observable result, for example an error exit code, whether the cache is cleared, whether the database is rolled back. Do not only list test commands.
- **What is not done yet:** Separate the current behavior, the target requirement and the gap. An existing test does not mean it ran this time. Do not write a planned assertion as existing coverage.

A simple naming rule does not need the five-part template. A complex topic does not prove completeness by the number of examples. A new command must state the working directory, dependencies and side effects.
A rule change must check the summary in AGENTS, the owning index and the topic at the same time. A link check only proves that the path is reachable. The content still needs review against its source.

## Relationship to Other Material

- AGENTS keeps key product, architecture, security and high-frequency engineering rules directly. This directory adds scenarios, exceptions, implementation basis and verification methods.
- `docs` keeps architecture, business semantics and operations manuals. OpenSpec keeps formal requirements, design, behavior changes and acceptance.
- POM, `package.json`, schema, source, tests and scripts provide the current facts. Specifications link to them. Do not maintain a duplicate version list.
- The workflow execution Skill only organizes start, reading, check and closure. It does not hold a second set of project conventions.
- When you learn something, first decide if it is stable and reusable. If it needs to be captured, update the owning topic and its checks. Do not require a new document for each task.

## Versions and the Local Template

Only `.htplus/spec/` is in Git. Tasks, journal, runtime state, personal configuration and execution tools stay local.
A public specification must not depend on a private absolute path or uncommitted body. A new checkout can read this directory without installing extra workflow tooling.
The local template is a tool for explicit reuse and distribution. It must not silently overwrite tracked specifications on the current branch or sync the tasks of another worktree.
When a local sync or publish script exists, first check its actual scope, source differences and backup. Do not bypass AGENTS change approval through a sync.
Handle archive and cleanup per [Task records](./workflow/task-archive.md). Do not force creation when there is no record.
