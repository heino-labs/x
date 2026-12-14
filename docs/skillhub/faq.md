---
pageClass: faq-page
---

# FAQ

Select a question to open the answer.

## Account and sign-in

::: details I am signed in on the website. Why does the CLI say that I am not?
They are separate logins. Run `htplus login --registry https://skillhub.example.com` with your company's address. See [Connect the CLI](./guide/account-access.md#connect-the-cli).
:::

::: details How do I change or reset my password?
To change it, open **Dashboard → Security**. You need your current password.

If you forgot it, select **Forgot password?** on the login page. You receive a 6-digit code by email. If no code arrives, ask an administrator.
:::

::: details I enter the right password, but the login page comes back. What can I do?
Reload the page, and check that cookies are allowed for HT PLUS and that you use the correct address. If it still happens, send an administrator the time and the `requestId` if one is shown.
:::

::: details Why can't I create a team?
Only people with the `SKILL_ADMIN` or `SUPER_ADMIN` role can create one. Ask one of them. See [Create a team](./guide/namespace.md#create-a-team).
:::

## Find and install skills

::: details How do I find the skills of one team?
In **Skill Marketplace**, type `@team` to see all of them, or `@team pdf` to search inside the team. To install one, include the team in the address: `htplus install @team/example-skill`.
:::

::: details Why can't I see a skill that a colleague can see?
It is probably internal to their team. Sign in, and ask the team's Owner or Admin to add you. A private skill is visible only to its owner and to the team's Owner and Admins.
:::

::: details Can I install a skill that has not been reviewed?
No. Only published versions can be installed. The author and the reviewers can see a version earlier, but only to check it.
:::

::: details Is a skill safe if the scan says "No high-risk findings"?
Not necessarily. It only means that no serious problem was found, and there can still be less serious findings. Read the findings, the instructions and the scripts before you use the skill.
:::

::: details The skill is installed. Why doesn't my agent see it?
Check these in order:

1. Run `htplus list`. Is the skill there, and is the folder inside your project?
2. Does the agent in the list match the one you use?
3. Did you open the same project folder in the agent?
4. Start a new session, because most agents load skills only at the start.
:::

::: details How do I install several skills at once?
- If they belong together, install a [suite](./guide/skill-discovery.md#skill-suites): `htplus suite install @team/example-suite`.
- For a team's skills that you want to edit, use [`htplus sync pull`](./guide/cli.md#edit-a-team-s-skills-together).
- For other skills, run `htplus install` once for each.
:::

::: details Do installed skills update automatically?
No. Run `htplus outdated` to see new versions and `htplus upgrade @team/example-skill` to update one.
:::

## Publish skills

::: details What must a skill folder contain?
A `SKILL.md` file at the top level, with at least `name` and `description`. Scripts and reference files are optional. See [Prepare the folder](./guide/skill-publish.md#prepare-the-folder).
:::

::: details How large can a skill be?
By default up to 100 files, 10 MB per file and 100 MB in total. Remove caches and build output first. If you still need more, ask an administrator.
:::

::: details Can a skill have a Vietnamese or Japanese name?
Yes, for the title. Set `metadata.display-name` in `SKILL.md`, or edit **Display name** when you publish. Keep `name` simple, with lowercase letters, numbers and hyphens, because it is part of the address.
:::

::: details Can I put an API key or password in a skill?
No. Everyone who can install the skill would see it. The check before publishing finds many keys, but not all of them.

Write the name of the required setting in `SKILL.md`, such as `YOUR_API_KEY`, and let each user set the value on their own computer. If you have already uploaded a real key, change it immediately.
:::

::: details I uploaded a skill. Why can't others see it?
Uploading is not publishing. Open **Dashboard → My Skills** and check the status. It may be in scanning, waiting for review or rejected. See [Follow the result](./guide/skill-publish.md#follow-the-result).
:::

::: details `htplus publish` returns error 400. What is wrong?
Usually something in the package is not accepted. Check that:

- `SKILL.md` is at the top level of the folder or ZIP;
- `name` and `description` are filled in, and values with a colon are in quotes;
- the version does not exist yet;
- no other published skill in the team has the same name;
- you are a member of the team, and the team name is correct;
- there are no real keys, and no file is too large or of an unsupported type.

Run the command with `--dry-run` to check the package without uploading it.
:::

::: details Publishing fails with "malformed input". What does it mean?
The file names in the ZIP cannot be read. This often happens with ZIP files made by Windows that contain file names with accents or other special characters. Rename the files with plain letters, then use **Choose a folder** on the website or publish the folder with the CLI.
:::

::: details Why is my upload refused because of scanning?
Public and team skills need a security scan, and scanning is switched off at the moment. Do not upload again; ask an administrator.
:::

## Skill suites

::: details How do I start a suite after installing it?
Start a new agent session and ask it to use the suite's **entry skill**. There is no command to run a suite. Installing it only adds the separate skills.
:::

::: details Does the agent read the suite's overview?
No. The overview is for people on the website. If you are the author, write the order of the steps and the rules in the `SKILL.md` of the entry skill.
:::

::: details I saved a suite draft. Why can't I submit it for review?
Open the suite in **Dashboard → My Suites** and look at the publishing checklist.

- **The button is disabled:** complete the description and the overview, choose an entry skill, and fix any skill that is not available.
- **There is no button:** you may be looking at the public page, your account may not have permission, or the version has already been submitted.

A private suite has **Publish** instead, because it needs no review.
:::

## Other questions

::: details The CLI does not know a command from this guide. What can I do?
Your version is probably old. Run `htplus update`, then `htplus help`.

If the CLI knows the command but says that the server does not support it, ask an administrator.
:::

::: details Can I share agent plugins on HT PLUS?
Not at the moment. Only skills and skill suites are supported.
:::

::: details Where can I get help?
Ask your HT PLUS administrator. Include what you did, the full error message and the `requestId`. Never include a password or token.
:::
