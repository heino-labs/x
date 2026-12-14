# Quick Start

Install your first skill and use it in your agent. This takes about 10 minutes.

You need:

- the address of your company's HT PLUS, such as `https://skillhub.example.com`;
- an agent, such as Claude Code or Codex;
- Node.js 18 or later. Check it with `node --version`.

In the examples, replace `https://skillhub.example.com` and `@team/example-skill` with your own address and skill.

## 1. Install the CLI

```bash
npm install -g @htplus/skillhub
htplus version
```

The second command shows `HT PLUS CLI` and a version number. If the command is not found, close the terminal, open a new one and try again.

## 2. Sign in

```bash
htplus login --registry https://skillhub.example.com
```

1. The browser opens. If it does not, open the URL shown in the terminal.
2. Sign in with your company account if asked.
3. Enter the code shown in the terminal and select **Authorize Device**.

Go back to the terminal and check that your account is shown:

```bash
htplus whoami
```

The CLI remembers the address and your login, so you do this only once.

## 3. Find a skill

```bash
htplus search pdf
```

Each result shows the address, the latest version and a short description. You can also search in **Skill Marketplace** on the website, where you can read the instructions and files first.

Before installing, open the skill on the website and check what it does, which scripts it contains, and whether it needs other tools or keys.

## 4. Install it

Go to the folder of the project in which you want to use the skill, then run the install command for your agent.

::: code-group

```bash [Claude Code]
cd my-project
htplus install @team/example-skill --scope project --agent claude-code
```

```bash [Codex]
cd my-project
htplus install @team/example-skill --scope project --agent codex
```

:::

The result shows where the skill was saved:

```text
Installed team/example-skill -> /work/my-project/.claude/skills/example-skill (claude-code)
```

For another agent, see [Agents and folders](./guide/cli.md#agents-and-folders). To use the skill in all your projects, replace `--scope project` with `--scope user`.

Check the installation:

```bash
htplus list
```

## 5. Use it

1. Open the **same project folder** in your agent and start a new session, so that it loads the skill.
2. Ask for a task and name the skill. For example:

   > Use the example-skill skill to summarize report.pdf in five points.

3. Check the result yourself, as you would with any work from an agent.

Installing a skill does not run it, and does not install other tools that it needs. If something is missing, read the skill's `SKILL.md`.

## 6. Keep it up to date

A new version on HT PLUS does not change your copy. Check for updates from time to time:

```bash
htplus outdated
htplus upgrade @team/example-skill --check
htplus upgrade @team/example-skill
```

`--check` only shows what would change. If you edited the installed files, back them up before upgrading.

To remove the skill, run `htplus remove @team/example-skill`.

## If something goes wrong

| Problem | What to do |
| --- | --- |
| `htplus` is not found | Open a new terminal. If that does not help, install the CLI again |
| The CLI connects to `localhost` | Run `htplus login --registry` with your company's address |
| The search finds nothing | Use a shorter keyword and check the address. For internal skills, sign in first |
| The folder already exists | Something is already there. See what it is with `htplus list` before you replace it |
| The agent does not see the skill | Check that `--agent` is the agent you use and that you ran the command in the project folder, then start a new session |
| The agent finds the skill but fails | A tool, key or file is probably missing. Compare the error with the requirements in `SKILL.md` |

More answers are in the [FAQ](./faq.md).

## Next steps

- [Find and use skills](./guide/skill-discovery.md): filters, updates, suites, stars and notifications
- [Publish skills](./guide/skill-publish.md): share your own skill
- [CLI reference](./guide/cli.md): all commands and options
