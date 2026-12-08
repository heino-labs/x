# Building blocks

## Entity

Use an entity when you must track an object over time, also when its attributes change.

- The identity is final. Set it once in the constructor.
- Equality uses only the identity.
- Public methods have domain names. Setters are private.
- The constructor and each changing method check the invariants.
- Significant changes publish a domain event.

## Value object

Use a value object when the attributes define the concept, and it has no identity.
Examples: `UserId`, `OrderId`, `Money`, `Address`, `EmailAddress`, `DateRange`.

```java
public record Money(BigDecimal amount, Currency currency) {
    public Money {
        if (amount.signum() < 0) throw new IllegalArgumentException("Amount must not be negative");
        Objects.requireNonNull(currency);
    }
    public Money add(Money other) {
        if (!currency.equals(other.currency)) throw new IllegalArgumentException("Currency mismatch");
        return new Money(amount.add(other.amount), currency);
    }
}
```

- All fields are final.
- Methods return a new instance. They do not change the object.
- Equality compares all attributes.
- The constructor validates the values.

## Aggregate

Use an aggregate when a group of entities and value objects must be consistent as one unit.

| Rule | Description |
|---|---|
| True invariants only | Group objects only if a business rule needs them consistent in the same transaction. |
| Small | The root and value objects by default. |
| Reference by ID | `SprintId sprintId`, not `Sprint sprint`. |
| One aggregate in one transaction | Use domain events for rules across aggregates. |

Break the one-transaction rule only with a documented reason, for example a batch creation without invariants between the items.

## Domain service

Use a domain service when a business operation uses several aggregates, or belongs to no single aggregate.
First ask: can this rule be in the aggregate?

| Domain service | Application service |
|---|---|
| Business rules across aggregates | Loads aggregates from repositories |
| Domain calculations | Manages transactions |
| Stateless business operations | Calls domain services |
| | Maps to and from DTOs |

Too many domain services make the model anemic again.

## Domain event

- Use a name in the past tense with domain words: `OrderConfirmed`, not `StatusChanged`.
- Make all fields final.
- Publish the event after the state change is complete.
- Put in the event only data that the aggregate already has.
- Handle effects on other aggregates in separate transactions.
