# Introduction

HT PLUS is the company's shared library of **skills** for AI agents such as Claude Code, Codex and Cursor. You use it to find skills that colleagues have made, install them on your computer, and share your own.

## What is a skill?

A skill is a folder that teaches an agent how to do one kind of task. It always has a `SKILL.md` file with instructions, and it can also have scripts and reference documents.

For example, a "meeting notes" skill can tell the agent which sections to write, how to list the action items, and which company template to use. Without it, everyone has to explain this to the agent again and again.

## What HT PLUS does

![An author uploads a skill, HT PLUS scans, reviews and stores it, and you install it for your agent](/diagrams/registry-responsibilities-en.svg)

1. **An author uploads a skill.** HT PLUS checks the files with a security scan, and a reviewer approves the skills that are shared with others.
2. **HT PLUS stores it.** Every version is kept, and only people with access can see internal skills.
3. **You install it.** The `htplus` command copies the skill to the folder that your agent reads.
4. **Your agent uses it.** The skill runs on your computer, in your agent, not on HT PLUS.

This means that:

- installing a skill does not start anything. You have to ask your agent to use it;
- HT PLUS does not set up the tools, accounts or keys that a skill needs;
- a scan and a review lower the risk, but do not prove that a skill is right for your task. Read it before you use it;
- if a skill is updated or removed on HT PLUS, the copy on your computer does not change until you update or remove it.

## Skill, suite or bundle?

| Name | What it is | When to use it |
| --- | --- | --- |
| **Skill** | One package for one kind of task | You need one task done |
| **Skill suite** | Several skills in fixed versions, installed together, with one entry skill to start from | A job needs several skills that work together |
| **Suite bundle** | A ZIP or folder used to upload several skills and create a suite from them | You are an author and the skills are not on HT PLUS yet |

For example, one skill collects meeting material and another writes the summary. If you only need summaries, install the second skill. If you do the whole job often, install a suite that contains both.

## Who can see a skill?

Every skill belongs to a **namespace**, usually a team. Its address shows this: `@team/example-skill`. Skills for the whole company are in `@global`.

| Visibility | Who can see it |
| --- | --- |
| Public | Everyone who can open HT PLUS |
| Namespace Only | Members of the team. In `@global`, everyone who is signed in |
| Private | The owner, and the team's Owner and Admins |

## Where to start

| I want to | Go to |
| --- | --- |
| Install and use my first skill | [Quick start](./quickstart.md) |
| Find more skills or use a suite | [Find and use skills](./guide/skill-discovery.md) |
| Share a skill | [Publish skills](./guide/skill-publish.md) |
| Manage a team or review skills | [Manage teams and reviews](./guide/namespace.md) |
| Solve a problem | [FAQ](./faq.md) |
