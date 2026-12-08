# <Feature> Implementation Plan

> Execute this plan with the `executing-plans` skill. Track each step with its checkbox.

- **Goal**: <one sentence>
- **Approach**: <two or three sentences>
- **Technologies**: <languages, frameworks, libraries>
- **Spec**: <path to the spec>

## Global constraints

- <exact value from the spec, one line each>

## Review focus

- <input or condition> → <expected behavior>. Test in Task <N>.

---

## Phase 1: Setup

### Task 1: <component>

- **Story**: <US1, or none>
- **Files**:
  - Create: `path/to/file.ext`
  - Change: `path/to/existing.ext`
  - Test: `path/to/test.ext`
- **Interfaces**:
  - Uses: <exact signatures from earlier tasks>
  - Gives: <exact signatures for later tasks>

- [ ] **Step 1: Write the failing test**

  ```text
  <test name and assertions, with exact values>
  ```

- [ ] **Step 2: Run the test**

  Run: `<command>`
  Expected: FAIL with `<message>`

- [ ] **Step 3: Implement `<signature>` in `path/to/file.ext`**

- [ ] **Step 4: Run the test**

  Run: `<command>`
  Expected: PASS

- [ ] **Step 5: Commit**

  `git commit -m "<type>: <message>"`

## Phase 2: Foundation

<tasks that all user stories need>

## Phase 3: User story 1 (P1)

<tasks>

## Phase N: Polish

<documentation, cleanup, performance>
