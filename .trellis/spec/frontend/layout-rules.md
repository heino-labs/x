# Layout rules

Concise defaults for HT PLUS pages and components. The source of truth for
tokens is `web/src/index.css` with the mappings in `web/tailwind.config.ts`.

1. **Use one page frame.** Reuse `APP_FRAME_CLASS_NAME` and the existing layout
   constants. Do not wrap a framed page in another max-width container.
2. **Keep one vertical rhythm.** Use 32px between page sections, 24px between
   groups, 16px between fields, and 8/12px inside a control. Prefer
   `gap-2/3/4/6/8` over ad-hoc margins.
3. **Limit the type scale.** Page title 30/36, section title 20/28, card title
   18/28, body 16/24 or 14/20, helper text 12/16. Do not shrink body text to
   solve a crowded layout; wrap or reflow instead.
4. **One primary action per region.** Secondary actions use `outline` or
   `ghost`. Remove duplicate CTAs that lead to the same destination.
5. **Prefer semantic surfaces.** Use `background`, `card`, `popover`,
   `foreground`, `muted-foreground`, `border` and state tokens. Do not
   hard-code white, black or arbitrary hex values in pages.
6. **Keep cards quiet.** A card gets one border and at most one light shadow.
   Do not stack heavy shadows on nested containers.
7. **Design for small screens first.** Page padding is about 16px on mobile and
   32px on desktop. Toolbars wrap, tables scroll inside their own container,
   and the page must never overflow horizontally. Long unbroken text wraps.
8. **Reserve space for states.** Loading, empty, error and permission states
   should occupy stable space and use the same layout skeleton to avoid jumps.
9. **Use compact density locally.** Apply compact density to data tables or
   dense toolbars, not to the whole application. Keep touch targets reachable.
10. **Put the task first.** Landing pages lead with search/browse; marketing
    blocks are optional and must not push the core skill or rules workflow
    below the fold.

Verify visible changes in both light and dark themes, at a narrow width, with
long content, and with keyboard focus. A static screenshot or build is not
proof of interaction or accessibility.
