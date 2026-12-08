# ADR templates

## MADR (default)

```markdown
# ADR-NNN: <Decision as a noun phrase>

- **Date**: YYYY-MM-DD
- **Status**: Proposed | Accepted | Deprecated | Superseded by [ADR-NNN](<link>)
- **Deciders**: <names or roles>
- **Tags**: <for example: architecture, security, database>

## Context and problem

<2 to 4 sentences. The situation and the forces that made this decision necessary.>

## Decision drivers

- <for example: "Must support 10,000 concurrent users.">
- <for example: "The team has no Go experience.">

## Considered options

- <Option A>
- <Option B>
- <Do nothing>, if relevant

## Decision

Chosen option: **<Option A>**, because <reason, linked to the drivers>.

### Positive consequences

- <benefit>

### Negative consequences

- <trade-off>

## Options compared

### <Option A> (chosen)

- Good: <item>
- Bad: <item>

### <Option B>

- Good: <item>
- Bad: <item>

## Links

- <related ADR, RFC, ticket, or document>
- Supersedes: [ADR-NNN](<link>), if applicable
```

## Nygard (short)

```markdown
# ADR-NNN: <Decision as a noun phrase>

## Status

Accepted

## Context

<2 to 5 sentences. The forces: technical, business, team. The constraints.>

## Decision

We will <decision>. <Why this option and not the alternatives.>

## Consequences

<What becomes easier. What becomes harder. New constraints.>
```

## Y-statement (one paragraph)

```markdown
# ADR-NNN: <Decision as a noun phrase>

**Date**: YYYY-MM-DD | **Status**: Accepted

In the context of **<situation>**,
facing **<concern or constraint>**,
we decided **<chosen option>**,
to achieve **<goal or quality>**,
accepting **<trade-off>**.
```
