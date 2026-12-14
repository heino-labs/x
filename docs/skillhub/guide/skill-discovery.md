# Find and Use Skills

This guide follows the steps from finding a skill to keeping it up to date.

![Find, check, install, use and update a skill](/diagrams/skill-use-flow.svg)

## Find a skill

Open **Skill Marketplace** and type a short keyword, such as `pdf` or `code review`. Short keywords work better than full sentences; only the first 50 characters are used.

You can narrow the results:

| To | Do this |
| --- | --- |
| Search inside one team | Type `@team pdf` |
| See everything a team has published | Type `@team` |
| Show one category | Select a label. Only one label can be active at a time |
| Choose where skills come from | Use **Source**: **Platform** for skills published here, **GitHub synced** for imported open-source skills, or **All sources** |
| Show only skills you starred | Select **Saved**. You need to sign in |
| Change the order | Use **Sort**: **Relevance**, **Downloads** or **Newest** |

The page address includes your search, so you can copy it and send it to a colleague.

### Which skills you can see

| Visibility | Who can see it |
| --- | --- |
| Public | Everyone who can open HT PLUS, even without signing in |
| Namespace Only | Members of the team. In `@global`, everyone who is signed in |
| Private | The owner, and the team's Owner and Admins. It does not appear in search |

## Check a skill before you install it

Select a card to open its page.

| Tab | What to check |
| --- | --- |
| **Overview** | What the skill does, its inputs, outputs and limits |
| **Skill instructions** | The exact `SKILL.md` text your agent will follow |
| **Files** | All files in the package, including scripts |
| **Versions** | Earlier versions and their release notes. You can open an old version or compare two versions |

Skills can contain scripts that your agent may run, so read them before installing. A high rating, many downloads or a clean security scan does not prove that a skill is right for your task.

Also check whether the skill needs extra tools, accounts or keys. HT PLUS does not install or provide these.

## Install a skill

First [install the CLI and sign in](./account-access.md#connect-the-cli). Public skills can be installed without signing in.

### Copy the command from the website

1. On the skill page, find the **Install** box.
2. Choose your **Agent**.
3. Choose **Install for**: **This project** or **All projects**. The box shows the folder that will be used.
4. Copy the command.
5. Open a terminal **in your project folder**, paste the command and run it.

You can also select **Install for Agent** to copy a ready-made message. Paste it into your agent and let it do the installation.

### Type the command yourself

```bash
htplus search pdf
htplus install @team/example-skill --scope project --agent claude-code
```

- `--scope project` installs for the current project only. `--scope user` installs for all your projects.
- `--agent` is the tool you use, such as `claude-code`, `codex` or `cursor`. Repeat it to install for several. See [all agents](./cli.md#agents-and-folders).
- `--version 1.0.0` installs an exact version. Without it you get the latest published version.
- A name without a team, such as `pdf-parser`, means `@global/pdf-parser`.

**Download** on the skill page only saves a ZIP file. It does not put the skill in your agent's folder, so later updates do not work either. Use the install command instead.

## Use the skill

1. Check that the skill is there:

   ```bash
   htplus list
   ```

2. Open the same project in your agent and start a new session, so that it loads the new skill.
3. Set up any tools or keys that the skill's instructions ask for.
4. Ask for the task and name the skill, for example: *"Use the example-skill skill to summarize this document."*

## Update a skill

Installed skills do not change by themselves when a new version is published. Check and update them when you want:

```bash
htplus outdated                                # Which skills have a newer version?
htplus upgrade @team/example-skill --check     # Show what would change
htplus upgrade @team/example-skill             # Update
```

You must name each skill to update; there is no "update all" command. If you edited the installed files, the upgrade stops to protect your changes. Back them up, then add `--force` to replace them.

## Remove a skill

```bash
htplus remove @team/example-skill                     # From this computer
htplus remove @team/example-skill --agent codex       # From one agent only
```

Include the team in the name. Without it, the command removes skills with that name from every team. The skill stays on HT PLUS, and you can install it again.

## Skill suites

A suite is a set of skills that work together, each fixed to an exact version. One of them is the **entry skill**: the one to start with.

### Install a suite

1. Open **Skill Suites** and select a suite.
2. Read the **Workflow**, **Instructions** and **Members** tabs to see what is included and in which order it is used.
3. If the page says **Degraded**, one of its skills cannot be installed at the moment, so the suite cannot be installed either.
4. Copy the install command and run it in your project folder:

   ```bash
   htplus suite install @team/example-suite --scope project --agent claude-code
   ```

5. Start a new agent session and ask it to use the **entry skill**, for example: *"Use intake to start this suite for the following task."*

Each skill in the suite is installed as a separate skill, so you can also use one on its own. There is no command to "run" a suite.

`htplus search` finds skills only. To find suites, use the website. A skill's page also shows the suites that include it.

### Check, update or remove a suite

```bash
htplus suite check @team/example-suite              # Is it complete and up to date?
htplus suite upgrade @team/example-suite --check    # Show what would change
htplus suite upgrade @team/example-suite            # Update all its skills
htplus suite remove @team/example-suite             # Remove it
```

`check` reports each skill as `ok`, `modified` (you changed it) or `missing`.

Update suite skills with `suite upgrade`, not one at a time. `suite remove` keeps skills that you edited, that you also installed directly, or that another suite uses. It lists them as preserved; this is not an error.

## Open-source skills from GitHub

**Open-source Skills** shows skills imported from public GitHub repositories and published on HT PLUS after review. Each skill page shows its repository, commit and license. Check the license before using a skill in company work.

You can install one skill as usual, or all available skills of a repository:

1. Select **By repository** and open the repository.
2. Under **Install repository skills**, check which skills are included.
3. Copy the command and run it in your project folder:

   ```bash
   htplus repository install 123456 --scope project --agent claude-code
   ```

Later, run `htplus repository check 123456` to look for updates and `htplus repository upgrade 123456` to install them.

## Stars, ratings and notifications

Sign in to use these on a skill page:

| Action | What it does |
| --- | --- |
| **Star** | Saves the skill in **Dashboard → My Stars** |
| **Subscribe** | Notifies you when a new version is published or a version is withdrawn |
| Rate | Gives 1 to 5 stars. Rate again to change your score; a score cannot be deleted |
| **Write a review** | Adds a comment of up to 2,000 characters. You can edit or delete the text later; your score stays |
| **Report Skill** | Tells administrators about a harmful, misleading or copied skill. Give a clear reason |

Starring does not install a skill and does not subscribe you to it.

### Notifications

The bell at the top of the page shows new events, such as a published skill, a review result or a new version of a skill you follow. Select **View all notifications** to see the full list. The list refreshes about every 10 seconds.

Reading a notification does not complete the task. For example, you still have to open a review request and decide.

To choose what you receive, open **Dashboard → Notifications**. If your administrator has enabled email, you can also verify your email address there and choose **Immediate**, **Digest** or **Off** for each category.

Notifications are deleted automatically after a time (by default 30 days if read, 90 days if unread), so do not use them as a record.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| No results | Clear the label, team and **Saved** filters, choose **All sources**, and try a shorter keyword |
| A colleague can see a skill but you cannot | Sign in and ask to be added to the team. A private skill is not visible to ordinary members |
| A skill that was just uploaded is missing | It may still be in scanning or review. Its owner can check **My Skills** |
| The skill page opens but it cannot be downloaded | The version may be withdrawn, archived or not yet published. Choose another version |
| The agent does not find the skill | Run `htplus list` and compare the folder with your agent. Check that you ran the command in the project folder, then start a new session |
| "Directory already exists" | Another skill is in that folder. Check where it came from with `htplus list`, then remove it or install elsewhere |
| An upgrade stops because of local changes | Back up your changes, then run it again with `--force` |
| A suite is **Degraded** | One of its skills was withdrawn or is not visible to you. Contact the suite's owner |
