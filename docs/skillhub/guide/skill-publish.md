# Publish Skills

Publishing has four stages: prepare the folder, upload it, wait for the scan and review, then check the result. **Uploading a skill does not publish it immediately.**

![Upload, scan, review, published. A rejected skill is fixed and submitted again](/diagrams/skill-publish-flow.svg)

This is the path of a **Public** or **Namespace Only** skill. A **Private** skill is not reviewed: you confirm its publication yourself.

## Before you start

- You need an account and must be a member of the team (namespace) that will hold the skill. See **Dashboard → Namespaces**. If you have no team, ask a team Owner or Admin to add you.
- Test the skill in your own agent first. HT PLUS checks the files, not whether the skill does its job well.

## Prepare the folder

```text
my-skill/
├── SKILL.md       # Required: the instructions
├── scripts/       # Optional: scripts the instructions use
└── references/    # Optional: documents the instructions use
```

`SKILL.md` starts with a block of settings between `---` lines, followed by the instructions for the agent:

```markdown
---
name: my-skill
description: Summarizes a short text as numbered steps. Use it when the user asks for a step-by-step summary.
version: 1.0.0
metadata:
  display-name: Step Summary
  short-description: Turns a short text into numbered steps.
---

# Instructions

1. Read the text that the user provides.
2. Write the main points as numbered steps, in the original order.
3. Do not add information that is not in the text.
```

| Field | Required | Notes |
| --- | --- | --- |
| `name` | Yes | Becomes part of the address: `@team/my-skill`. Use lowercase letters, numbers and hyphens, and keep it the same in every version. A different name creates a different skill |
| `description` | Yes | Say what the skill does **and when to use it**. Agents use this to decide whether to load the skill |
| `version` | No | Such as `1.0.0`. Without it, HT PLUS creates one from the date and time |
| `metadata.display-name` | No | The title on the website, up to 200 characters |
| `metadata.short-description` | No | The summary on the card, up to 200 characters |
| `metadata.overview` | No | The text on the skill page, in Markdown, up to 20,000 characters |

If a value contains a colon, put it in quotes; otherwise the file cannot be read.

Before uploading, check that:

- there are no passwords, tokens or keys in any file. Use placeholders such as `YOUR_API_KEY`;
- every file mentioned in `SKILL.md` is inside the folder;
- caches, build output and unrelated files are removed;
- required tools, accounts and keys are described in the instructions.

By default a skill can have up to 100 files, 10 MB per file and 100 MB in total. Text, code, image, PDF and Office files are accepted; other file types may be refused.

## Choose who can see it

| Visibility | Who can see and install it | What happens after upload |
| --- | --- | --- |
| **Public** | Everyone who can open HT PLUS | Security scan, then review |
| **Namespace Only** | Members of the team | Security scan, then review |
| **Private** | You, and the team's Owner and Admins | Security scan if enabled; then you confirm publication |

For a skill used inside one team, choose **Namespace Only**. In the `@global` namespace this option is called **Logged-in Users Only**, because everyone who signs in can see it.

## Publish on the website

1. Open **Publish**.
2. Drop a ZIP file, select one, or select **Choose a folder**. `SKILL.md` must be at the top level of the ZIP, not inside another folder.
3. Check the package name and version that the page reads from the file.
4. Choose the **Namespace** and the **Visibility**.
5. Check the **Display name**, **Short description** and **Detailed overview**. They are filled in from the package, and you can edit them here. The description and the overview must not be empty. Your edits change the website only, not the files in the package.
6. Optionally add an avatar and **Release notes** that say what changed.
7. Select **Next: confirm**, check everything once more and select **Confirm Publish**.

If the page warns about a possible password or key, select **Go back and fix** and remove it. Continue only if you are sure that the warning is wrong.

## Publish with the CLI

Check the folder first, then upload it:

```bash
htplus publish ./my-skill --namespace team --visibility namespace-only --dry-run
htplus publish ./my-skill --namespace team --visibility namespace-only --changelog "First version"
```

`--dry-run` only checks the package and uploads nothing. The CLI default is `public`, so always set `--visibility` for an internal skill.

## Follow the result

Open **Dashboard → My Skills**. For details of the review, including the reviewer's comment, open **Review Progress**.

| Status | What it means | What you do |
| --- | --- | --- |
| **Scanning** | The security scan is running | Wait. Do not upload it again |
| **Scan Failed** | The scan could not finish. It does not mean that the skill is dangerous | Try again later, or ask an administrator |
| **Uploaded** | Saved but not published | Open the version and select **Confirm Publish** for a private skill, or **Submit for Review** |
| **Pending Review** | Waiting for a reviewer | Wait, or contact the team's Owner or Admin |
| **Rejected** | A reviewer did not approve it | Read the comment, fix the skill and use **Edit and resubmit** in Review Progress |
| **Published** | People with access can install it | Install it once yourself to check |
| **Yanked** | This version was withdrawn | Publish a new version |

You also receive a notification when the review is decided. If your team has given you [automatic approval](./namespace.md#automatic-approval), a safe **Namespace Only** skill is published without waiting for a reviewer.

To cancel while it is waiting, use **Withdraw from Review**. You can correct it and submit again.

If the upload times out, look in **My Skills** before trying again, because it may have arrived.

## Publish a new version

1. Change the files and raise `version`, for example from `1.0.0` to `1.1.0`. A published version cannot be overwritten.
2. Open **My Skills**, select **Update** on the skill and upload the new package. With the CLI, run the same `publish` command again.
3. Write release notes, so that others can decide whether to upgrade.
4. Wait for the scan and review, as for the first version.

Until the new version is approved, everyone keeps seeing and installing the old one. After approval, people who installed the skill must run `htplus upgrade` themselves.

If you upload another version while one is still waiting for review, the waiting one is withdrawn.

## Manage a published skill

In **My Skills**, open **More actions** on the skill:

| Action | What it does |
| --- | --- |
| Visibility | Changes who can see the skill. Giving access to more people needs a review; limiting access takes effect immediately |
| Compare versions | Shows the differences between two published versions |
| **Promote to Global** | Asks to share the skill with the whole company in `@global`. A platform reviewer decides |
| **Archive** | Hides the skill and stops downloads. You can **Restore** it later |
| **Delete permanently** | Deletes all versions and files. It cannot be undone, and is possible only when the skill is archived or was never published |

If a published version has a serious problem, ask a platform administrator (`SKILL_ADMIN` or `SUPER_ADMIN`) to withdraw ("yank") it, or archive the skill until it is fixed. A yanked version cannot be published again, so release a fixed version. To go back to an older version, open it under **Versions** and select **Re-release**. This creates a new version with the old content, which is scanned and reviewed again.

None of these actions removes copies that people have already installed.

## Add an avatar

On the publish or update page, choose a PNG or JPEG image of up to 2 MB, crop it to a square and upload it. Without one, the first letter of the skill's name is shown.

To change only the avatar, open **My Skills → Update**, leave the package empty and select **Save avatar**. No new version is created. The old avatar stays visible until the new one is approved. If it is rejected, the update page shows the reason.

## Publish a suite

A suite groups published skills so that people can install them together. A suite can hold up to 100 skills.

1. Open **Skill Suites** and select **Create suite**.
2. Choose the namespace, and enter the slug, name, version and visibility.
3. Write the description and the overview. Explain the purpose, the preparation needed, the order of the skills, and the inputs and outputs.
4. Under **Select skills**, choose a search scope, search, and **Add** each skill with its exact version. Only published versions whose visibility suits the suite are listed.
5. Put the skills in the order in which they are used, and select **Set as entry skill** on the one to start with.
6. Select **Save draft**. You can leave and continue later from **My Suites**.
7. Select **Submit for review**. A private suite has **Publish** instead and needs no review.

The suite keeps these exact versions. When a member skill gets a new version, create a new suite version to include it.

### Import a suite from local files

If the skills are not on HT PLUS yet, upload them together as a bundle. Put `SUITE.yaml` at the top level, next to the skill folders:

```text
my-bundle/
├── SUITE.yaml
└── skills/
    └── intake/
        └── SKILL.md
```

```yaml
apiVersion: skillhub.iflytek.com/v1alpha1
kind: SkillSuiteBundle
metadata:
  namespace: team
  slug: example-suite
spec:
  mode: CREATE
  version: 1.0.0
  displayName: Example suite
  summary: Check the data and write a summary
  overview: The entry skill checks the data using the shared dictionary.
  visibility: NAMESPACE_ONLY
  entry: "@team/intake"
  members:
    - skill: "@team/intake"
      package:
        path: skills/intake
        visibility: NAMESPACE_ONLY
    - skill: "@team/shared-dictionary"
      reference:
        version: 2.3.1
```

- `package` is a skill inside the bundle. `reference` is a version already published on HT PLUS.
- To update an existing suite, use `mode: UPDATE`, add `baseVersion` and list **all** skills, not only the changed ones. A skill that you leave out is removed from the suite.

Then:

1. Select **Create suite**, or **Create new version** on an existing suite, and choose **Import locally**.
2. Upload the ZIP or the folder.
3. Check the preview of added, changed and removed skills, and accept any warnings.
4. Select **Confirm and start publishing**. If you cannot confirm, this function may be off; ask an administrator.
5. Follow it in **My Suites → Publishing tasks**. Each new skill goes through its own scan and review.
6. When the status is **Draft generated**, select **Open draft** and submit the suite for review.

| Status | What you do |
| --- | --- |
| **Processing**, **Waiting for members** | Wait for the skills to be scanned and reviewed |
| **Members incomplete** | Open the task, fix the marked skill and select **Continue** |
| **Setup changed** | Something changed after the preview. Upload and confirm again |
| **Draft generated** | Open the draft and submit it |
| **Stopped** | No suite is created. Skills already uploaded stay in My Skills |

## Link a skill to a compliance standard

This is optional. If a skill relates to a security or compliance standard, add this to the settings block in `SKILL.md`:

```yaml
x-astron-compliance:
  - standard: mitre-attack
    version: "v19.1"
    controlId: T1059
    title: Command and Scripting Interpreter
    evidence:
      - type: packaged-file
        path: references/mitre-t1059.md
```

`standard`, `version` and `controlId` are required. People can then find the skill by the standard, and reviewers see when the declaration changes. It is your own statement, not a certification.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| `SKILL.md` format is invalid | Check the `---` lines, `name` and `description`. Put values that contain a colon in quotes |
| `SKILL.md` is not found | It must be at the top level of the ZIP. Zip the contents of the folder, or use **Choose a folder** |
| The version already exists | Raise `version`, then upload again |
| A password or key was found | Replace it with a placeholder. If it was real, change it where it is used |
| You cannot choose a team | You are not a member, or the team is frozen or archived |
| Submission is refused because scanning is required | The security scan is off. Ask an administrator |
| The skill is published but colleagues cannot see it | Check its visibility and whether they are members of the team |
| My Skills says that you are no longer a member | You can only view it. Ask to be added to the team again |
