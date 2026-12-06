# Compliance Metadata Design

Status: Phase 1 has shipped publish validation and version-level snapshot freezing. Detail display, review diff, and lightweight search projection have shipped. Runtime trace integration still proceeds by the later phases in this document.

## 1. Background

Issue #556 proposes that HT PLUS support skill metadata that is "standards-mappable and auditable by reference". It refers to two open-source repositories of different kinds:

- `mukul975/Anthropic-Cybersecurity-Skills`: many `SKILL.md` files declare mappings to standards such as MITRE ATT&CK and NIST CSF in the frontmatter, and add evidence through files such as `references/standards.md`.
- `calesthio/OpenMontage`: it uses a pipeline manifest, artifact schema, checkpoints, and review gates to prove that a vertical workflow is resumable, auditable, and traceable.

These two repositories give HT PLUS different lessons:

- A standard mapping should enter the skill contract and the version facts, not exist only as a UI label.
- The runtime trace should be recorded by the executor. HT PLUS should not carry the execution facts of the Agent Runtime.

Note: `compliance` is not a widely adopted standard field of `SKILL.md` today. The existing HT PLUS protocol documents already define `x-astron-*` as the platform private extension namespace. Therefore Phase 1 should use `x-astron-compliance` and first solve HT PLUS's own governance and audit needs. In the future, if the OpenSkills / Agent Skills ecosystem forms a public field, align through compatible reading of `compliance` or a migration tool.

Therefore this design uses a separation of duties:

> HT PLUS is responsible for "what compliance capabilities this skill version declares". The Agent Runtime is responsible for "which skill version this execution actually used". The two sides are linked by `skillVersionId + complianceSnapshotDigest`.

Here, compliance is declarative metadata that the author submits with the skill package. In Phase 1, HT PLUS validates only the field structure, the value format, whether the packaged evidence files exist, and whether an external evidence URL is a valid HTTP(S) URL. It also generates an immutable snapshot digest. It does not verify whether the external standard content truly applies. It also does not represent third-party audit, certification, or platform endorsement.

## 2. Responsibility boundaries

### 2.1 HT PLUS responsibilities

HT PLUS is the skill registry and the authoritative source of metadata. It is responsible for:

- Parsing the `x-astron-compliance` field in the `SKILL.md` frontmatter.
- Validating compliance metadata and evidence references at publish time.
- Freezing the normalized result as a skill version-level snapshot.
- Projecting compliance information in the existing skill detail, version detail, review, and search capabilities.
- Recording the audit of publish, review, and compliance changes that happen inside HT PLUS.
- Providing a stable `skillVersionId` and `complianceSnapshotDigest` for future Agent Runtime references.

### 2.2 Agent Runtime responsibilities

The Agent Runtime, for example Astron, Claude Code, Codex, OpenClaw, or another executor, is responsible for:

- Actually loading and executing the skill.
- Generating the execution trace.
- Recording the skill coordinate, skill version, `skillVersionId`, and `complianceSnapshotDigest` used by this execution.
- Recording runtime input/output summaries, approval gates, execution results, errors, and runtime policy.

HT PLUS does not record each Agent execution and does not implement the Agent execution trace.

## 3. Non-goals

Phase 1 does not do the following:

- It adds no separate compliance query API.
- It does not implement the Astron execution trace.
- It adds no complex facet / aggregate search.
- It does not introduce external audit system integration.
- It does not treat `compliance` as an upstream common standard field that already exists.
- It does not create a complex table structure early for compliance, unless a later performance or query need is clear.

## 4. Protocol draft

The recommendation is to first support the HT PLUS/Astron private extension field `x-astron-compliance` in the `SKILL.md` frontmatter:

```yaml
---
name: incident-response-helper
description: Guide analysts through incident response triage and evidence collection.
version: "1.2.0"
x-astron-compliance:
  - standard: mitre-attack
    version: "v19.1"
    controlId: T1059
    title: Command and Scripting Interpreter
    evidence:
      - type: packaged-file
        path: references/standards.md
      - type: external-url
        url: https://attack.mitre.org/techniques/T1059/
---
```

Field meanings:

| Field | Meaning |
|---|---|
| `standard` | Standard name, for example `mitre-attack`, `nist-csf`, `soc2`, `hipaa` |
| `version` | Standard version, for example `v19.1`, `2.0` |
| `controlId` | Standard control item, technique number, or clause ID |
| `title` | Human-readable name |
| `evidence` | Evidence list |
| `evidence.type` | `packaged-file` or `external-url` |
| `evidence.path` | Evidence file path in the skill package. Used only by `packaged-file` |
| `evidence.url` | External evidence link. Used only by `external-url` |

Future compatibility strategy:

- Write convention: Phase 1 recommends that authors write only `x-astron-compliance`.
- Read compatibility: If a public `compliance` field appears in the ecosystem later, the parser can read both `compliance` and `x-astron-compliance`, but it must define the conflict priority.
- External display: The UI and audit reports still show "Compliance Metadata" in a unified way and do not expose the internal field name prefix to normal users.

## 5. Version-level Snapshot

At publish time, HT PLUS normalizes compliance into a version-level snapshot and writes it into the version metadata.

Phase 1 reuses this first:

```text
skill_version.parsed_metadata_json
```

Suggested structure:

```json
{
  "frontmatter": {
    "name": "incident-response-helper",
    "description": "Guide analysts through incident response triage and evidence collection.",
    "version": "1.2.0",
    "x-astron-compliance": []
  },
  "complianceSnapshot": {
    "schemaVersion": "1.0",
    "items": [
      {
        "standard": "mitre-attack",
        "version": "v19.1",
        "controlId": "T1059",
        "title": "Command and Scripting Interpreter",
        "evidence": [
          {
            "type": "packaged-file",
            "path": "references/standards.md",
            "sha256": "..."
          },
          {
            "type": "external-url",
            "url": "https://attack.mitre.org/techniques/T1059/"
          }
        ]
      }
    ],
    "digest": "sha256:..."
  }
}
```

`digest` is for future runtime trace or external audit references. Phase 1 only generates it and writes it to `parsed_metadata_json`, and adds no separate endpoint. Later it is projected to the frontend through the existing detail or version detail.

## 6. Phased execution plan

### Phase 1: Protocol and domain model

Goal: First define the `x-astron-compliance` field clearly and place it in the domain layer.

Suggested new location:

```text
server/skillhub-domain/src/main/java/com/iflytek/skillhub/domain/skill/metadata/
```

Candidate objects:

```text
ComplianceMapping
ComplianceEvidence
ComplianceEvidenceType
ComplianceMetadataService
ComplianceSnapshot
```

Design requirements:

- `SkillMetadataParser` still parses only the frontmatter and does not carry compliance business validation.
- `ComplianceMetadataService` is responsible for extracting, normalizing, and validating compliance.
- Do not do compliance validation in a controller.
- Use the existing `x-astron-*` private extension namespace and add no unverified public field.

### Phase 2: Parse and validate at publish time

Goal: Recognize and validate compliance when a skill is published.

Integration points:

```text
SkillPackageValidator
SkillPublishService
SkillVersion.parsedMetadataJson
```

Basic validation rules:

- When `x-astron-compliance` is absent, stay compatible with old skills.
- When `x-astron-compliance` is present, it must be an array.
- Each mapping must be an object.
- `standard`, `version`, and `controlId` are required.
- `title` is optional, but it should have a length limit.
- `evidence` is optional. When provided, it must be an array.
- Duplicate `standard + version + controlId` is not allowed within the same version.
- The number of mappings, the number of evidence items, and string lengths must have upper limits.

Evidence validation rules:

- `packaged-file.path` must exist in the skill package.
- `packaged-file.path` must not escape through a `../` path.
- `external-url.url` allows only `http` / `https`.
- For a packaged evidence file, compute `sha256` and write it into the snapshot.

Error message requirements:

- Use the existing i18n mechanism.
- Do not scatter long untranslatable English error strings in the domain service.

### Phase 3: Freeze the version-level Snapshot

Goal: Every skill version has an immutable compliance snapshot.

Implementation requirements:

- Generate a normalized `complianceSnapshot` after a successful publish.
- The snapshot content and digest are bound to that `SkillVersion`.
- Later detail, review, and search read the snapshot and do not reinterpret the latest source.
- Even when the snapshot is empty, define the behavior clearly, so old skills are not affected.

Phase 1 does not force a new table. When structured filtering, statistics, or a performance bottleneck appears later, consider:

- `jsonb` GIN index;
- a `skill_version_compliance_mapping` table;
- an extension of the search projection table.

### Phase 4: Project through existing endpoints, add no separate API

Goal: Let the frontend and review see compliance, but do not publish a speculative public API.

Recommendations:

- Add a compliance projection to the existing skill detail or version detail response.
- Include the current version compliance snapshot in the review detail.
- Do not add the following endpoints:

```text
GET /api/skills/{namespace}/{slug}/versions/{version}/compliance
GET /api/skills/{namespace}/{slug}/versions/{version}/metadata
```

Add a separate API later only when a clear consumer exists, for example:

- The Agent Runtime needs only the compliance snapshot and does not need the full skill detail.
- An enterprise audit system pulls the compliance declaration by `skillVersionId`.
- The frontend needs to compare the compliance diff of two versions separately.
- The full detail payload performance is not acceptable.

If a separate API is needed later, prefer a design by immutable version ID:

```text
GET /api/skill-versions/{skillVersionId}/compliance
```

### Phase 5: Lightweight search

Goal: First improve discoverability and do not build complex facets directly.

Later phases:

- When the search document is rebuilt, add `standard`, `controlId`, and `title` from the snapshot to the search text.
- When a user searches `T1059`, `mitre-attack`, or `nist-csf`, the matching skill can be found.

Even later, consider:

- Filter by standard.
- Filter by controlId.
- Compliance coverage aggregation.
- A separate index or structured projection.

### Phase 6: Review and audit

Goal: Record only the facts that happen in HT PLUS itself.

Review display:

- The current version compliance snapshot.
- The diff against the previous published version:
  - added mapping;
  - removed mapping;
  - modified mapping;
  - evidence change;
  - digest change.

Audit records:

- Record the compliance digest at publish time.
- Record the compliance diff summary on review approval / rejection.
- Evidence changes enter the audit detail as risk information.

Do not record:

- Agent execution input and output.
- Astron trace.
- Runtime call results.

### Phase 7: Documentation

Goal: Let skill authors, platform maintainers, and Agent Runtime integrators all understand the boundary.

Documents to update:

- `docs/07-skill-protocol.md`: Add the formal `x-astron-compliance` protocol after the implementation is stable.
- User documentation: Explain how to declare `x-astron-compliance` in `SKILL.md`.
- Administrator documentation: Explain publish validation, review diff, and audit records.
- Integration documentation: Explain how the Runtime references `skillVersionId + complianceSnapshotDigest`.

The documentation must state clearly:

> HT PLUS provides only the version-level compliance snapshot. The runtime trace is recorded by the Agent Runtime, which can reference the `skillVersionId` and `complianceSnapshotDigest` of HT PLUS.

### Phase 8: Tests

Unit tests:

- An old skill without `x-astron-compliance` publishes normally.
- A valid `x-astron-compliance` parses normally.
- A missing `standard` fails.
- A missing `version` fails.
- A missing `controlId` fails.
- A duplicate `standard + version + controlId` fails.
- A missing `packaged-file.path` fails.
- A `packaged-file.path` escape fails.
- An invalid `external-url.url` scheme fails.
- The digest is generated stably.

Publish flow tests:

- Uploading a skill package with `x-astron-compliance` succeeds.
- Uploading a skill package with invalid `x-astron-compliance` fails.
- After publish, `parsedMetadataJson` contains `complianceSnapshot`.
- The snapshot digest matches the content.

Search tests:

- Searching the standard name finds the skill.
- Searching the controlId finds the skill.
- Old skills without compliance are not affected.

Review tests:

- A new version adds compliance.
- A new version removes compliance.
- A new version modifies evidence.
- The review detail shows the diff.

## 7. Recommended PR split

### PR 1: Protocol, parsing, validation, snapshot

Scope:

- domain metadata service;
- package validator;
- publish snapshot;
- `parsedMetadataJson` structure;
- unit tests and publish flow tests.

Not included:

- UI;
- search facet;
- separate API;
- Agent trace.

### PR 2: Detail page and review display

Scope:

- compliance projection added to the existing response;
- skill detail display;
- review diff display;
- frontend tests.

### PR 3: Lightweight search

Scope:

- compliance keywords added to the search document;
- search tests.

No complex facet.

### PR 4: Documentation and Runtime integration contract

Scope:

- user documentation;
- administrator documentation;
- Runtime reference method;
- `skillVersionId + complianceSnapshotDigest` contract description.

No Astron trace.

## 8. Final architecture principles

1. HT PLUS does not execute skills, so it does not record an execution trace.
2. HT PLUS is the authoritative source of skill metadata and version snapshots.
3. The Agent Runtime is the authoritative source of the execution trace.
4. Compliance audit links the facts on both sides through `skillVersionId + complianceSnapshotDigest`.
5. Phase 1 publishes no speculative API. It first meets internal use through the existing detail and version projections.
6. First build a stable protocol and a verifiable snapshot, then build the UI, search, and external integration.
