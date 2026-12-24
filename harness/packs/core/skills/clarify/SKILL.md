---
name: clarify
description: Find the gaps in a task request before you write the specs, and ask only the questions that change the result. Use in the step plan.
---

# Clarify

Do not turn an unknown into a fact, or an opinion into a decision.

1. Mark each category `clear`, `partial`, `missing`, or `conflict`:
   - scope, actors, access
   - data, states, volume
   - flows, errors, edge cases, concurrent edits
   - speed, scale, logs
   - security, personal data, law
   - outside systems, formats, limits
   - terms
   - the proof of "done"
2. Look for each answer in `plan.md` §Questions, the chat, the specs, `decisions.md`, then the code. Do not ask a `confirmed` point again. Judge a source by its force and scope, not by the read order:
   - A spec or a decision holds for its scope. Code shows only the current behavior, never a requirement.
   - A chat line is a decision only if the person states it as one. "Maybe later" is not a requirement.
   - Mark `conflict` only if two sources with the same scope and force disagree. Send a `CONFLICT` finding. Do not choose.
3. Ask the person about WHAT: business intent, and choices that need their authority. Decide HOW in the plan, unless it changes a requirement or an architecture boundary.
4. Sort each open item (dev §plan step 4). An item is `critical` if it changes the required result, and the request, rules, and decisions cannot settle it.
5. Ask 5 questions or fewer in one round. For Low risk, ask 3 or fewer. Ask first about the points that others depend on. Ask the remaining `critical` items in the next round. Never settle a `critical` item by an assumption.
6. Ask the questions of one round in one message, in `plan.md` §Questions. For each question, give why it matters, your proposal and its reason, and 2 to 4 options with their effect. Accept a valid answer outside the options. After each answer, remove the questions it settles and add the ones it opens.
7. If the answer is "maybe", ask once with narrower options. If the person cannot decide now, mark it `pending`. Name the owner, the necessary fact or decision, and what closes it. Do not choose for them.
8. Write each answer to `plan.md` §Questions at once, with the exact words, and a status: `confirmed`, `pending`, or `assumed`. Only `confirmed` goes into the spec as `SHALL`. An `assumed` answer goes into the spec with its mark. A temporary answer keeps its limit.
9. Check each category again. Go to the spec only if no `critical` item is `pending`, `assumed`, or `conflict`. Report the open items and their owners.
