---
name: jp-incident-report
version: 1.0.0
description: >
  Write incident reports (障害報告書) for Japanese clients: first report, follow-up, and final report,
  with なぜなぜ分析 (5 Whys) on both the occurrence cause (発生原因) and the escape cause (流出原因),
  and countermeasures that change a mechanism, not a person's attention. Output in the user's language
  (Vietnamese by default). Use when a production or UAT incident, a bug found by the client, or a
  delivery defect must be reported, or when asked for 障害報告, なぜなぜ分析, 再発防止策, root cause report.
metadata:
  labels: [brse]
  version: '1.0.0'
---

# Incident Report for Japanese Clients (障害報告書)

Japanese clients judge a vendor more by how it reports an incident than by the incident itself. They expect: fast first contact, facts separated from guesses, a root cause that explains why the defect was **made** and why it was **not caught**, and countermeasures that make recurrence structurally impossible.

Write sentences with the `japanese-style-writing` rules when that skill is installed.

## Output Language

Write in the user's language (Vietnamese by default). Japanese terms in this file are for the writer's understanding. Add them to headings only when the user asks.

## Three Reports, Not One

| Report | When | Content |
|---|---|---|
| **First report** (第一報) | As soon as the incident is confirmed — do not wait for the cause | What happened, impact known so far, current status, next report time |
| **Follow-up** (続報) | At the promised time, and whenever status changes | New facts, workaround status, next report time |
| **Final report** (最終報告) | After the root cause and countermeasures are fixed | Full structure below |

A first report with "cause under investigation" is correct. A late report with a complete cause is not.

## Final Report Structure

1. **Summary** — 3 lines max: what happened, impact, current status (resolved / workaround / ongoing).
2. **Apology** — one sentence when the client was affected. No repeated apologies elsewhere.
3. **Timeline** — date time, event, actor. Include detection, first report, workaround, fix, release.
4. **Impact** — affected users, functions, data, period, count. State "unknown" with a date to confirm, not a guess.
5. **Symptom** — what the user saw, with the exact message or value.
6. **Direct cause** — the technical defect (code, config, data, operation).
7. **Root cause analysis** — なぜなぜ分析 on two tracks (below).
8. **Workaround** (暫定対応) — what, who, when, and what risk remains.
9. **Permanent fix** (恒久対応) — what, who, due date, release plan.
10. **Recurrence prevention** (再発防止策) — one measure per root cause, each with owner and due date.
11. **Horizontal check** (横展開) — other screens, modules, or projects with the same pattern, and the result of checking them.
12. **Next steps** — remaining actions and the date of the next report.

## なぜなぜ分析 (5 Whys) Rules

Run the analysis on **two tracks**:

- **Occurrence cause** (発生原因): why was the defect made?
- **Escape cause** (流出原因): why did review and testing not catch it?

The escape track is mandatory. Japanese clients treat "the test missed it" as a separate failure of the process.

For each track:

1. Start from the direct cause. Ask "why?" until the answer is a process, rule, tool, or design that the team can change. Five levels is typical, not fixed.
2. Each answer must be a fact that can be checked. Mark guesses as guesses.
3. Each "why" follows from the one before it. Read the chain backwards with "therefore" — it must still make sense.
4. Never stop at a person: "the developer was careless", "lack of attention", "insufficient checking" are not root causes. Ask why the process allowed one person's mistake to reach the client.
5. One chain can branch. Follow each branch that leads to a different countermeasure.

## Countermeasure Rules

- A countermeasure changes a **mechanism**: a checklist item, a review viewpoint, a test viewpoint, an automated check, a design rule, a template.
- ✗ "Developers will be more careful." ✗ "We will check more thoroughly." ✗ "Strengthen education."
- ✓ "Add 'month-end date' to the test viewpoint list for all date inputs." ✓ "Add a CI check that fails when a migration has no rollback."
- Each countermeasure has an owner, a due date, and a way to verify that it works.
- Map every countermeasure to the root cause it removes. A root cause with no countermeasure, or a countermeasure with no root cause, is an error.

## Process

1. Collect facts from the source: times, symptoms, numbers, actions taken. List what is unknown.
2. Decide which report this is (first / follow-up / final). Use only the sections that report needs.
3. Write the summary last, after the facts are placed, then move it to the top.
4. Missing facts: write `[cần xác nhận: …]`. Never invent a time, count, cause, or owner.
5. Keep every hedge from the source ("có khả năng", "dự kiến"). A suspected cause stays suspected until it is confirmed.
6. Check the result against the checklist below.

## Checklist

- [ ] Summary states current status in the first lines
- [ ] Timeline has exact date and time for each event
- [ ] Impact has numbers or an explicit "unknown, confirm by YYYY/MM/DD"
- [ ] Both occurrence and escape causes analysed
- [ ] No root cause is a person's attention or carefulness
- [ ] Every root cause has a countermeasure, and every countermeasure has owner + due date
- [ ] Horizontal check done or scheduled
- [ ] No invented facts — every gap is marked

## Example

See `references/example.md` for a final report and its なぜなぜ分析.
