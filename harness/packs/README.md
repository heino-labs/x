---
id: PACKS
kind: meta
version: 0.1.0
status: active
load: never-at-runtime
---

# Packs

A pack is a shared set of rules and skills. The company owns it. A project selects it in `packs` of the manifest.
Write a pack only when a real project needs it. Put a skill in `core` only if every project uses it.
A new project gets `core`. `--packs A,B` replaces the list in the manifest. `--packs none` removes all packs.

## Kinds

| Kind | Name | Content |
| --- | --- | --- |
| Stack | `lang-<stack>`, for example `lang-php-laravel` | Code rules and skills for one stack |
| Role | `role-<role>`, for example `role-test` | Techniques and templates for one role |
| Project kind | `outsource` | Skills for maintenance, migration, and new projects |

## Layout

```text
packs/<name>/
├── pack.json            name, version, core range, owner
├── rules/<id>.md        one topic for each file
└── skills/<name>/SKILL.md
```

`pack.json`:

```json
{ "name": "lang-php-laravel", "version": "0.1.0", "core": ">=0.14.0 <1.0.0", "owner": "<team or person>" }
```

## Rule file

No pack has rules yet. The install checks only that each rule has an `id` that no other selected pack uses. No step loads a pack rule yet, so `scope`, `stages`, and `kind` have no effect.

```markdown
---
id: PHP-ERR-01
scope: ["app/**/*.php"]
stages: [plan, build]
kind: default
version: 0.1.0
---

# <one topic>

<rules, one idea in each sentence>
```

| Key | Meaning |
| --- | --- |
| `id` | Unique across the selected packs. The install stops on a duplicate. |
| `scope` | The paths where the rule applies, as globs. |
| `stages` | The flow steps that load the rule. |
| `kind` | `default`: a project rule can replace it. `fixed`: no project can replace it. |
| `version` | The semver of the file. |

## Skills

Skills use the open `SKILL.md` format. Claude Code, Codex, and Copilot read it.
The install copies the whole skill folder (with `references/`) into the skill folder of each tool. It records each copy in `.mindforge/generated.json`.
If a pack is no longer selected, the next upgrade removes its skills. If the project has a skill with the same name, the project skill is used and the pack skill is not.
The install stops before any change if a pack does not exist. It also stops if `core` in `pack.json` excludes the harness version, or if two rules have one `id`.
Budget: a description of 40 words or fewer (it loads in every session), and a `SKILL.md` of 300 words or fewer. Put detail in `references/`. `tools/check.mjs --all` warns.

## Precedence

For code, a project rule wins over a pack rule. A pack rule wins over a harness default. See `core/kernel.md` §4.
