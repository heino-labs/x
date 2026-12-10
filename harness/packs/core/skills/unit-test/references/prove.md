# Prove a unit test

A test is proved if it fails when its behavior breaks.

- Use the mutation tool of the project on the changed code, if it exists.
- Else record `git diff`. Break the behavior only in lines of the change under test. Restore them, and run the tests. `git diff` must match the record.
- Each new test must be shown to detect a relevant break of its behavior.
- If a break is not safe, report the test as `not proved`, with the reason.

In a review, do not change code. Find each test that cannot fail if its behavior breaks.
