# Component Catalog and Selection

This shared catalog maintains the inventory method, maintenance decisions and candidate categories. It does not state that a branch has installed or verified anything.
Record the specific component table, official differences and execution results of the current checkout in the current task. This prevents an internal or old-branch snapshot from propagating with the template.
Before you start component work, check the catalog, component API, callers and tests again.

## Current Checkout Inventory Format

Record at least the following for each component:

| Field | Requirement |
|---|---|
| Checkout identity | origin, worktree, branch, baseline, check date. Keep it only in the task record |
| Local path and purpose | Actual file, import method, base/business composition ownership |
| Public API | Actual exports in source, native attributes, ref, variants, controlled contract. Do not invent official attributes |
| Underlying layer and callers | Native HTML/Radix/own implementation, representative callers and related tests |
| Official reference | Current adaptation source and version. Distinguish a reference from source proof |
| Difference and conclusion | Keep/adjust/add variant/fill a gap as needed. Write the reason and the behavior that must be kept |
| Implementation and verification | Exists, to adapt, checked, not verified. Distinguish source, engineering check and browser evidence |

Common inventory items include Button, Input, Textarea, Label, Card, Table, Select, Dropdown Menu, Dialog and Tabs. The count follows the current files. Do not infer that a file exists from this example list.
Always read the source for Button variants and loading/asChild, the Dialog underlying layer and the Tabs interaction.

For business-independent compositions, investigate page header, empty state, pagination, confirmation, skeleton, copy and notification as they actually exist.
Keep an existing capability when it meets the need. Do not build a second one just because an official component with the same name exists.

## Official Reference and Compatibility

Official component catalog: <https://ui.shadcn.com/docs/components>.
Configuration: <https://ui.shadcn.com/docs/components-json>.
Tailwind migration notes: <https://ui.shadcn.com/docs/tailwind-v4>.
Check the specific component documentation and registry at use time. An example link is not proof of URL availability or compatibility at that time.
Keep the current reasonable customization. Check the generated directory, imports, dependencies and animation plugin item by item. Do not directly copy an incompatible new-stack example.

## Candidates as Needed

| Scenario | Item to investigate | Boundary |
|---|---|---|
| Form composition | Field, Input Group, Native Select | First check the existing Label/Input composition and current stack compatibility |
| Input selection | Combobox, Checkbox, Radio Group, Switch | First check the native control or existing business capability, then decide if a new primitive is needed |
| Display | Badge, Avatar, Separator, Accordion, Collapsible | Do not write a candidate as an installed component that you can import directly |
| Data table | Data Table | A composition approach. Prefer the existing Table/pagination. Define sort and filter by business need |
| Navigation | Breadcrumb, Navigation Menu, Sidebar, Command | Follow the router and the existing navigation. Add only when a gap holds |
| Overlay | Alert Dialog, Popover, Tooltip, Sheet, Drawer | Actually verify focus, Portal and underlying compatibility |
| Feedback | Alert, Spinner, Progress | When existing text/icon/notification can meet the need, do not build a second system |
| Special need | Calendar, Date Picker, Chart, Resizable, Scroll Area | Check dependencies only when a real need holds. Do not install a large toolchain by default |

The list is an investigation entry. It does not mean the corresponding version, documentation, registry or dependency is verified in the current task.
