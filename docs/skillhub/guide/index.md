# User Guide

HT PLUS is the company's shared library of skills for AI agents such as Claude Code and Codex. A skill is a folder of instructions, with optional scripts and reference files, that teaches an agent how to do a task. You find a skill on HT PLUS, install it on your computer, and then ask your agent to use it.

If this is your first time, follow the [Quick start](../quickstart.md) and come back here for details.

## Choose a guide

| I want to | Read |
| --- | --- |
| Sign in, connect the CLI, create a token, change my password | [Accounts and tokens](./account-access.md) |
| Find a skill, install it, update it, use a suite | [Find and use skills](./skill-discovery.md) |
| Share my own skill or suite with others | [Publish skills](./skill-publish.md) |
| Add team members, review submissions | [Manage teams and reviews](./namespace.md) |
| Look up a command or an option | [CLI reference](./cli.md) |

If something does not work, check the troubleshooting section at the end of each guide, then the [FAQ](../faq.md).

## Words used in this guide

| Word | Meaning |
| --- | --- |
| Registry | The HT PLUS website and the skills stored on it |
| Skill | One package with a `SKILL.md` file |
| Skill suite | A fixed set of skill versions that are installed together |
| Namespace | The space that a skill belongs to, usually a team. `@global` is the company-wide space |
| Coordinate | The full address of a skill: `@namespace/skill-name`, such as `@team/example-skill` |
| Agent | The AI tool that uses the skill, such as Claude Code, Codex or Cursor |
| CLI | The `htplus` command that you run in a terminal |

## Where things are on the website

The top menu has **Home**, **Publish**, **Skill Marketplace**, **Open-source Skills**, **Skill Suites** and **Dashboard**. **Publish** and **Dashboard** require you to sign in.

The **Dashboard** has a side menu for your own work:

| Menu item | What it is for |
| --- | --- |
| Profile, Security, Notifications | Your name, password and notification settings |
| My Skills, My Suites | Everything you have published or uploaded |
| Publish | Upload a skill |
| Namespaces | Your teams |
| My Stars, Subscriptions | Skills you saved or follow |
| API Tokens | Keys for scripts and the CLI |
| Review Progress | The status of what you submitted for review |

::: tip
The examples use `https://skillhub.example.com`, `@team/example-skill` and `sk_xxx`. Replace them with your company's HT PLUS address, a real skill and your own token.
:::
