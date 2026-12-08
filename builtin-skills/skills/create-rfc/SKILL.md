---
name: create-rfc
version: 1.0.0
description: Use when a significant technical, process, product, vendor, or policy change needs a proposal, a comparison of options, and approval before the team acts, for example "write an RFC", "draft a proposal", or "get buy-in for X". Produces a Request for Comments with criteria, options, and a decision record.
license: CC-BY-4.0
metadata:
  labels: [common]
---

# Create RFC

A Request for Comments (RFC) proposes a change and drives a decision.
It compares honest options against criteria that you define first.

## RFC, ADR, or design

| Question | Use |
|---|---|
| Must we do X? Which option? We need approval. | This skill |
| The decision is made. Record why. | `create-adr` skill |
| The decision is made. How do we build it? | `brainstorming` and `writing-plans` skills |

## Procedure

1. **Collect the necessary data.** If the request does not give it, ask in one message:
   - Title: clear and action-oriented.
   - Background: the current state, the problem, why now, and the cost of no action.
   - Driver: the person who owns the proposal.
   - Approvers: the people who must approve.
   - Impact: HIGH, MEDIUM, or LOW, with the reason.
   - Options that the user already has, if any.
2. **Identify the RFC type.** Add the focus for that type:

   | Type | Additional focus |
   |---|---|
   | Technical or architecture | System impact, migration path, technical risk |
   | Process or workflow | Team impact, adoption plan, rollback |
   | Product or feature | User impact, metrics, go/no-go criteria |
   | Vendor or tool | Cost, lock-in risk, evaluation criteria |
   | Policy or compliance | Regulations, audit trail, enforcement |

3. **Write the decision criteria before the options.** Give each criterion a weight: Must-have, High, Medium, or Low.
4. **Write at least two options.** For a significant change, include "Do nothing".
5. **Evaluate each option against each criterion.** For three or more options, add a comparison table.
6. **Recommend one option.** Link the reason to the criteria.
7. **Write the document** from `templates/rfc.md`. Leave the Outcome section empty. The approvers complete it after the decision.
8. **Check** the RFC against the checklist.
9. **Tell the user the next steps**: send it to contributors, set the decision date, and write an ADR after the decision.

## Language

Write the RFC in the language of the request. Keep technical terms and product names in their usual form.

## Writing rules

- Do not write a fixed conclusion as an RFC. Each option must have real advantages and real disadvantages.
- Give data for the problem: time, cost, incident count, or user feedback.
- Write each assumption with its confidence and the event that makes it false.
- Give a rough cost for each option: effort, money, and risk.
- Do not include implementation details that do not affect the decision.

## Checklist

- [ ] The title is specific and action-oriented.
- [ ] The impact level has a reason.
- [ ] The background has the current state, the problem, why now, and the cost of no action.
- [ ] Each assumption has a confidence level and an invalidation trigger.
- [ ] The criteria come before the options, and each criterion has a weight.
- [ ] There are at least two options, including "Do nothing" for a significant change.
- [ ] Each option is evaluated against the criteria.
- [ ] Driver, approvers, contributors, and informed people are named.
- [ ] Action items have owners and dates.
- [ ] The Outcome section is empty until the decision.
