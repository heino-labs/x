# Component Reuse and Customization

First read [Visual foundations](./visual-foundations.md), then read [Component catalog](./component-catalog.md) as needed.
Read the AGENTS/CLAUDE that apply to the current checkout, the [Frontend entry](./index.md), architecture documents, source and tests. Do not claim to have read a file that does not exist. When engineering dependencies or APIs differ between checkouts, check first. Do not inherit the implementation state of another worktree.

Use the shadcn/ui source system. Keep React 19, Tailwind 3 and the existing Radix.
"Do not use the shadcn runtime library" does not forbid referencing the official source. Do not install a second full UI package.
The official shadcn Skill provides API/CLI usage. The project specification provides the design and compatibility boundaries.
Read the actual component rules per [Theme and component basis](./layout-rules.md). When the user provides an external design target, add its full contract.
The contract defines the target appearance. The source defines the actual API. A new tier or behavior must state its impact scope. Do not infer existing capability from an HTML prototype.

## Selection and Placement

Selection order: existing shared/ui, shared/components, business component → compatible official source → layout composition → necessary shared variant or implementation change. Reuse Lucide for icons. Use the existing cn for merging. Use i18n for text.

| Need | Placement |
|---|---|
| One-off width, arrangement, responsive | Call-site className |
| Semantic appearance or size reused in many places | Check the existing variants, then extend the base component variants |
| Default style, focus, keyboard for all controls | shared/ui implementation. Check direct and indirect callers |
| Site-wide font, theme, density | CSS variables and Tailwind mapping |
| Install panel, skill card, business permission | The original business directory. Do not put it in a base component |

Example: a single page `className="w-full sm:w-auto"` is reasonable.
Example: rewriting the full button color and focus scheme on every page breaks consistency. Use the existing variants.
Do not move a working business component to another FSD layer for a documentation tree.

## Official Component Adaptation

In the current web project, check the actual CLI version and help, then run info and a dry-run of a representative component.
Write the installed version, command, path, dependency forecast and execution result into the task record. Do not fix them as a permanent template version.
Check components/ui/utils/lib/hooks and the TypeScript and Vite aliases. Do not create a second ui directory.
Check each Tailwind 3 compatible source item. Changing the components.json style is not the same as migrating existing components.
Do not run an indiscriminate init, a batch add or an overwrite of customized source. A candidate component does not mean you must add a dependency.

## Component Contract

Preserve native attributes, events, ref, controlled/uncontrolled state, className/style, label, aria, form semantics, Portal, scrolling and focus. Check the actual API first. Do not treat an official or other-worktree attribute as locally available.
Even when a local Dialog/Tabs looks similar, do not claim full equivalence to Radix.

The Tab entry, arrow keys, Home/End and disabled item handling of Tabs are part of basic component usability.
When enabled items exist and no valid item is selected, keep the enabled keyboard entry. A restored entry must not automatically select an item or trigger a business callback. When all items are disabled, there is no operable entry. Controlled values and dynamic removal/disable need behavior verification.
This does not require a site-wide shortcut feature.

For an overlay, verify Escape, the Tab scope, focus return and a nested Portal. For a form, verify the label, error association and submit semantics.
For detailed checks and evidence rules, see [Acceptance guidelines](./quality-guidelines.md).
