---
name: jp-quality-report
version: 1.0.0
description: >
  Write quality reports (品質報告書) for Japanese clients at the end of a test phase: execution results,
  test density and bug density against agreed targets, bug convergence, bug analysis by cause, phase,
  and function, and a clear quality judgement with reasons. Output in the user's language (Vietnamese
  by default). Use when closing 単体 / 結合 / 総合 testing, preparing a delivery or acceptance report,
  or when asked for 品質報告, テスト密度, バグ密度, bug analysis, quality evaluation.
metadata:
  labels: [brse]
  version: '1.0.0'
---

# Quality Report for Japanese Clients (品質報告書)

Japanese clients do not accept "all tests passed" as evidence of quality. They expect the vendor to measure the test effort and the bug yield against targets, explain every value outside its range, and state a judgement it can defend.

Write sentences with the `japanese-style-writing` rules when that skill is installed.

## Output Language

Write in the user's language (Vietnamese by default). Japanese terms are for the writer.

## Metrics

Always state the **size unit** next to every density. Densities measured with different units cannot be compared.

| Metric | Formula | Meaning |
|---|---|---|
| Test density (テスト密度) | test cases ÷ size | Was enough testing done? |
| Bug density (バグ密度) | bugs found ÷ size | How many defects did testing find for this size? |
| Execution rate | executed cases ÷ planned cases | Was the plan completed? |
| Pass rate | ○ cases ÷ executed cases | |
| Open bugs | bugs not closed at report date | Is anything still unresolved? |

Size unit — use the one the project agreed: KLOC (new + modified lines), function points, or number of screens / functions. Write it, e.g. "per KLOC (new + modified, excluding comments)".

### Targets

- Use the targets from the contract, the client, or the company quality standard. Name the source.
- **Never invent a benchmark.** If no target exists, write `[cần xác nhận: chỉ tiêu]` and judge only from convergence and bug analysis.
- A target is a range (lower and upper limit). A value **below** the lower bug-density limit is also a finding: testing may have been too weak to find bugs.

### Reading the values

| Test density | Bug density | Typical interpretation — confirm with bug analysis |
|---|---|---|
| In range | In range | Normal |
| In range | Above range | Product quality may be low in some area. Find where the bugs cluster. |
| In range | Below range | Tests may be weak, or the product is good. Check test viewpoints. |
| Below range | Any | Testing is insufficient. Add tests before judging quality. |
| Above range | Below range | Many tests found few bugs — likely good, unless tests are shallow. |

## Bug Convergence

Plot or tabulate cumulative bugs found per day (or per test cycle). Describe the shape in words:

- **Converged**: the cumulative curve flattens — few or no new bugs in the last N days of testing while execution continued. State N and the count.
- **Not converged**: bugs keep appearing at a steady or rising rate. Quality cannot be judged good.

## Bug Analysis

Classify every bug on each axis and count:

- **Cause**: specification gap, design error, implementation error, test environment / data, specification change, not a bug.
- **Injected phase** (混入工程): requirements, basic design, detail design, implementation.
- **Detected phase** (検出工程): review, unit test, integration test, system test, client.
- **Function or screen**: find clusters. A function with far more bugs than others needs an explanation and extra tests.
- **Severity**: the project's scale (e.g. critical / major / minor).

Bugs injected in an early phase but detected late mean that phase's review missed them — say which review and what changes.

## Report Structure

1. **Conclusion** — quality judgement first: "Đạt", "Đạt có điều kiện" (list the conditions), or "Chưa đạt" (list what is missing). One to three sentences with the main reasons.
2. **Scope** — test level, target functions, period, build or version, environment.
3. **Execution results** — planned, executed, ○, ×, △, −, execution rate, pass rate.
4. **Metrics** — size with unit, test density, bug density, each with target range and source, and in-range / out-of-range.
5. **Bug convergence** — data and the description above.
6. **Bug analysis** — counts per axis, clusters, and findings.
7. **Evaluation** — for each out-of-range value or cluster: analysis, action taken (e.g. additional tests), and the result of that action.
8. **Open issues** — open bugs and unexecuted cases with reason, owner, and due date.

## Process

1. Collect data: planned and executed cases, results, bug list with classification, size measurement.
2. Calculate metrics. Show the formula and the inputs, not only the result.
3. Compare with targets. Mark missing targets as `[cần xác nhận]`.
4. Analyse convergence and bug distribution.
5. For every abnormal value, write the analysis and the action. "No problem" needs a reason.
6. Write the conclusion last, then move it to the top.
7. Never round a judgement up: if there are open critical bugs or unexecuted cases, the conclusion cannot be "Đạt" without conditions.

## Example

See `references/example.md`.
