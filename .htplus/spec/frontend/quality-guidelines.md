# Frontend Acceptance

This page defines acceptance behavior. For test design, isolation and execution methods, see [Frontend testing](../testing/frontend-testing.md). For check selection and the delivery threshold, see [Test entry](../testing/index.md). First check the related component/caller, then expand to the shared impact scope.

## Engineering and Components

1. Run typecheck, lint, the related unit tests and the build by change. For shared behavior, expand the check scope.
2. When you change the shadcn configuration, actually run CLI info and a representative component dry-run. Check the target path, imports and dependencies. Do not create a duplicate directory such as shared/ui/ui. Do not use CLI recognition success as proof of the component source or correct interaction.
3. Verify focus, hover, disabled, busy, invalid, selected and open, and the empty/loading/error/no-permission states. A state has semantics and text, not only color. The form label and error association are observable.
4. For Tabs, check arrow keys, Home/End, disabled item skip, controlled value and dynamic change. With no valid selected item, keyboard entry still works, and it does not automatically trigger the selection callback. For Select, check selection and scrolling. For Dialog, check Escape, Tab scope, focus return and a nested Portal.
5. For a density change, check controls, header/cell horizontal alignment, card spacing and font size. Verify that an explicit style override actually takes effect.

## Data and Interaction Behavior

- Request/filter change: an old response does not overwrite the current condition. Loading, refresh, empty result, failure and no-permission are distinguishable.
- Session/resource change: private data and an unfinished write do not leak into another identity or resource. The form draft is kept or reset per the established contract.
- Mutation: the success state, the affected cache and the list agree. A failure does not leave a false success. A repeated operation and a concurrent failure recovery do not overwrite a newer result.
- Cancel/retry: verify the semantics only when this change involves these capabilities. Do not use the presence of a signal parameter as proof of completion.
- Internationalization: new user-visible text goes into the translation resources. Check interpolation, empty/long content and Chinese/English layout. An error message is also translatable.

## Logs and Diagnosis

- Use `console.error` for an error that must be recorded, and `console.warn` for a deprecation notice. Avoid leaving `console.log` debug output in production code. A log does not replace a user-visible failure message. Do not record the same error twice on the client and the caller.
- Do not output a token, Cookie, Authorization, password or a full request/response object that contains these fields. `console.error(error)` is not automatically safe either. First check whether the exception message, cause and attached context contain sensitive data.
- To locate a request failure, select only fields confirmed safe, such as the operation name and HTTP status code. Do not directly print the login request body, the token creation result or full URL query parameters. Example: `console.error('Token creation failed', { status: 500 })`. Counter-example: `console.error('Token creation failed', response)`, which can contain a newly generated token.
- Acceptance of a log change: check the actual arguments of all success/failure branches. When masking logic is involved, drive the error branch with an obvious fake credential marker, spy on the log output and assert that the marker does not appear. Do not use a real credential as a fixture.

The current [ESLint configuration](../../../web/eslint.config.js) has no `no-console` rule. A lint pass does not mean the checks above are done.
Review the log level and field limits in the change diff. This page does not claim that automatic masking or a frontend log platform exists.

## Motion Acceptance

When a motion change is involved, read the [Interaction motion specification entry](./motion-guidelines.md) and its body. Per section 7 of the body, distinguish design review, functional verification, performance measurement and real user research.
The body defines the acceptance scope and exceptions. Do not replace verification with matching parameters, a screenshot or the presence of a media query.

## Visual and Page

When a design system is adopted, compare against the same source summary in implementation and review per [Adoption rules](./layout-rules.md).

Select and record representative desktop/mobile viewports. Verify light/dark × regular/compact.
Check that the page has no horizontal overflow, that long Chinese/English text wraps, and the font loading, font weight, alignment, control hierarchy and reduced-motion preference.
For a shared font/theme/component change, check a representative login, search, skill detail and admin page. Select the actual pages by checkout.
A fixed API response can serve as a UI regression. It does not represent a real backend or production acceptance.

A personal preview keeps a compact first screen. Extra font levels, spacing, radius, shadow, states and composition examples can collapse. Expand them for acceptance. Do not lose coverage because the first screen is concise. The preview uses the current project components. Local adaptation and shared default are clearly distinguished.
The preview path, port, version and start command belong to the run record of the current task. They are not a fixed capability of all worktrees.

## Evidence and Isolation

- Each report records the repository/baseline/diff, command, actual run environment and result. Do not inherit the pass record of another checkout.
- Record a browser start failure, a business assertion failure and a not-run item separately. A source string assertion or the existence of a screenshot does not replace an interaction/visual check.
- Use a screenshot as a reference only after inspection. The baseline marks the preview version, browser, viewport, theme, density, fixed input and font/animation conditions. When you confirm that a prototype is implemented, compare page composition, key dimensions and anchors in the same content viewport. The host sidebar is not part of the plugin content viewport. A functional test pass does not replace fidelity acceptance. Mark the source of the actual Figma export, the node readback reconstruction and the runtime screenshot. For a pixel difference, first locate the source such as font/animation. Do not hide a failure by updating the image.
- First verify that a personal preview/screenshot/task log is untracked and ignored. Keep the engineering fixture separate from the personal entry. A production build must not expose a personal entry. A screenshot and a local path must not enter the engineering diff.
- Verify the official Skill installation, current-session read, new-session discovery, AGENTS load, hook trust and actual trigger separately. Do not fake a pass for an untrusted hook by changing the trust record or bypassing the entry.
- A deferred task item has a clear reason and a follow-up command. A deferral is not a pass, and it does not automatically become a permanent exemption.

The specification body does not contain a personal preview, screenshot or task run state. Engineering tests and fixtures are maintained per repository conventions.
