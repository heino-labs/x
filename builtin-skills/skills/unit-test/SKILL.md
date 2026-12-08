---
name: unit-test
version: 1.0.3
description: Enforce unit-test design quality using rule-driven techniques (AAA, isolation, determinism, EP, BVA, risk-based depth, negative cases, input validation, edge cases, concern separation, redundancy control). Use when writing/reviewing unit tests or improving weak/flaky test suites.
metadata:
  labels: [qa]
---

# Unit Test Design Techniques

## When To Use

- User asks to write unit tests
- User asks to review test quality or coverage
- Existing tests are flaky, redundant, or unclear
- Team needs consistent test-design standards

## Unit Test Definition

A unit test:

- Exercises one unit (function, class, or module).
- Isolates dependencies with test doubles: no real network, filesystem, database, or clock.
- Is deterministic: no dependency on time, randomness, or test order.
- Uses specific assertions, not only truthy or falsy checks.

If a test does not meet these conditions, treat it as an integration, contract, or E2E test.

Out of scope: performance and load tests, UI and visual regression tests, end-to-end journeys.
For the test-first process, use the `test-driven-development` skill.

## Procedure

1. Confirm that the test level is unit. Otherwise, relabel the scope.
2. Apply the rules in the order below. Do not skip an earlier rule.
3. Give evidence for each rule: partition map, risk table, validation matrix, or test-name traceability.
4. Report each finding with its severity and a concrete fix.
5. Do not report a pass if required evidence is missing.

## Apply In This Order

1. `rules/use-arrange-act-assert.md`
2. `rules/isolate-units-with-test-doubles.md`
3. `rules/ensure-deterministic-tests.md`
4. `rules/prefer-specific-assertions.md`
5. `rules/prioritize-risk-based-testing.md`
6. `rules/apply-equivalence-partitioning.md`
7. `rules/apply-boundary-value-analysis.md`
8. `rules/ensure-positive-coverage.md`
9. `rules/design-negative-test-cases.md`
10. `rules/enforce-input-validation.md`
11. `rules/cover-edge-cases.md`
12. `rules/separate-test-concerns.md`
13. `rules/minimize-redundant-test-cases.md`

## Required Output

When reviewing, return:

```markdown
## Unit Test Findings

### [rule-id] Rule title — HIGH/MEDIUM
- Finding: ...
- Evidence: ...
- Fix: ...

## Summary
X high, Y medium findings
```
