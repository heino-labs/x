---
name: jp-test-specification
version: 1.0.0
description: >
  Design integration and system tests the way Japanese clients expect: a test viewpoint list (テスト観点表)
  first, then test cases (テスト仕様書) with one check per case, concrete expected results, ○×△− results,
  evidence (エビデンス), and traceability to requirement or design IDs. Output in the user's language
  (Vietnamese by default) as Markdown tables ready to paste into Excel. Use when writing or reviewing
  a test specification, test viewpoints, 結合テスト, 総合テスト, test cases from a design document,
  or when asked for テスト仕様書 or テスト観点. For unit-test code design, use `unit-test`.
metadata:
  labels: [brse]
  version: '1.0.0'
---

# Test Specification for Japanese Clients (テスト仕様書)

Japanese clients review the test specification before testing starts, and they accept a delivery by reading the executed specification and its evidence. A case that cannot be judged ○ or × by someone other than the author is a defect in the specification.

## Output Language and Format

- Write in the user's language (Vietnamese by default). Japanese terms here are for the writer.
- Output Markdown tables. They paste into Excel column by column. Output CSV when the user asks.
- If the client or project has its own template, follow its columns and order instead of the ones below.

## Test Levels

| Level | Japanese | Focus | Skill |
|---|---|---|---|
| Unit | 単体テスト | Function, class, branch | `unit-test` |
| Integration | 結合テスト | Screen + API + DB together, screen-to-screen flow, interfaces between modules | this skill |
| System | 総合テスト | Business scenarios end-to-end, non-functional (performance, security, compatibility) | this skill |

## Step 1 — Test Viewpoint List (テスト観点表)

Write viewpoints before cases. The client reviews this list to judge coverage.

Columns: `ID | Target (screen / function / IF) | Viewpoint category | Viewpoint | Design reference`

Standard viewpoint categories for business web and mobile systems — check each one for every target and write "N/A" with a reason when it does not apply:

- **Display** — initial values, layout, labels, list sorting, paging, empty list
- **Input validation** — required, max length, character type (full-width / half-width, kana, emoji), format (email, phone, postal code), range and boundary values
- **Operation** — each button and link, double click, browser back, reload during processing
- **Screen flow** — every transition in the design, including error and cancel paths
- **Data update** — insert, update, delete, logical delete, concurrent update (排他制御), transaction rollback
- **Authorization** — each role allowed and denied, direct URL access
- **Error handling** — each message in the message list, external system error, timeout
- **Date and time** — month end, leap year, year end, timezone, date boundary at midnight
- **Output** — CSV, PDF, report content, encoding (Shift-JIS / UTF-8), file name
- **Batch** — normal end, abnormal end, rerun, zero records, large volume
- **Interface** — request and response mapping, error codes, retry
- **Non-functional** (system test) — response time target, concurrent users, supported browsers and devices

## Step 2 — Test Cases (テスト仕様書)

Columns:

`No | Viewpoint ID | Category (L) | Category (M) | Category (S) | Precondition | Steps | Test data | Expected result | Result | Date | Tester | Evidence | Remarks`

Rules:

1. **One case, one check.** A case with two expected results becomes two cases.
2. **Expected result is observable.** Name the exact message, value, screen, or DB record.
   - ✗ "Hoạt động bình thường." ✗ "Hiển thị đúng." ✗ "正常に動作すること"
   - ✓ "Hiển thị lỗi E-012 'Số lượng vượt quá 9.999.' Không đăng ký dữ liệu vào bảng orders."
3. **Steps are numbered, one action each.** "1. Nhập 10000 vào trường Số lượng. 2. Nhấn nút Đăng ký."
4. **Test data is explicit.** Write the value, or the ID of a prepared data set. Never "dữ liệu phù hợp".
5. **Precondition is a state, not an action.** "Đã đăng nhập bằng tài khoản admin01." Actions go in Steps.
6. **Every case traces to a viewpoint**, and every viewpoint to a design item. Report design items with no case.
7. **Evidence** names what must be kept: screenshot, log, DB query result. Japanese clients often require a screenshot for every case — follow the project rule.
8. **Result symbols:** `○` pass, `×` fail (link the bug ID in Remarks), `△` pass with remark, `−` not executed (reason in Remarks). Define them once in a legend.

## Step 3 — Coverage Check

Before handing over, report:

- Design items (screens, fields, messages, transitions, roles) with no viewpoint.
- Viewpoints with no case.
- Total cases per target and per viewpoint category.

## Process

1. Read the design document. List its testable items with their IDs: screens, fields, buttons, messages, transitions, roles, interfaces, batches.
2. Build the viewpoint list (Step 1). Ask the user to review it before writing cases when the scope is large.
3. Write cases (Step 2). Derive boundary values from the design: for max length 50, test 49, 50, 51.
4. Missing design information (limit, message text, role): write `[cần xác nhận: …]` and list it as a question. Never invent an expected value.
5. Run the coverage check (Step 3).

## Example

See `references/example.md`.
