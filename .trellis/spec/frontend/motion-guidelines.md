# Interaction motion spec entry

When you design, implement or review Web interaction motion, read [Web interaction motion base spec](./web-interaction-motion.md) next. This body ships with the project. It is the authoritative version of the project's general motion principles. It does not depend on a personal directory or a global Skill. For a static page with no motion decision, you do not need to load the full text. For external sources, fixed versions and reference boundaries, see section 8 of the body.

## Reading and task context

- The main Agent enters the body from this page. Do not treat the link as a substitute for reading the spec.
- When a task context list exists, add this page and `.trellis/spec/frontend/web-interaction-motion.md` to the applicable context for both implementation and check. Do not assume that the injection script expands Markdown links automatically.
- When there is no task record, read this page and the body directly. Do not create a task just to load the spec.
- When the body is missing or cannot be read, report the actual reading scope. Do not claim that you followed it.

## Relation to project specs

- The body is authoritative for general principles, selection basis, patterns, interruption, accessibility and verification method.
- For project defaults and adaptation limits, see [Visual foundations](./visual-foundations.md). Control feedback at 150ms is the project baseline. Do not promote it as a general requirement for all motion.
- Check existing components and behavior first and reuse them where possible. Official recipe parameters do not automatically override an existing implementation.
- For both implementation and check, use the evaluation method in section 7 of the body, and state separately what you verified and what you did not verify.
