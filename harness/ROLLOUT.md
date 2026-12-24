---
id: ROLLOUT
kind: meta
version: 1.0.0
status: active
load: never-at-runtime
---

# Company rollout

How a company starts to use AI coding tools with this harness. For the sponsor, the harness owner, and the team leads.
`install.md` tells how to install the harness in one project. This file tells who decides, in which order, and when to stop.

The numbers in this file are start values. Change them after the first pilot.

## 1. Before the pilot

The company answers these questions on one page and sends the page to each developer. If a rule is not clear, some people avoid the tools and other people take risks.

| Question | The answer must say |
| --- | --- |
| Which tools? | The approved tools, plans, and accounts. Use company accounts. The data terms of a personal account can be different. |
| Which customers? | The projects whose contract permits AI tools. If the contract does not say, ask the customer first. |
| Which data? | What never goes into a tool: secrets, personal data, production data, and what a contract forbids. |
| Who is responsible? | The developer who opens the merge request owns the code, whoever wrote it. |
| Who can help? | One channel for questions, and the name of the harness owner. |

### Roles

One person can hold more than one role. The harness owner and the security contact are two people.

| Role | Does |
| --- | --- |
| Sponsor | Selects the targets. Gives people time. Decides at the end of each stage. |
| Harness owner | Owns the harness, its settings, and its releases. Collects problems and removes rules that do not help. |
| Security contact | Approves the data rules, the floors, and each outside skill. |
| Team lead | Owns `project.json`, the floors, and the CI of the project. |
| Champion | A developer of the pilot who helps the next team. |

## 2. Stages

Do not start a stage before the exit condition of the stage before it is true.

| Stage | Scope | Do | Exit condition |
| --- | --- | --- | --- |
| 0 Prepare | One project | Write the page of §1. Measure the baseline (§3). Set up the project (§2.1). | Each line of §2.1 is true. |
| 1 Pilot | One team, 4 to 6 weeks | Do real tasks. Talk about problems for 30 minutes each week. | The speed target is met, and the quality is not worse than the baseline. |
| 2 Expand | Two or three teams | A champion helps each new team. Move what two projects share into a pack. | The new teams get the same result without daily help from the harness owner. |
| 3 Operate | Each team that wants it | Do the upkeep of §5. | — |

For the pilot, select a project with active work, a team lead who wants it, and tests that run. Do not start with the oldest or the most fragile system.

### 2.1 A project is ready

- One command runs the build, and one command runs the tests. The result is an exit code.
- The merge request runs the checks, and the code host blocks a merge if a check fails (`install.md` §5).
- `AGENTS.md` is short. It has only the facts that the agent cannot see in the code, and pointers to more detail.
- The floors name the paths where an error is expensive, such as auth, payment, and migrations.
- `doctor` shows no failure, and the smoke test passes (`install.md` §6).

If a line is not true, correct that first. An AI tool makes a good process faster, and it also makes a bad process fail faster.

### 2.2 Teach on real work

- Start with one session of two hours. Each developer completes one Op and one Task in the real project.
- Show one good plan and one bad plan from the project.
- Teach people to give work to the tool in this order:

| The agent does | The person reviews | The person keeps |
| --- | --- | --- |
| The first draft of code, tests, documents, and analysis | The plan, the tests, and the parts with risk | The requirement, the architecture, the priority, and the decision to merge |

## 3. Measure

Do not use the opinion of people about their speed as proof. The feeling and the clock can disagree.

Select one number for speed and one for quality before the pilot. Take the baseline from the last one to three months.

| Number | Measure | Source |
| --- | --- | --- |
| Speed | The median time from "ready to build" to "merged" | Tracker, code host |
| Quality | Reverted merge requests divided by merged merge requests | Code host |
| Quality, second | Defects that a tester or a customer found after the merge | Tracker |
| Cost | The cost of the tools divided by merged merge requests | The usage report of each tool |
| Wait | The median time from "ready for review" to "approved" | Code host |

- Example of a target: "In 30 days, the median goes from 10 days to 7 days, and the revert rate does not increase."
- If speed increases and quality decreases, the target is not met.
- Do not use lines of code, the share of AI code, or the number of prompts as a target.
- Do not compare people. Measure the team.
- `trail.jsonl` stays on the machine of the developer. Use it to study one task, not to measure the company.

### 3.1 Is the harness worth its cost?

Do this in the pilot, and again after a large change of the harness:

1. Select 10 real tasks of the same kind and risk, with no floor path. Do this before `mindforge-policy` is a required job.
2. Do 5 with the harness. Do 5 in a clone without the harness files, with only the tool, `AGENTS.md`, and the project checks. Decide by chance, not by choice.
3. Write down the cost, the time, the number of times that a person had to correct the agent, and the defects found in review.
4. Compare. Ten tasks show a direction, not a proof.

If the harness finds no more defects and costs more, keep only G1, the floors, and `mf ci`.
A project cannot remove a `fixed` step. The harness owner removes it in a new release.

## 4. Find the next bottleneck

Faster code moves the wait to another place, often to review or to CI. After each stage, look at the longest wait and correct only that one.

| The longest wait | First action |
| --- | --- |
| Requirements | Ask the open questions in the plan, on one screen. Give the answers an owner. |
| Review | Make changes smaller. Let an agent review first. Give the time of people to floors and High risk. |
| CI | Run the fast checks first. Run only the tests of the changed part on a merge request. |
| Rework | Read the returns of the last tasks. Put the missing fact in `AGENTS.md`, or add a check. |

Remove an approval only after a check does its work and the numbers of §3 stay good. The harness owner and the team lead decide together.

## 5. Upkeep

| When | Do |
| --- | --- |
| The same mistake occurs two times | Add a check: a lint rule, a test, or a floor. Add text only if no check is possible. |
| Each month | Look at the numbers of §3. Tell the teams what changed and why. |
| Every 3 to 6 months, and after a large new model | Read each rule, skill, and lens. If its removal changes no result, remove it. |
| A tool adds a capability that the harness also has | Use the one of the tool. Remove the one of the harness. |

## 6. When to stop

Stop the stage and tell the sponsor if one of these is true:

- A secret or customer data went to a place that the page of §1 does not permit.
- The quality is worse than the baseline for two months in sequence.
- People go around the gates each week. Find the reason before you add a rule.
- The pilot ends and no person can show the numbers of §3.
