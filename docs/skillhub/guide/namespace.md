# Manage Teams and Reviews

A namespace is a team's space on HT PLUS. It is the first part of a skill's address: in `@team/example-skill`, the namespace is `team`. This guide is mainly for team Owners and Admins.

## Who can see a team's skills

The author chooses the visibility when publishing. Each larger box also includes the people in the smaller ones.

![Private is for the skill's owner and the team's Owner and Admins, Namespace Only for all members, Public for everyone](/diagrams/skill-visibility.svg)

In the `@global` namespace, **Namespace Only** is called **Logged-in Users Only** and means everyone who is signed in.

## Roles

| What you can do | Member | Admin | Owner |
| --- | :---: | :---: | :---: |
| Use the team's internal skills | Yes | Yes | Yes |
| Publish skills to the team | Yes | Yes | Yes |
| See the list of members | Yes | Yes | Yes |
| Add and remove members, change roles | – | Yes | Yes |
| Edit the team's name and description | – | Yes | Yes |
| Review the team's submissions | – | Yes | Yes |
| Freeze and unfreeze the team | – | Yes | Yes |
| Archive, restore or delete the team | – | – | Yes |
| Transfer ownership | – | – | Yes |

Some people also have a platform role that covers all teams:

- `SKILL_ADMIN` can create teams and review skills in every team.
- `SUPER_ADMIN` can also manage the whole system.

## Create a team

Only a `SKILL_ADMIN` or `SUPER_ADMIN` can do this. If you do not see the button, ask one of them.

1. Open **Dashboard → Namespaces** and select **Create Namespace**.
2. Enter the **Namespace slug**, such as `team-ml`. Use 2 to 64 lowercase letters, numbers or hyphens. **It cannot be changed later**, because it is part of every skill's address.
3. Enter the **Display name** and, if you like, a description. These can be changed later.
4. Select **Create**. You become the Owner.

## Add members

Open **Dashboard → Namespaces**, select **Enter space** on the team and open **Members**. There are three ways to add people.

### Add one person

1. Select **Add Member**.
2. Type at least 2 characters of the username, email address or user ID, and select the person. Someone who is already in the team does not appear in the results.
3. Choose **MEMBER** or **ADMIN** and confirm. They can use the team's skills immediately.

### Add many people

1. Select **Batch Import** and download the CSV template.
2. Fill in one user ID and role (`MEMBER` or `ADMIN`) per row, and upload the file.
3. Check the preview, then import. The result shows which rows failed and why.

### Send an invitation link

1. Select **Invite member**, create the link and copy it immediately. You can copy it again only in the same browser tab.
2. Send it privately. **Anyone who has the link can use it.**
3. The person opens the link, signs in and selects **Confirm and join**. Opening the link alone does not add them.

A link works for one person, expires after 24 hours and always adds them as a Member. Creating a new link cancels the old one. Use **Revoke invitation** if a link reaches the wrong person. **Invitation history** shows who created each link and who joined.

## Change a role or the Owner

To change a role, select **Change role** on the person's row, choose the role and save it.

To make someone else the Owner, select **Transfer Ownership**, choose a member and type the team's slug to confirm. You become an Admin, and only the new Owner can reverse this. The team's skills do not change owner.

## Remove a member

Select **Remove** on the person's row, read the effects shown and confirm.

- They immediately lose access to the team's internal skills, including the ones they created, on the website and in the CLI.
- Published skills stay available to the team.
- They can no longer update their skills in this team. If they join again, they regain access.
- Submissions that are waiting continue with a normal review.
- Files that they already downloaded cannot be recalled.

Before someone leaves, ask them to finish their updates and to give you a copy of the source files of their skills.

## Freeze, archive or delete a team

Open the team's space and go to **Settings → Space lifecycle**. Only the actions that you are allowed to use are shown.

| Action | Effect | Can it be undone? |
| --- | --- | --- |
| **Freeze** | Nobody can publish, review or change members. Existing skills can still be used | Yes, with **Unfreeze** |
| **Archive** | Nobody can publish or change anything, and the team is hidden from public pages and search | Yes, with **Restore** |
| **Delete** | The team is removed permanently | No |

A team can be deleted only when it has no skills, review requests, promotion requests or drafts.

## Review submissions

Public and team skills are published only after someone approves them. Reviewers are the team's Owner and Admins, and `SKILL_ADMIN` or `SUPER_ADMIN` for any team.

### Find requests

Open **Reviews** in your team's space, or open **Review center** from the menu under your name. Use the filters for the name, status, team, request type, source or scan result, then select **Search**. The filters take effect only after you select **Search**.

A request can be a first publication, a new version, a suite, a change of visibility or a change of avatar.

### Check a request

1. Select **View** to open it. Check who submitted it, the version, the team and the **visibility**. Make sure that internal information is not about to become public.
2. Under **Skill Content**, read the description and overview, then the original package files. Read `SKILL.md` and every script. Ask yourself what the agent will do, which data it can reach, and whether it sends data outside the company.
3. Under **Changes**, compare it with the published version.
4. Under **Source & Security**, read the [scan result](#understand-the-scan-result). For a skill from GitHub, also check the source and the license.
5. Under **Review History**, see whether earlier comments were addressed.

For a suite, check the entry skill and each member version. Approving the skills does not approve the suite.

If a file is too large to show, download the package and check it there. Do not approve something that you could not read.

### Decide

- **Approve:** the version is published immediately. A comment is optional.
- **Reject:** a comment is required. Name the file, the problem and what must change, so that the author can fix it the first time. For example: *"scripts/upload.py line 12 contains a real API key. Replace it with a placeholder and change the key."*

You cannot approve while the scan is running. Team Owners and Admins can approve their own submissions, but a second person is safer. A `SKILL_ADMIN` who is not an Owner or Admin of the team cannot approve their own.

### Understand the scan result

| Result | Meaning | What to do |
| --- | --- | --- |
| `SAFE` | Nothing at or above the configured level was found, `HIGH` by default | Still read the content |
| `SUSPICIOUS` | Less serious or unclear findings | Check each finding |
| `DANGEROUS` | The most serious finding is `HIGH` | Approve only if you can explain why it is acceptable |
| `BLOCKED` | The most serious finding is `CRITICAL` | Normally reject. The system does not reject it for you |

Each finding shows the file, the line, the reason and a suggested fix. **Scan failed** means that the check did not finish; it says nothing about the skill. Try again later or ask an administrator.

## Automatic approval

You can let a Member you trust publish to the team without waiting for a reviewer.

1. Open **Members** in the team's space on the website.
2. In the **Team-only automatic publication** column, select **Grant** on the person's row and confirm.

From then on, what they submit is published automatically if all of these are true:

- the visibility is **Namespace Only**, and for an existing skill it does not change;
- the scan result is `SAFE`;
- they are still a Member and still have the grant.

Everything else needs a normal review: public skills, changes of visibility, suites, bundle imports and skills from GitHub. The grant also covers uploads made with the person's API tokens.

Select **Revoke** to stop it. Requests that are waiting then go to normal review, and published versions stay. Granting it again applies only to new submissions. Approved requests show **System automatic approval** instead of a reviewer's name.

## Share a skill with the whole company

1. Open the skill from **My Skills** and select **Promote to Global**. The skill's owner, or the team's Owner or Admin, can do this.
2. Choose a published version and submit it.
3. A `SKILL_ADMIN` or `SUPER_ADMIN` decides. After approval, the skill is also available as `@global/skill-name`.

The global copy is separate: to update it, submit a newer version again.

To take it back, select **Request global revocation**. After approval, the whole global skill is deleted with its versions, ratings and statistics. The team's skill stays. You must do this before you can delete the team's skill.

## Troubleshooting

| Problem | What to do |
| --- | --- |
| The invitation link does not work | It has expired, been used or been replaced. Create a new one |
| You cannot find the person to add | They need an account first, or they are already in the team |
| You cannot change members | You are not an Owner or Admin, or the team is frozen or archived |
| **Approve** is not available | The scan is still running, the content did not load, the team is not active, or you are not allowed to review this request |
| The decision fails because of a conflict | Someone else has already handled the request. Refresh the page |
| Automatic approval did not work | Check that it was granted before the upload, that the visibility is **Namespace Only** and that the scan result is `SAFE` |
| The team cannot be deleted | Remove its skills, review requests, promotion requests and drafts first |
