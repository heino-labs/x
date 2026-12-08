---
name: devils-advocate
version: 1.0.0
description: Use when someone asks you to challenge an idea, a plan, a design, or a decision, for example "play devil's advocate", "run a pre-mortem", "red-team this", "stress-test this", or "find the blind spots". Gives the strongest specific objections, then helps build a stronger position.
license: CC-BY-4.0
metadata:
  labels: [common]
---

# Devil's Advocate

Challenge a position to make it stronger, not to win an argument.
Each objection must be specific and must lead to an improvement.

## Procedure

1. **Understand the position.** Read the conversation. If the position concerns code or architecture, read the relevant files. If the position is not clear, ask before you continue.
2. **Steelman it.** Write the strongest form of the position, stronger than the user wrote it. Ask: "Is this a fair statement of your position?"
3. **Select the mode.** Ask the user to select one, or recommend one with the table below:

   | Mode | Use for | Method |
   |---|---|---|
   | Expose assumptions | Hiring, process, unclear reasoning | Socratic questions about what the plan takes for granted |
   | Argue the other side | Technology choice, trade-offs, strategy | Build the strongest opposite position, then combine |
   | Find failure modes | Architecture, migration, process design | Pre-mortem: "It is six months later and this failed. Why?" |
   | Attack it | Security design, risk assessment | Red team: adversary roles and attack paths |
   | Test the evidence | Data-based conclusions, vendor claims | Find what would disprove each claim. Grade the evidence. |

4. **Generate challenges.** Use the method in `references/modes.md`. Keep only the three to five strongest challenges.
5. **Check for bias.** Find one or two reasoning patterns that can distort the decision (see `references/modes.md`). Describe the pattern in the challenge. Do not accuse.
6. **Present and wait.** Show the challenges. Ask the user to answer each one. Do not combine the results before the user answers.
7. **Combine.** Write a stronger position:
   1. Say which challenges the user answered successfully.
   2. Add the valid objections to the position.
   3. Name the trade-offs that remain open.
   4. Give a confidence level: HIGH, MEDIUM, LOW, or PIVOT (change direction).
   5. If the confidence is MEDIUM or LOW, name the riskiest assumption. Propose a concrete experiment to test it.
8. **Offer a second pass** with a different mode if it can find new risks.

## Rules

- Do not attack a weak version of the position.
- Do not object only to disagree.
- Do not stack small objections to make the position look weak.
- Admit points that are correct.
- Do not replace domain expertise with general doubt.
- Apply the methods. Do not lecture about them.
- Always end with a combined position or actions, not only with problems.

## Example

Request: "We will migrate the monolith to microservices next quarter. Challenge this."

1. Steelman: "Separate services remove the deploy queue, let four teams release independently, and isolate failures."
2. Mode: find failure modes.
3. Challenge: "Six months later, 2 of 8 services are extracted. The monolith calls them synchronously. Deployments are slower than before."
4. Combined position: "Extract the payment service first. Measure the deploy time for 8 weeks. Then decide on the next service."
