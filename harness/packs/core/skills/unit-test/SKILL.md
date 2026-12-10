---
name: unit-test
description: Write or review unit tests for a code change. Use when you add tests, or when you check tests in a review. Do not use for integration, end-to-end, load, or UI tests.
---

# Unit tests

The test rules and test commands of the project win over this skill.

1. Test only the behavior that the change adds or changes.
2. Use the framework, folders, names, and helpers of the tests of the same unit.
3. Write one test for one behavior. If many inputs check one behavior with one assertion, use a parameterized test.
4. Cover each case that applies:
   - each kind of valid input;
   - each limit: the last valid value and the first invalid value;
   - each error that the code returns or throws;
   - no partial write after an error, unless the contract allows it.
5. Assert the exact value, error type, error code, or field. A truthy check or a bare "throws" check is not sufficient.
6. Control the time and the random values. Replace network and external calls with test doubles. If the project tests use a real database, follow the project.
7. Do not add a test for the same kind of input and result as an existing test.
8. Run the test command. Then prove each new test as `references/prove.md` says. In a review, do not change code.
9. Report each behavior and its test, the test command and result, the proof of each test, and each case not tested, with the reason.

In a review, give the test, the problem, and the fix for each problem.
