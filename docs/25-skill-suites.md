# Skill Suite Design and Usage

## Positioning

A Skill Suite is a collection of Skills with an independent identity and version. It references only exact SkillVersions that are already published in the current HT PLUS. It does not copy Skill files and does not re-run scan or review for members.

The full identity of both a Skill and a Suite includes the resource type, so the following two resources can exist at the same time:

```text
SKILL @global/marketing
SUITE @global/marketing
```

The original `htplus install @global/marketing` always installs a Skill. A Suite must use `htplus suite install @global/marketing`, and the type is never guessed from the name.

## Version and lifecycle

A SuiteVersion fixes the Skill ID, SkillVersion ID, coordinate, version, and fingerprint of its members. When a member publishes a new version, the existing SuiteVersion does not change. Changes to members, order, Entry Skill, or visibility scope all require a new SuiteVersion.

```text
DRAFT -> PENDING_REVIEW -> PUBLISHED -> YANKED
                       \-> REJECTED -> DRAFT
```

- A PRIVATE Suite can publish directly from DRAFT.
- A PUBLIC and NAMESPACE_ONLY Suite needs one Suite-level review.
- A Suite has no executable package, so it has no SCANNING or SCAN_FAILED state.
- Hiding, archiving, yanking, or deleting a Suite does not change any member Skill.
- After a member becomes invalid, the published SuiteVersion keeps the historical snapshot and shows as not installable. It does not switch automatically to the latest member version.

## Members and permissions

One SuiteVersion contains at most 100 different Skills, and must explicitly select one normal member as the Entry Skill.
The Entry Skill is still a complete, independently installable Skill. A cross-Namespace PUBLIC Skill can be the Entry. A non-PUBLIC
member must still meet the same-Namespace audience constraint in the table below.
v1 does not support nested Suites, version ranges, external Registry members, or conditional members.

The Suite visibility scope cannot be wider than its members:

| Suite visibility | Allowed members |
| --- | --- |
| PUBLIC | Only PUBLIC Skill |
| NAMESPACE_ONLY | PUBLIC, or same-Namespace NAMESPACE_ONLY Skill |
| PRIVATE | PUBLIC, or same-Namespace NAMESPACE_ONLY/PRIVATE Skill |

Member eligibility is checked again at creation, submission, review, and installation. After a member is yanked, hidden, archived, has its permission narrowed, or is hard deleted, the SuiteVersion stays PUBLISHED, but the install plan fails as a whole. A hard delete clears only the member foreign key. The coordinate, version, and fingerprint snapshot remain for historical display and audit.

When the authoring page saves a member, it carries the exact `skillVersionId` returned by the candidate endpoint. The server reads the version by ID and validates that the coordinate and version match before it saves the snapshot. It never re-resolves by name to a same-named Skill from another owner.

## `suite.yaml` definition

`suite.yaml` is a portable Suite authoring format. It is not a multi-Skill ZIP that is uploaded to an Agent:

```yaml
apiVersion: skillhub.iflytek.com/v1alpha1
kind: SkillSuite
metadata:
  namespace: global
  slug: superpowers
  version: 1.0.0
  displayName: Superpowers
spec:
  visibility: PUBLIC
  entrySkill: "@global/using-superpowers@1.0.0"
  members:
    - skill: "@global/using-superpowers"
      version: 1.0.0
    - skill: "@global/brainstorming"
      version: 2.1.0
```

The current version creates the same definition through the Web editor or the Suite API. CLI v1 handles the install lifecycle and does not read or publish `suite.yaml` yet. The format is kept so that a later CLI import does not change the server domain model.

## CLI install lifecycle

```bash
htplus suite install @global/superpowers --version 1.0.0
htplus suite check @global/superpowers
htplus suite upgrade @global/superpowers --check
htplus suite upgrade @global/superpowers
htplus suite remove @global/superpowers
```

Install, upgrade, and uninstall first take the local operation lock of the current Suite. This prevents two CLI processes from committing concurrently based on the same old inventory.
Install then resolves the exact plan, downloads and verifies all members, and finally locks the target directory and commits as a whole in a stable order.
If the commit fails midway, the CLI restores the directories replaced in this run and keeps the inventory from before the install.
Uninstall removes only the source of the current Suite. A member directory that was installed directly, is shared by another Suite, or was modified locally is kept.

The CLI inventory is backward compatible with old records. When an old record has no `installedBy`, it is treated as a direct install and is not deleted by mistake when a Suite is removed. When the Server does not declare the `skill-suite-v1` capability, the new CLI stops Suite commands explicitly. Normal Skill commands are not affected.

When the CLI gets the install plan, it sends a separate `Idempotency-Key`, and on a network error or 502/503/504 it retries once with the same key. The Server isolates the key by logged-in user. For an anonymous request, it isolates by a hashed request origin, client identifier, and Suite coordinate, and does not store the raw identity fields. The Server generates an `operationId` for the plan and avoids duplicate recording of Suite install requests and audit within a 24-hour window.
The install plan itself does not pre-increment the member download count. Each member is still counted by the original Skill download endpoint on an actual request.

The local `local` profile can run `make suite-smoke` directly. To verify another local environment, you must use a real administrator session:

```bash
SMOKE_ADMIN_USERNAME=admin \
SMOKE_ADMIN_PASSWORD='<configured-password>' \
./scripts/suite-smoke-test.sh http://localhost:8080
```

The script does not print the password and deletes the temporary Suite and Skill it creates when it ends.

## API and discovery

- Suite management and detail: `/api/v1/suites/**`, `/api/web/suites/**`
- Suites the current user can manage: `/api/v1/me/suites`, `/api/web/me/suites`
- Typed resource discovery: `/api/v1/resources`, `/api/web/resources`
- The original Skill search endpoint still returns only Skills.

A typed discovery result distinguishes same-named resources through `resourceType=SKILL|SUITE`. Suite detail returns fixed versions, the ordered member snapshot, the Entry Skill, the live installable state, and the blocking reason. Normal Skill detail lists the latest published SuiteVersion that is visible to the current user and contains the Skill, distinguishes Entry from normal members, and links to the full Suite.

Lists that reuse skill cards, such as the marketplace, home page, and favorites, show a lightweight "related suite" marker through `hasVisibleSuites`.
This field is computed only from the current published version of Suites that are visible to the current user, ACTIVE, and not hidden. It is returned in a batch query and does not request suite detail for each card.
The card still goes to the original Skill detail, where the user can view one or more related suites and their visible member Skills. An inaccessible suite produces no marker.
When a Suite is hidden, archived, or removes the Skill in a new published version, the list is recomputed from the latest relation on the next read.
The marker means only that a suite includes the Skill. It does not mean a mandatory dependency, a unique parent suite, or that the whole suite must be installed. The independent installability of the Skill does not change.

## Deployment order

The database migration first backfills existing review tasks as `SKILL_VERSION`, keeps the old Skill-specific columns, and uses a database trigger to complete Skill reviews written by an old Server into a typed subject. The official single-instance local development profile enables Suite review writes by default, because it does not run old and new Servers at the same time.

Other deployment modes stay off by default. A fresh install, a single-instance upgrade, or an offline upgrade can set this directly:

```bash
SKILLHUB_SUITE_REVIEW_WRITES_ENABLED=true
```

For a rolling upgrade where old and new Servers run at the same time, keep this before you release the new version:

```bash
SKILLHUB_SUITE_REVIEW_WRITES_ENABLED=false
```

Upgrade all Server instances with this setting. After you confirm that no old instance remains, change it to `true` and roll restart again. While the switch is off, existing Skill review stays available, and Suite drafts and PRIVATE direct publish are not affected. New review submissions of PUBLIC and NAMESPACE_ONLY Suites are rejected. The Server logs an explicit warning at startup, so the gate is not forgotten for a long time.

## Logging and audit

Suite create, edit, submit, review, publish, yank, hide, restore, archive, and delete all write audit records. Business logs record only locating fields such as Suite ID, SuiteVersion ID, actor ID, and request ID. They do not record member content, Tokens, or download addresses.
