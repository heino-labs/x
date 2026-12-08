# Refactoring moves

## Move 1: Replace a group of setters with one domain method

Before:

```java
order.setStatus(OrderStatus.CONFIRMED);
order.setConfirmedAt(Instant.now());
order.setConfirmedBy(userId);
```

After:

```java
public void confirm(UserId confirmedBy) {
    if (status != OrderStatus.PENDING) {
        throw new OrderStateException("Only a pending order can be confirmed");
    }
    this.status = OrderStatus.CONFIRMED;
    this.confirmedAt = Instant.now();
    this.confirmedBy = confirmedBy;
    events.add(new OrderConfirmed(id, confirmedBy));
}
```

## Move 2: Move service logic into the aggregate

Before: the service loads the order, validates the discount, calculates the total, and calls setters.

After: the aggregate owns the rule. The service only coordinates.

```java
// Aggregate
public void applyDiscount(Discount discount) {
    if (discountApplied) throw new OrderStateException("Discount already applied");
    this.total = total.apply(discount);
    this.discountApplied = true;
    events.add(new OrderDiscountApplied(id, discount));
}

// Application service
public void applyDiscount(String orderId, int percent) {
    Order order = orders.findById(new OrderId(orderId));
    order.applyDiscount(new Discount(percent)); // the value object validates the range
    orders.save(order);
}
```

## Move 3: Replace primitives with value objects

Before: `String customerId; BigDecimal totalAmount; String currency;`

After: `CustomerId customerId; Money total;`. Each value object validates itself in its constructor.

## Move 4: Add guards

Each changing method has this sequence:

1. Check the current state.
2. Check the required data and the consistency between fields.
3. Change the state.
4. Record the domain event.

## Move 5: Separate the domain service from the application service

Move business rules from the application service to a domain service or to an aggregate.
The application service keeps only: loading, transactions, calls to the domain, and DTO mapping.
