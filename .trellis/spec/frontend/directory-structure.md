# Frontend directory and dependency ownership

This applies to new files, component splits, moving logic and import changes. For the architecture background, see [Frontend architecture](../../../docs/08-frontend-architecture.md).

| Location | Responsibility |
|---|---|
| `web/src/app/` | Application entry, routing, Providers and the overall layout |
| `web/src/pages/` | Route-level pages and page composition |
| `web/src/features/` | Business features and their interactions and hooks |
| `web/src/entities/` | Domain object display |
| `web/src/shared/` | Cross-feature base components, utilities and shared capabilities |
| `web/src/api/` | Request boundary, API type adaptation; generated holds the generated result |
| `web/src/i18n/` | Internationalization configuration and translation resources |

Choose the lowest suitable layer that can carry the meaning. Do not push all logic down into shared. Keep page-specific permissions, navigation and publishing flows in the business directory. Component sharing depends on responsibility and reason to change, not on how often it appears. The distribution of existing shared business hooks does not mean new features must keep concentrating in one file. Do not move working code just to match the example tree.

When you move code, check direct imports, aliases, barrel/re-export, string paths, tests and callers. Reuse base capabilities in [Component guidelines](./component-guidelines.md) first. Do not rewrite business rules to fit a generic component API. Read the stack and versions from [dependency declarations](../../../web/package.json). Do not keep a feature or dependency list in the spec, because it goes stale.

## Verification and anchors

Check that routes can locate pages, that old imports still resolve, and that shared modules gain no new unneeded page dependencies. For the method, see [Frontend testing](../testing/frontend-testing.md). Examples: [application wiring](../../../web/src/app/providers.tsx), [business hook compatible export](../../../web/src/features/skill/use-search-skills.ts) and its [export test](../../../web/src/features/skill/use-search-skills.test.ts). An export test proves only that the path is valid. It does not prove request behavior.
