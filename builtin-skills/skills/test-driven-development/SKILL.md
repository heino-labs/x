---
name: test-driven-development
version: 1.0.0
description: Use when you implement a feature, fix a bug, refactor, or write, change, or keep a test. Write the failing test first, and test behavior that users of the code can observe, not the implementation.
license: MIT
metadata:
  labels: [common, qa]
---

# Test-Driven Development

Write the test first. See it fail. Write the minimum code to make it pass.
If you did not see the test fail, you do not know if it tests the correct thing.

## Rule

Do not write production code without a failing test first.
If you wrote code before the test, delete the code. Start again from the test.

Exceptions need the permission of the user: throwaway prototypes, generated code, configuration files.

## Cycle

### 1. Red: write one failing test

- Test one behavior.
- Give the test a name that describes the behavior.
- Use real code. Use a mock only for a slow or external dependency.

### 2. Verify red

Run the test. Make sure that:

- The test fails. It does not stop with an error.
- The failure message is the expected one.
- The test fails because the feature is missing, not because of a typing error.

If the test passes, it tests behavior that already exists. Change the test.

### 3. Green: write the minimum code

Write the simplest code that makes the test pass.
Do not add options, features, or refactoring that the test does not need.

### 4. Verify green

Run the full test suite of the project, not only your test file.
All tests must pass. The output must not contain errors or warnings.
If a test fails, report it by name, also if you did not cause it.

### 5. Refactor

Remove duplication. Improve names. Extract helpers.
Keep all tests green. Do not add behavior.

### 6. Repeat

Write the next failing test for the next behavior.

## Test behavior, not implementation

A test makes a claim about what users of the code can observe: return values, errors, state they can read, and effects on external systems.
Private helpers, internal call sequence, and intermediate data are implementation.

Check each test against two imagined changes:

| Imagined change | Good test |
|---|---|
| Break the behavior (wrong value, missing effect, double effect) | Fails |
| Change the internals and keep all observable results | Passes |

Keep a test that passes both checks. Change or delete the other tests.

## Rules for good tests

1. Before you write the test body, name the production defect that makes the test fail. If you cannot name one, the test is not useful.
2. Calculate the expected value by hand. Do not calculate it with the code under test.
3. Do not assert on a mock. Assert on the behavior of the real component.
4. Before you mock a method, learn its side effects. Mock at the slow or external level below them.
5. Make mock data complete. Use all the fields that the real data has.
6. Do not add methods to production classes that only tests use. Put them in test utilities.
7. Do not test constants or exact message text. Test the behavior that depends on them.
8. Assert the error type that callers use. Do not assert the error message.
9. Pair each "this never occurs" test with a test where it occurs.

See `references/test-checklist.md` for the mutation check and the warning signs.
For test design techniques (partitions, boundary values, negative cases), use the `unit-test` skill.

## Bug fix example

1. Bug: the form accepts an empty email.
2. Red: `submitForm({ email: '' })` must return the error `Email required`.
3. Verify red: `FAIL: expected 'Email required', got undefined`.
4. Green: add the check for an empty email.
5. Verify green: all tests pass.

## Stop signals

Stop and start again with a test if:

- You wrote code before the test.
- The new test passed on the first run.
- You cannot explain why the test failed.
- You think "I will add tests later" or "I tested it manually".

## When you cannot test easily

| Problem | Action |
|---|---|
| You do not know how to test it | Write the API call that you want. Write the assertion first. |
| The test is complex | The design is complex. Make the interface simpler. |
| You must mock everything | The code is too coupled. Use dependency injection. |
| The setup is very large | Extract helpers. If it is still large, simplify the design. |
