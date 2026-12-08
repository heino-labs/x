---
name: security-threat-model
version: 1.0.0
description: Use when someone asks for a threat model, an attack surface review, or an analysis of security risks in a repository or a part of it. Produces a threat model based on evidence in the code, with trust boundaries, assets, abuse paths, priorities, and mitigations.
license: Apache-2.0
metadata:
  labels: [common, backend]
---

# Security Threat Model

Write a threat model that is specific to this repository. It is not a generic checklist.
Support each claim about the architecture with a file path from the repository.

## Rules

- Do not invent components, endpoints, data flows, or controls.
- Give at least one evidence anchor for each claim: a file path, and a symbol, a configuration key, or a short quote.
- If data is missing, write an assumption and an open question.
- Do not write secrets in the output. If you find a secret, write only its type and location.
- Keep runtime code separate from build, CI, development tools, tests, and examples.
- Keep attacker-controlled input separate from operator-controlled and developer-controlled input.
- If a threat needs attacker control that does not exist in real use, say so. Lower its priority.

## Procedure

1. **Define the scope.** Get the in-scope paths, the intended use, the deployment model, the internet exposure, the authentication model, and the data sensitivity. If you do not know them, infer them and mark them as assumptions.
2. **Collect evidence.** Search the code for:
   - Network listeners, routes, RPC handlers, message consumers.
   - Authentication, sessions, tokens, authorization checks, roles.
   - Parsing and deserialization (JSON, YAML, XML), template rendering, dynamic code.
   - File upload, file read, archive extraction.
   - Database, queue, and cache clients, and how queries are built.
   - Secrets and configuration loading.
   - HTTP clients that fetch URLs from input (SSRF), webhooks.
   - Subprocess execution, sandboxes, privilege boundaries.
   - Logging, audit, and error handling.
   - CI, build, release, and dependency management.
3. **Model the system.** List the components. List each trust boundary as `source → destination`, with the data, the protocol, the authentication, and the validation.
4. **List the assets.** For each asset, give the reason and the objective: confidentiality, integrity, or availability.
5. **Model the attacker.** Write realistic capabilities. Write what the attacker cannot do.
6. **List the threats as abuse paths.** Each path has a goal, a sequence of steps, and an impact. Keep the list short and specific.
7. **Prioritize.** Give likelihood and impact (low, medium, high), each with a reason of one or two sentences. Set the priority (critical, high, medium, low). Take the existing controls into account.
8. **Check the assumptions with the user.** Give the three to six most important assumptions. Ask one to three questions about the context. Wait for the answer before the final report. If the user cannot answer, continue and mark the dependent conclusions as conditional.
9. **Recommend mitigations.** For each high or critical threat, give the existing controls (with evidence), the gaps, the recommended changes, and detection ideas. Name the exact place: component, boundary, or entry point.
10. **List focus paths.** Give 2 to 30 paths for manual review, each with a one-sentence reason.
11. **Check the quality.** Use the checklist below.
12. **Write the report** to `<repository-or-folder-name>-threat-model.md`. Use the format in `references/report-format.md`.

## Priority guide

| Priority | Examples |
|---|---|
| High or critical | Remote code execution before authentication, authentication bypass, access to the data of another tenant, theft of keys or tokens, sandbox escape |
| Medium | Denial of service of a critical component, partial data exposure, rate-limit bypass with real impact, log poisoning that affects detection |
| Low | Leak of non-sensitive information, denial of service that is easy to stop, issues that need unlikely conditions |

## Mitigation wording

Write a concrete mitigation, not general advice:

- "Validate the schema of `<payload>` at `<boundary>` before `<component>`."
- "Check authorization for `<action>` on `<resource>` in `<service>`."
- "Limit the rate of `<endpoint>` by `<key>`."
- "Encrypt `<data>` at rest with `<key management>`. Rotate the keys."

Do not write "validate inputs" without a place and a payload.

## Checklist

- [ ] Each entry point that you found is in the report.
- [ ] Each trust boundary occurs in at least one threat.
- [ ] Runtime code is separate from CI and development tools.
- [ ] The answers of the user, or the absence of answers, are in the report.
- [ ] Assumptions and open questions are explicit.
- [ ] No secret is in the report.
