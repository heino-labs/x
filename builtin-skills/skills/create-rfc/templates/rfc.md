# RFC: <Clear, action-oriented title>

| Field | Value |
|---|---|
| Impact | HIGH / MEDIUM / LOW — <reason> |
| Status | NOT STARTED / IN PROGRESS / COMPLETE |
| Driver | <name> — owns the proposal |
| Approvers | <names> — must approve or reject |
| Contributors | <names> — give input |
| Informed | <teams or names> — receive the decision |
| Due date | YYYY-MM-DD |
| Created | YYYY-MM-DD |
| Links | <tickets, designs, related RFCs or ADRs> |

## Background

- **Current state**: <what exists now>
- **Problem or opportunity**: <the pain point or the risk, with data>
- **Why now**: <deadline, scaling limit, security risk, cost>
- **If we do nothing**: <consequences>

## Assumptions

| # | Assumption | Owner | Confidence | Invalidated if |
|---|---|---|---|---|
| 1 | <for example: "Traffic stays below 10,000 requests per second for 12 months."> | <name> | High / Medium / Low | <event> |

If an assumption becomes false, the driver must review this RFC again.

## Decision criteria

| Priority | Criterion | Description | Weight |
|---|---|---|---|
| 1 | <for example: Security compliance> | <requirement> | Must-have |
| 2 | <for example: Time to production> | <requirement> | High |
| 3 | <for example: Team skills> | <requirement> | Medium |

Decision rule: the recommended option satisfies all Must-have criteria and has the best result on High and Medium criteria.

## Relevant data

- <metrics, costs, incident counts, user feedback, earlier attempts, external references>

## Options

### Option 1: <name> (recommended)

<description in one to three paragraphs>

- **Advantages**: <items>
- **Disadvantages**: <items>
- **Cost**: effort <person-days>, money <amount>, risk HIGH / MEDIUM / LOW

### Option 2: <name>

<description>

- **Advantages**: <items>
- **Disadvantages**: <items>
- **Cost**: <effort, money, risk>

### Option 3: Do nothing

- **Advantages**: no immediate cost or disruption.
- **Disadvantages**: <consequences of no action>

### Comparison

| Criterion | Option 1 | Option 2 | Do nothing |
|---|---|---|---|
| <criterion> | <result> | <result> | <result> |

**Recommendation**: Option <N>, because <reason linked to the criteria>.

## Action items

| Action | Owner | Due date | Status |
|---|---|---|---|
| <for example: "Run a proof of concept with vendor X."> | <name> | YYYY-MM-DD | NOT STARTED |
| Write an ADR for the decision. | <name> | YYYY-MM-DD | NOT STARTED |

## Outcome

Complete this section after the decision.

- **Decision**: <option chosen, or rejected, or deferred>
- **Date**: YYYY-MM-DD
- **Decided by**: <names>
- **Reason**: <why this option>
- **Conditions**: <for example: "Approved for Q1 only.">
- **ADR**: <link>
