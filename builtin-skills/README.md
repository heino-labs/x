# Company Skills

Shared skills for the whole company. Each folder in `skills/` is one skill and is published to the
registry as `@global/<folder-name>`.

## Add or update a skill

1. Create `skills/<slug>/SKILL.md` (`<slug>` is lowercase kebab-case, for example `code-review`):

   ```markdown
   ---
   name: code-review          # must equal the folder name
   version: 1.0.0             # bump on every change
   description: When an agent should use this skill, in one or two sentences.
   metadata:
     labels: [common]         # slugs from labels.yml
   ---

   # Code Review

   Instructions for the agent...
   ```

   Put supporting files next to it if needed: `references/`, `templates/`, `scripts/`.

2. Restart the backend:

   ```bash
   docker compose -f docker-compose.full.yml restart backend   # or restart `make dev-all`
   ```

   At startup the backend publishes every skill folder to `@global` as the system account, with
   no review step: review the skill in the pull request instead.

To change a skill, edit it, **bump `version`**, and restart the backend. Versions already on the
registry are skipped; an existing version is never overwritten. Only the first level of `skills/`
is read: group skills with labels, not sub-folders.

## Labels

`labels.yml` lists the company labels (slug and display names in en, vi, ja). At startup the backend
creates the labels that do not exist yet and attaches each skill's `metadata.labels`.

- To add a label, add it to `labels.yml`, use it in `SKILL.md`, and restart the backend.
- Labels are only added, never removed: labels added in the web UI stay. To take a label off a
  company skill, remove it from `SKILL.md` and then from the skill in the web UI.
- An existing label is not changed from `labels.yml`: rename or reorder it in
  **System settings → Labels**.

| Label | Use for |
|---|---|
| `backend` | Server-side languages, frameworks and API design |
| `frontend` | Web and mobile UI |
| `cloud` | Cloud platforms and infrastructure |
| `brse` | Bridge SE work: Japanese documents, reports and specifications |
| `qa` | Testing and quality assurance |
| `common` | Workflow and thinking skills for everyone |

## Configuration and checks

`SKILLHUB_COMPANY_SKILLS_DIR` points at this folder. The Docker stack mounts it read-only at
`/opt/company-skills`; `make dev-all` reads `../builtin-skills` from `server/`. The startup log line
`Company skills from ...` reports what was published, skipped or failed, and warns about unknown labels.

`make test-backend-app` checks that every folder passes the server's package validator, uses its
folder name as `name`, declares a `version`, and only uses labels from `labels.yml`.

## Third-party sources

Keep the upstream `LICENSE` in each copied skill and record the source here.

| Skills | Source | License |
|---|---|---|
| `gcloud`, `google-cloud-recipe-auth`, `google-cloud-recipe-onboarding`, `cloud-run-basics`, `cloud-sql-basics`, `firebase-basics`, `gke-basics`, `google-cloud-waf-security`, `google-cloud-waf-cost-optimization`, `google-cloud-waf-reliability` | `skills/cloud` in [batd-htplus/skills](https://github.com/batd-htplus/skills/tree/main/skills/cloud) (fork of [google/skills](https://github.com/google/skills)), commit `fc4af872e9ce7fba5d4f9502081f027419fff5bd` (2026-06-05). Content unchanged. | Apache-2.0 |
| `htplus-cli` | Adapted from `web/src/docs/skill.md` in [iflytek/skillhub](https://github.com/iflytek/skillhub) | Apache-2.0 |

To update the Google Cloud skills, copy `skills/cloud/*` again from a newer upstream commit, keep
each `LICENSE`, and update the commit above.
