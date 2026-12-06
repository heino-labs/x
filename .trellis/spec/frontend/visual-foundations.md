# HT PLUS Visual Foundations

Applies to UI work that uses React 19, Tailwind 3 and the existing Radix and shadcn source system.
For theme and component basis, see [Adoption rules](./layout-rules.md). Use the repository specifications and the existing theme by default.
When the user provides and selects other design resources, add their actual contract and record the differences.
This is not a statement of implementation for all branches. Before you start a change, check the current source, callers and tests.
Record existing capability, differences and verification results in the current task.

The engineering source of visual variables is `web/src/index.css`. The mapping is `web/tailwind.config.ts`. The component API and actual defaults follow the current checkout source. Rules do not replace source and do not authorize a site-wide redesign.

| Dimension | Default and allowed variation | Usage boundary |
|---|---|---|
| Page, surface, overlay | background/card/popover paired with their foreground | Black, white and gray are the main tones. Avoid hard-coded white on a page, because it breaks dark mode |
| Primary action | primary stays near-black/near-white. Secondary actions use outline/ghost | Use blue only for limited interaction emphasis. Do not turn all buttons and cards blue by default |
| State | info/success/warning/destructive paired with foreground | Also provide text or an icon. Do not express a state by color alone. First check that the variable exists |
| Body and heading | Self-hosted Inter 400/500/600/700. Chinese system sans fallback | CSS and Tailwind fonts share one source. Check the actually loaded resources. Do not assume an unavailable weight works |
| Code and brand | Self-hosted JetBrains Mono. Existing brand fonts only in brand scenarios | Do not use a brand font for body text. Do not add a runtime remote font request |
| Font size | Page title 30/36px, section 20/28px, card 18/28px. Body 16/24 or 14/20px. Helper 12/16px | Use the limited scale. A long title can wrap. Adjust when the scenario needs it. Do not solve crowding by shrinking text |
| Font weight | Body 400, form/subheading 500, main heading 600, a few 700 | Match the loaded font weights. Record Chinese platform differences in the visual check |
| Spacing | Internal 8/12px, field 16px, group 24px, page section 32px | Use gap-2/3/4/6/8. Explain an exception by the layout scenario. Do not add a variable that nobody uses |
| Density | regular control 36px/cell 12px/card 20px. compact 32px/8px/16px | Design baseline. Container data-density=regular/compact. Before use, confirm that the variable and the component are implemented |
| Size exception | sm, lg, icon follow the current API. Textarea does not shrink with single-line controls | compact keeps the default text readable. On touch screens, use a regular or larger operation area as needed |
| Radius | sm=8px, md/lg=10px, xl=14px, 2xl=18px. A tag can be full | Reuse --radius and the existing mapping. A document must not claim that md/lg with the same value differ |
| Border and shadow | Border for grouping, light shadow on a surface, stronger shadow on a higher-level overlay | Do not add a heavy shadow to every nested container. Check whether a className/style override actually takes effect |
| Motion | The default 150ms control feedback is the project baseline. A justified scenario can adjust it. Do not add unnecessary decoration | For motion, read the [Interaction motion specification entry](./motion-guidelines.md) and its body. Verify reduced motion and interaction behavior per the general specification |
| Responsive | Page padding about 16px on mobile/32px on desktop. The toolbar wraps. A table scrolls inside | Long unbroken content can wrap. An overlay does not exceed the viewport. The page must not overflow horizontally |
| Theme, focus and error | Light and dark states are paired. Visible focus. aria-invalid is linked to error text | Do not remove the focus indicator. An error must not only change the border color |

Correct: set `data-density="compact"` on an admin table container where the density implementation exists.
Wrong: give each button an arbitrary height, and shrink the default body to 10px.
Correct: the success color is paired with the text "Published". Wrong: express a review result with only a green dot.

## Density and Local Customization

The header and data cell horizontal padding must use the same density source. A Portal does not automatically inherit the density of the trigger's local container. Select/menu options must keep a reachable size. Verify global density and local compact separately.

A single page can adjust width, arrangement, textarea height, button padding and heading size at the call site.
A local adaptation in a personal preview does not become a site-wide default. Add a shared variant per [Component guidelines](./component-guidelines.md) only when multiple product needs hold.
Existing exceptions in compatibility and marketing pages do not automatically become a template for new pages. Do not bulk-clean existing code for that reason.
