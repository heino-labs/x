---
name: solution-design
description: Fit the solution of a task to the current architecture: placement, reuse, lenses, over-design. Use in the step plan, after clarify.
---

# Solution design

Fit the task to the system. The lenses hold the questions. This skill sets the order and the proof.

1. **Place it.** From `code-map.md` §System and §<area>, checked against the code, name the module and layer that own the rule.
2. **Find what exists:** the same rule, a similar function, a shared library. Give `path:line` and the symbol.
3. **Reuse, extend, or new.** Reuse if it meets the scenarios. Extend only if, for each caller, these stay the same: contract, side effects, transaction, call order, speed. Prove it with the callers and their tests, else it is `unverified`. Else write new code.
4. **Each selected lens:** `design` (algorithm, states, calculations), `concurrency` (failure, retry), `load`, `data-change` (migration, rollback). Skip the others.
5. **Code design.**
   - Add an abstraction only for a reason true today: two variants, an outside system, a layer that a project rule names, or a test that must replace the part.
   - Share code only if it holds the same rule and must change together. Name its owner.
   - Follow the patterns of the area, or give the reason.
6. **Dependencies.** Shared code that uses a feature, or a cycle, is a defect. Run the architecture check of the project, if any.
7. **Over-design.** Remove each new class, interface, or layer without a reason from step 5.

Write each choice in `plan.md` §Decisions, and its test in §Checks. Write a rejected option only if more options are valid. Put only detail that a row cannot hold in `design.md`, under the row ID. Do not repeat the row.

A task does not change the architecture. If it blocks a scenario, ask (`critical`). If it is only weak, write it in `mr.md` §Proposals. In the code map, correct a wrong fact, not the structure.
