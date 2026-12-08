---
name: create-adr
version: 1.0.0
description: Use when a technical or architectural decision is made, or almost final, and the team must record why, for example "write an ADR", "document this decision", or "record why we chose X". Produces a short, dated, numbered Architecture Decision Record.
license: CC-BY-4.0
metadata:
  labels: [common]
---

# Create ADR

An Architecture Decision Record (ADR) records one decision, its context, and its consequences.
Future engineers read it to learn why the system is as it is.

## ADR or RFC

| Situation | Use |
|---|---|
| The decision is not made. You must compare options or get approval. | `create-rfc` skill |
| The decision is made. You must record it. | This skill |

A usual sequence: RFC → decision meeting → ADR.

Do not write an ADR for trivial choices (names, small configuration values), meeting notes, or implementation plans.

## Procedure

1. **Collect the necessary data.** If the request does not give it, ask in one message:
   - The decision, as a noun phrase: "Use Redis for session storage".
   - The status: Proposed, Accepted, Deprecated, or Superseded.
   - The context: the forces and constraints that made the decision necessary.
   - The options that the team considered, and why the team rejected them.
   - The consequences: what becomes easier, and what becomes harder.
   - The ADR that this decision replaces, if any.
2. **Find the folder.** Look for `docs/adr/`, `docs/decisions/`, `adr/`, or `.adr/`. If none exists, use `docs/adr/`.
3. **Assign the number.** Find the highest number in the folder. Add 1. Start at `001` if the folder is empty.
4. **Select the format.** Use MADR by default. Use Nygard for a simple decision. Use the Y-statement only for a very short record.
5. **Write the ADR** from `templates/adr.md`. Name the file `NNN-kebab-case-title.md`.
6. **If it replaces an ADR**, change only the status line of the old ADR to `Superseded by ADR-NNN`. Do not change its content.
7. **Check** the ADR against the checklist.

## Language

Write the ADR in the language of the request. Keep technical terms (API, ADR, product names) in their usual form.

## Writing rules

- The title states the decision. It is not a question. Write "Use PostgreSQL for primary storage", not "Should we use PostgreSQL?".
- The context gives the forces: requirements, constraints, team skills, costs. It explains why the alternatives were not obviously better.
- The decision says why this option and not the others.
- The consequences include the trade-offs, not only the benefits.
- Keep the ADR between 200 and 500 words. Link to an RFC or design document for details.
- An ADR is permanent. To change a decision, write a new ADR that supersedes it.

## Checklist

- [ ] The title is a noun phrase that states the decision.
- [ ] The ADR has a date and a status.
- [ ] The context explains the forces, not only the facts.
- [ ] MADR format: at least two options that the team really considered.
- [ ] The consequences include negative items.
- [ ] Supersede links are present in both ADRs, if applicable.
- [ ] The file name is `NNN-kebab-case-title.md` and the number is the next in sequence.
