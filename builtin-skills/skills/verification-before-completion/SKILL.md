---
name: verification-before-completion
version: 1.0.0
description: Use before you say that work is complete, fixed, or passing, and before you commit, push, or open a pull request. Requires a fresh run of the verification command and its output as evidence for each claim.
license: MIT
metadata:
  labels: [common, qa]
---

# Verification Before Completion

Give evidence before you make a claim.
If you did not run the command in this message, you cannot say that it passes.

## Gate

Before you report a status:

1. Find the command that proves the claim.
2. Run the full command now.
3. Read all the output. Check the exit code. Count the failures.
4. If the output proves the claim, state the claim with the evidence.
5. If the output does not prove the claim, state the real status with the evidence.

## Evidence for each claim

| Claim | Necessary evidence | Not sufficient |
|---|---|---|
| Tests pass | Test output with 0 failures | An earlier run. "It should pass." |
| Lint is clean | Linter output with 0 errors | A check on part of the code |
| Build succeeds | Build command with exit code 0 | A clean lint |
| Bug is fixed | A test of the original symptom passes | The code changed |
| Regression test works | The test fails without the fix and passes with it | The test passes once |
| Agent completed a task | The diff shows the changes | The report of the agent |
| Requirements are met | A check of each requirement, one by one | The tests pass |

## Regression test check

1. Run the new test with the fix. It must pass.
2. Remove the fix. Run the test. It must fail.
3. Put the fix back. Run the test. It must pass.

## Stop signals

Stop and run the verification if you are about to:

- Use the words "should", "probably", or "seems" about a result.
- Write "Done", "Fixed", or "Perfect" before you have evidence.
- Commit, push, or open a pull request.
- Trust the success report of another agent.
- Start the next task.

## Report format

- Good: "`npm test`: 34 of 34 tests pass."
- Good: "`mvn verify` fails: 2 failures in `OrderServiceTest`. Output: …"
- Bad: "Tests should pass now."
- Bad: "Looks correct."
