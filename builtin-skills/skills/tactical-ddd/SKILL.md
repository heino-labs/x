---
name: tactical-ddd
version: 1.0.0
description: Use when you review, design, or refactor domain code, for example entities with only getters and setters, services that change entity fields, or questions about entities, value objects, aggregates, domain services, or domain events. Finds anemic domain models and moves business rules into rich domain objects.
license: MIT
metadata:
  labels: [backend]
---

# Tactical DDD

Put business rules in the domain objects that own the data.
A domain object with only getters and setters is "anemic". The rules then leak into services.

## Select the work by intent

| Request | Phases |
|---|---|
| "Review", "check", "validate" | Phase 1 and Phase 2. Report. Ask before you refactor. |
| "Fix", "refactor", "clean up" | Phase 1, Phase 2, and Phase 3 |
| "How do I model this?" | Read `references/building-blocks.md` |

Follow the module rules of the project. Examples: domain services return domain objects, not DTOs; repositories are interfaces in the domain module.

## Phase 1: Detect

Score each class with these signals:

| Signal | Example | Points |
|---|---|---|
| Public setter for a business field | `public void setStatus(...)` | +2 |
| A caller sets several fields for one operation | `order.setStatus(...); order.setConfirmedAt(...)` | +3 |
| A service computes a value and sets it on an entity | `order.setTotal(total * 0.9)` in a service | +3 |
| The class has only accessors | All methods are `get*`, `set*`, `is*`, `has*` | +4 |
| Primitives for domain concepts | `String customerId`, `BigDecimal amount` | +1 |
| A service loads an entity and then calls many setters | `repo.find(id)` followed by setters | +2 |
| A changing method has no precondition check | No guard at the start | +1 |

| Score | Severity | Action |
|---|---|---|
| 0 | None | No change |
| 1 to 3 | Mild | Small improvements. Low priority. |
| 4 to 6 | Moderate | Refactor. Business rules leak. |
| 7 or more | Severe | Redesign. The class is a DTO. |

## Phase 2: Assess

For each class with a problem, select the correct building block:

| Condition | Building block |
|---|---|
| It has an identity that you track over time | Entity |
| Its attributes define it. It has no identity. | Value object |
| A root entity and its children must be consistent in one transaction | Aggregate |
| The operation uses several aggregates, or belongs to none | Domain service |

Prefer value objects to entities. Prefer small aggregates.

## Phase 3: Refactor

Apply these moves in sequence. Stop when the class passes Phase 1.
See `references/refactoring-moves.md` for before and after examples.

1. Replace a group of setters with one method that has a domain name: `order.confirm(userId)`.
2. Move the business rules from the service into the aggregate that owns the data.
3. Add guards at the start of each changing method.
4. Publish a domain event after each successful state change.
5. Replace primitives with value objects: `CustomerId`, `Money`.

After each move, run the tests.

## Rules

1. Keep the data and the operations that change it in the same object.
2. Use domain names for methods: `commitTo(sprint)`, not `setStatus(COMMITTED)`.
3. Keep aggregates small: the root and value objects. Add child entities only for a true invariant.
4. Change one aggregate in one transaction. For rules across aggregates, use domain events.
5. Refer to another aggregate by its ID, not by an object reference.
6. Use domain services only when a rule does not belong to one aggregate.
7. The aggregate protects its invariants. Do not trust the caller.

## Report format

```text
## Diagnosis: <ClassName>
Severity: None | Mild | Moderate | Severe
Problems:
- <problem, with file:line>
Refactoring:
- <move number and description>
```

When you refactor, show a before and after diff for each changed class.
