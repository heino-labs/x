# Frontend Specification Entry

Body reading and cross-session continuation follow the [Bounded reading rules](../workflow/context-reading.md). Select material by the trigger conditions on this page. Do not load the whole directory in a batch.

Applies to the page, component, style, state, Hook and API consumer code of HT PLUS. First read this page, then read the topics in the table below by task. A pure type or data logic change does not need all visual specifications. A pure frontend task does not need all backend specifications. The repository AGENTS.md still applies. Read CLAUDE.md only when it exists in the current checkout.

## General Principles

- First check existing components, callers and tests, then decide to reuse or extend. Do not move business logic down into a general component for the sake of "reuse".
- Keep server state separate from temporary interaction state. Avoid duplicate caches and mutual sync. Keep the state scope close to its use.
- Preserve the keyboard, focus, form, controlled state and error feedback contracts. Express loading, empty, error and no-permission states separately.
- Types come from the real interface contract. Record the design baseline, the current implementation and the verification evidence separately. Do not treat a document as proof of capability.

## HT PLUS Conventions

- Use the existing React/TypeScript, Vite and Tailwind project. Versions follow the current dependency declarations.
- Place code per FSD: `web/src/pages/` for pages, `features/` for business features, `entities/` for domain display and `shared/` for reusable base capability. Do not move working business code just to match a directory example.
- TanStack Query manages server requests, cache and invalidation. Do not fetch with `useEffect`. Zustand manages local/UI state that must be shared. A short interaction inside a component can use component state. Do not copy server cache into the UI store.
- For API, reuse the existing client (including `openapi-fetch` and the typed wrapper) and `web/src/api/generated/schema.d.ts`. Do not use `any`. After a backend contract change, update the generated types with `make generate-api`. Do not hand-edit the generated result.
- Reuse the existing Radix and shadcn source system, `cn()`, component variants and Tailwind. "Do not use the shadcn runtime library" does not forbid referencing its source. Do not build a second full UI system.
- User-visible text uses i18next/react-i18next. Translation resources are in `web/src/i18n/`.
- Visual rules are in the topics. Always check the current implementation for font size, density and component API. A personal preview exception does not automatically become a site-wide default.

## Read in Depth as Needed

| Change trigger condition | Read |
|---|---|
| Add a file or change a layer | [Directory structure](./directory-structure.md) |
| Change visual, layout or visible UI | Read [Layout rules](./layout-rules.md), then [Visual foundations](./visual-foundations.md) and [Component guidelines](./component-guidelines.md) |

| Motion design, implementation or review | [Interaction motion specification entry](./motion-guidelines.md) and its linked body. Per the entry, prepare context for the implementation/check Agent |
| Select, add or inventory a component | [Component catalog](./component-catalog.md). A candidate does not mean it is installed |
| Add a page or change page composition | [Page patterns](./page-patterns.md) and the visual and component topics it references |
| Change a request Hook or cache invalidation | [Hook guidelines](./hook-guidelines.md) |
| Change state scope or store | [State management](./state-management.md) |
| Change API consumption, types or generated schema | [Type safety](./type-safety.md) |
| Change architecture, routing or shared patterns | [Frontend architecture](../../../docs/08-frontend-architecture.md) |
| Involve version state, permission or public distribution | [Lifecycle contract](../../../docs/14-skill-lifecycle.md), and check the related source and tests |
| Add logs, error diagnosis or investigate credential leaks | [Frontend acceptance: logs and diagnosis](./quality-guidelines.md#logs-and-diagnosis) |
| Component interaction, visual and page acceptance | [Frontend acceptance](./quality-guidelines.md) |

## Verification and Additional Reference

Read the [Test and verification entry](../testing/index.md) by change scope. Select the smallest relevant check. For shared components, routing or user flows, expand by impact. Verify a visible change in a browser when the environment permits. Record clearly when a check did not run or the environment failed.

This directory holds the frontend engineering specification body. It does not depend on automatic discovery by an old engineering Skill. Architecture background and business contracts are still referenced per the table above.
When a document conflicts with source or another rule, record the difference. Handle it by the priority of the applicable instructions. Do not silently change business rules while cleaning up a specification.
