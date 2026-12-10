---
id: PROFILE-MIGRATION
kind: profile
version: 0.2.0
status: active
load: on-demand
flows: [dev]
---

# Profile: migration

The project moves a system to a new language, framework, or platform. The old system is the reference for behavior.

| Step | Change |
| --- | --- |
| plan | After you map the spec to the code, read the behavior of the old system for the scope. List its inputs, outputs, rules, and error cases with `file:line` in the old code. |
| plan | A behavior of the old system that the spec does not name is an open item. Ask whether to keep it. |
| plan | Add the lens `stack` for the target platform. |
| plan | Add one test for each old behavior in scope. The test compares the new system with the old result: the same input gives the same output. |
| plan | A planned change of behavior needs the words of the person in `plan.md` §Questions. |
| build | Run the comparison test of each old behavior in scope. |
