# Test checklist

## Mutation check

Before you finish, imagine each of these changes to the production code.
At least one test must fail for each change.

- A wrong constant or argument.
- A wrong branch.
- A missing state change or side effect.
- An empty or default return value.
- No validation for zero, empty, null, unauthorized, or malformed input.

If no test fails for a change, that behavior has no protection.

## Warning signs

- The setup and the assertion use the same object, so they are always equal.
- The test can fail only through a crash.
- The test fails on each intentional change, but not on accidental defects.
- Loops, builders, or helpers hide the expected values.
- The test searches the source text.
- The test checks the framework, not your code.
- The test exists only for coverage. It checks no result and no side effect.
- An assertion checks a mock element, or fails if you remove the mock.
- Only test files call a production method.
- The mock setup is more than half of the test.

## Before you mark the work complete

- [ ] Each new function or method has a test.
- [ ] You saw each test fail before you wrote the implementation.
- [ ] Each test failed for the expected reason.
- [ ] All tests pass. The output has no errors or warnings.
- [ ] Tests use real code. Mocks are used only when necessary.
- [ ] Tests cover edge cases and errors.
