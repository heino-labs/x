---
id: PROFILE-MAINTENANCE
kind: profile
version: 0.2.0
status: active
load: on-demand
flows: [dev]
---

# Profile: maintenance

The project changes a system that runs now. Users and data depend on its current behavior.

| Step | Change |
| --- | --- |
| plan | Before you treat the request as new behavior, find the current behavior in the code. Write it in §Impact Q1, with `file:line`. Do not use it as the required behavior. |
| plan | Q1 lists each caller of each changed function. Q6 names the rollback step. |
| plan | A defect fix starts with a test that shows the defect. Keep the public behavior that the request does not change. |
| build | Run the full test suite once before the change. Record the pre-existing failures. |
