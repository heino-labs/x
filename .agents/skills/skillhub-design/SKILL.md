---
name: skillhub-design
description: Entry point for HT PLUS page, theme and component visual work. Read the layout rules, visual foundations, component rules and the real React API before you change UI.
---

# HT PLUS visual work

1. Read `.trellis/spec/frontend/index.md`.
2. Read `.trellis/spec/frontend/layout-rules.md`.
3. Read the topic files that the task needs: `visual-foundations.md`, `component-guidelines.md`, `page-patterns.md` and `quality-guidelines.md`.
4. Follow `.trellis/spec/workflow/context-reading.md` for bounded reading and resume. The user does not need to invoke this skill.

## Check the real source

- Theme: read `web/src/index.css` and `web/tailwind.config.ts`.
- Components: read `web/src/shared/ui/`, the callers and the tests. Keep controlled state, keyboard behavior, focus and permissions.
- Pages: read the page patterns and the business contracts. Do not infer a business capability from a prototype.

## Check the change

Run the applicable engineering checks and a browser check for the affected path. A read-only review must also read the required text. Do not skip a quality requirement because a test was not run.

Use `python3 scripts/read-context.py check --source <file>` to confirm document delivery. Add each source that the task actually uses. A read-only task does not need a task record. If a source is missing, truncated or changed, read it again. Do not use a directory listing, a hash or a past check result in place of the current full text.
