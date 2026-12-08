# Modes

## Expose assumptions (Socratic questions)

1. List the assumptions: about users, scale, team, cost, time, technology, and the market.
2. For each assumption, ask: what makes it true? What happens if it is false? Who confirmed it?
3. Mark each assumption as verified, reasonable, or unverified.

Output:

| Assumption | Status | If false | How to check |
|---|---|---|---|

## Argue the other side (dialectic)

1. Write the thesis in its strongest form.
2. Build the strongest antithesis. Look at these sources:
   - The opposite trade-off.
   - A hidden cost.
   - An alternative that solves the same problem.
   - A precedent from a similar situation.
   - A stakeholder that the thesis does not serve.
   - "Do nothing".
3. Show where the two positions really conflict.
4. Propose a synthesis. Patterns:
   - Conditional: "Do A if X. Do B if Y."
   - Scope split: "A for this part, B for that part."
   - Time-based: "A now, B later, when Z is true."
   - Risk mitigation: "A, with a specific protection against the main risk of A."

Do not write "do both" without a resolution of the conflict. Do not write "it depends" without the conditions.

## Find failure modes (pre-mortem)

1. Assume that the plan failed after a specific time.
2. Write three to five failure stories. Each story has a cause, a sequence of events, and a result.
3. For each story, follow the second-order effects: what happens next because of the failure?
4. For each story, give an early warning signal and a prevention.

Output:

| Failure | Cause | Early signal | Prevention |
|---|---|---|---|

## Attack it (red team)

1. Define adversary roles: an external attacker, a malicious insider, a careless user, a competitor, a regulator.
2. For each role, write the goal, the capabilities, and the attack path.
3. Rate the likelihood and the impact.
4. Give a defense for each high-risk path.

## Test the evidence

1. Extract the claims, explicit and implicit.
2. For each claim, write what result would disprove it, and how to test it.
3. Grade the evidence:

   | Grade | Description |
   |---|---|
   | Strong | Measured in this context, repeatable |
   | Moderate | Measured in a similar context |
   | Weak | Anecdote, vendor benchmark, one case |
   | None | Opinion or assumption |

4. Find other explanations for the same evidence.
5. Give a verdict: the claims that are supported, and the tests that are necessary.

Warning signs:

- A claim that cannot be disproved: "this will improve things".
- Survivorship: "successful companies use X".
- Metrics selected to support the claim.
- Vendor benchmarks.
- "Google does it."
- "It worked at my last company."

## Reasoning patterns to check

Name one or two patterns at most. Describe the pattern first. The name is optional.

| Pattern | Sign | Counter-measure |
|---|---|---|
| Confirmation bias | Only supporting evidence is collected | Look for evidence against the position |
| Sunk cost | "We already invested a lot" | Decide only on future costs and benefits |
| Planning fallacy | Optimistic time and cost estimates | Compare with real past projects |
| Overconfidence | No range or uncertainty in estimates | Give a range and a confidence level |
| Anchoring | The first number controls the discussion | Make an independent estimate |
| Authority bias | "An expert or a large company does it" | Check if their constraints are the same |
| Status quo bias | Change is rejected without analysis | Evaluate "do nothing" as an option with costs |
| Groupthink | No disagreement in the team | Ask each person for objections separately |
