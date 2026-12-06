# Page Composition

First read [Visual foundations](./visual-foundations.md) and [Component catalog](./component-catalog.md).
These patterns guide composition. They do not authorize a site-wide or page-specific redesign. Reuse an example component when it exists in the current checkout. When it does not exist, check the actual capability first. Do not move business code to match a document name.
When a design system is selected, add its page composition body per [Adoption rules](./layout-rules.md). The general patterns below do not override the task layout, density and size of the selected design.

- Search: title/input → filter/sort/result count → result list → pagination. The input has an accessible label. On a narrow screen, the toolbar wraps. Prefer reusing the skill card, pagination, empty state and skeleton. Show metadata by information priority. Do not turn all of it into a colored badge. An empty result gives a clear-filter action. A failure gives a retry.
- Detail: title/source/version → install primary action → document, version, file sections. Reuse the install command, copy and Tabs. A long name/command can wrap or scroll inside. Install and draft permission follow the existing business rules. The UI base must not rewrite permission.
- Form: associated Label → Input/Select/Textarea → help or error → primary and secondary actions. Use aria-invalid and aria-describedby for an error. Prevent a duplicate submit and add text while submitting. Keep the input on failure. Explain a permission error separately. Do not present it as an empty result.
- Admin list: page header/primary action → toolbar → Table → Pagination. Local compact suits a high-information-density list. The table scrolls inside. Row actions do not take over the main task. A danger confirmation shows the exact object name, keeps a cancel path and reuses the existing confirmation capability.

A regular page section uses the limited gap-6/8, a field gap-4 and an action gap-2. Adjust when the scenario needs it.
Handle the empty state and the loading state separately. The skeleton caller provides an accessible loading description.
Reuse the existing heading, pagination, copy, confirmation and skeleton. Do not introduce a duplicate composition or an empty abstraction that wraps everything.
