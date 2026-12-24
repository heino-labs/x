---
id: SPEC
kind: meta
version: 0.5.2
status: active
load: never-at-runtime
---

# Authoring Standard

How to write and change the harness files. For maintainers. Agents do not load this file.

## 1. Design principles

| # | Principle | Effect on the files |
| --- | --- | --- |
| P1 | One concern, one file | The kernel, a flow, a profile, a source, a lens, or a template. |
| P2 | Small always-loaded set | Only `core/kernel.md` loads in each task. Other files load by step, path, or selection. |
| P3 | Stable IDs | Each rule has an ID. Other files cite the ID, not the text. |
| P4 | Tool neutral core | No file in `core/` names a tool product. Tool details live in `adapters/`. |
| P5 | Project neutral core | No file in `core/` names a stack, a command, or a branch. Project facts live in the manifest. |
| P6 | Defer to project rules | The harness owns the process. The project owns its code rules. A harness rule about code is a `default` (kernel §4). |
| P7 | Ports for outside systems | A task source and a code host are ports. A new system is a new file in `core/sources/` or a new adapter, not a flow change. |
| P8 | Do not teach the model | Write only the order, the checks, the gates, and the company decisions. Remove text that repeats what a model or a tool already does well. |
| P9 | Own words | Write each rule in the words of this harness (§6). |

## 2. File kinds and front matter

Every Markdown file in `core/` and each README starts with this YAML front matter. A skill and an agent use the front matter of their own format.

```yaml
id: FLOW-DEV         # unique, never reused
kind: flow           # kernel | flow | profile | source | lens | lens-router | template | adapter | meta
version: 0.5.0       # semver of this file
status: active       # draft | active | deprecated
load: on-demand      # always | on-demand | never-at-runtime (default on-demand)
```

| Kind | Extra keys |
| --- | --- |
| kernel, lens-router | `prefix` |
| flow | `prefix` (one letter), `role` |
| profile | `flows` |
| lens | `prefix` |
| template | `artifact`, `written_in` |

## 3. Body layout

- Kernel: §1 Principles, §2 Rules, §3 Gates, §4 Precedence, §5 Load, §6 Task files, §7 Start and resume.
- Flow: `core/flows/contract.md`.
- Profile: one table, `Step | Change`. A profile adds or skips steps. It does not change a kernel rule.
- Source: §Task package, §Spec reading, §Findings and reports.
- Lens: the headings Purpose, Situation, Questions, Output. The file lives in `core/lenses/`.
  - Write it for both task sources. Do not name a flow step, a local file, or a rule ID. Each flow says where the answer goes.
  - The `prefix` is one capital letter that no other lens uses.
  - The Questions table has the columns `ID | Question | Look at`.
  - Six questions or fewer, with the IDs `<prefix>1`, `<prefix>2`.
  - Invariants: `I-<prefix><n>: <one sentence>`. A test or a check must be able to fail it.

## 4. Rule IDs

| Prefix | Owner file |
| --- | --- |
| K | `core/kernel.md` |
| C | `core/flows/contract.md` |
| D | `core/flows/dev.md` (step IDs) |
| L | `core/lenses/README.md` |
| X, R, B, M, C, L, A, E, U, S | the lens question IDs in `core/lenses/` (letter and number, without a hyphen) |
| G | the gates `G1` and `G2` |

- A flow prefix and a lens prefix must differ. A flow names its steps with the IDs of its definition, for example `build`. `tools/check.mjs` checks both.
- Number rules in order: `K-01`, `K-02`.
- Do not reuse a removed ID. Mark the row `Deprecated.` and keep it.

## 5. Writing style

Use English. Use the structural rules of ASD-STE100 (Simplified Technical English).

1. Write one idea in each sentence.
2. Keep an instruction at 20 words or fewer. Keep a description at 25 words or fewer.
3. Use the active voice. Use the passive only when the actor is unknown or not important.
4. Use simple tenses: the imperative, the simple present, the simple past, the simple future. Do not use "has done" or "had done".
5. Use the imperative for instructions: "Do", "Do not".
6. Put the condition first: "If X, do Y."
7. Use one word for one meaning. Use the terms of the kernel. Do not use synonyms.
8. Use a verb for an action, not a noun. Write "check the log", not "perform a check of the log".
9. Do not use a two-word verb. Write "remove", not "take off".
10. Do not use an `-ing` form as a verb.
11. Keep noun clusters at three words or fewer.
12. Do not omit the subject, the verb, or the article to make a sentence shorter.
13. Do not use `;`.
14. Do not use words that praise: "robust", "seamless", "powerful". Give the measurement instead.
15. Keep the strength of a claim. Do not change "may fail" into "fails".
16. Write one topic in each paragraph, with six sentences or fewer.
17. Use a list for three or more steps or conditions.
18. Use tables for rules, conditions, and mappings. Use prose only for purpose lines.

## 6. Original text

The harness text must be original. Other projects can give ideas, but not text.

| Rule | Detail |
| --- | --- |
| Write it again | If you take an idea from another project, write it in your own words and in the style of §5. Do not copy its sentences, tables, lists, or examples. |
| No outside names | Do not name another project, its files, or its rule names in a harness file. A citation tag such as `[XYZ file.md]` is not allowed. |
| Allowed names | `adapters/` and `install.md` can name the tools of a project: an agent host, a code host, a CLI (P4). §5 can name ASD-STE100. |
| Check before a release | Compare the harness text with each project that you studied. If they share a sequence of eight words or more, write that text again. Configuration keys and command names are not text. |
| Internal references | Refer only to harness IDs (P3), harness paths, and Mindforge MCP tool names. |

## 7. Change procedure

| Change | Do |
| --- | --- |
| Add a rule | Add a row with the next free ID. |
| Change a rule | Keep the ID. Give the reason in the commit message. |
| Add a flow | Follow `core/flows/contract.md`. Add the role to the install check. |
| Add a profile | Add `core/profiles/<kind>.md`. |
| Add a task source | Add `core/sources/<source>.md`. If it needs config, add an `"if"` step to the adapters. |
| Add a lens | Add the file to `core/lenses/`. Add one row to `core/lenses/README.md` §Router with checkable signals. |
| Add a pack | Follow `packs/README.md`. |
| Add a tool | Follow `adapters/README.md` §Add a tool. |

Before each change is complete, run `node tools/check.mjs` and `node tools/test-hooks.mjs` from `harness/`. Fix each `ERR` and each `FAIL`. Use `--all` to see the STE warnings.

A change to a hook or to `bin/` adds a case to `tools/test-hooks.mjs`: one case that blocks and one that allows.
