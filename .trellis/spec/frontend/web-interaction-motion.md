# Web interaction motion base spec

Version: 1.0 · Source check date: 2026-10-15 · Scope: cross-project, cross-framework Web interaction design and quality evaluation.

This spec answers four questions: why motion, how to choose it, how to keep different interactions consistent, and how to prove that it helps. Transitions.dev is the main design reference. It is not the publisher or certifier of this spec.

## 1. Reading conventions and reference boundaries

The whole text uses the following source tags. A tag applies to its paragraph or to an explicitly marked table:

- **[Official]**: a description, parameter or method that can be checked directly in the fixed version of the Transitions.dev material.
- **[Summary]**: a general design principle distilled from the reference effects. It does not represent the official text.
- **[Suggestion]**: an addition in this spec for completeness, usability or verification. Adjust it to fit actual constraints.
- **[External standard]**: a requirement or guidance from W3C and similar sources, with its applicability conditions and level kept. APG pattern guidance and browser performance advice are not the same as WCAG success criteria.

"Should" means the baseline this spec recommends. An exception must explain the user benefit and the verification result. "Can" means an optional method. Official parameters are only a starting reference. Do not conclude that a design is correct just because the values match, and do not claim overall WCAG conformance from this spec.

### 1.1 What Transitions is

[Official] Transitions.dev provides interaction motion demonstrations, reusable CSS recipes, adjustable variables and a usage guide for coding Agents. The official repository also contains helper tools. This spec studies only the interaction design basis and does not require these tools. [Official README][readme]

| Material | Problem it solves | General content that can be distilled | Content that does not directly become a general spec |
|---|---|---|---|
| Motion examples | See clearly the rhythm, direction and visual relation of a change | State continuity, hierarchy, degree of emphasis | Showcase page layout, color scheme, brand style and demo data |
| CSS recipes | See how one concrete effect is expressed | Enter/exit relation, action scope, reduced-motion handling | Selectors, DOM structure, measurement method, exact curves and values |
| Motion tokens | Describe and adjust motion with a limited vocabulary | Choose parameters by purpose, consistency and explainable exceptions | The full variable set and its defaults |
| Agent guide | Help an Agent match a requirement to a recipe | Identify the interaction purpose first, then choose the effect; choose the lower-cost option when suitable | Install, code copy and tool execution steps |

[Summary] You can read the four as: examples help you observe, recipes give concrete expression, tokens give an adjustable language, and the guide helps you choose. Suitable problems to reference include abrupt state switches, an appearance position that is hard to understand, missing operation feedback, and too many inconsistent rhythms. Motion cannot compensate for unclear copy, a wrong state, an unreasonable information structure or an inoperable control.

### 1.2 How to handle differences in the material

[Official] The guide in this fixed version still says "32", but the index lists 35. Some counts in the README are older. The count is not the basis for the capability or quality of this spec. Use the entries you actually read. [Guide][guide]

[Official] `_root.css` contains both shared scales and per-effect tuning variables, and not every effect variable references a shared token. For example, the shared duration table maps toast close to 350ms, but the concrete toast default close duration is 250ms. Do not assume that copying the shared tokens unifies all effects, and do not replace values mechanically because the numbers are close. [Tokens][tokens]

[Suggestion] For a similar difference, first define the needed interaction meaning, then compare the concrete recipe and parameters. Keep a difference that has a reason. The copy requirement in the guide is part of its usage. It does not become a cross-project design constraint.

## 2. Principles: what motion should help the user understand

The following is [Summary]. The verification requirement is [Suggestion].

| Purpose | Basis for choice | When static is more suitable | Observable verification |
|---|---|---|---|
| State change | The change is hard to notice, and the old state relates to the new state | Frequent updates cause constant flicker, or the change is already clear | The user can point out the current state without waiting for the animation to end |
| Spatial relation | You must show origin, destination, expansion extent or hierarchy | Two objects have no spatial relation, and movement implies a false connection | Direction agrees with the trigger position, reading direction and actual hierarchy |
| Operation feedback | The user must know that input was received, is being processed or is done | Static text, pressed state or selected state is enough | Feedback is timely, and process state does not mix with the real result |
| Attention hierarchy | New information really needs attention | The content is unrelated to the current operation, and repeated reminders interrupt reading | Important changes are visible, and minor changes do not compete for attention |

[Suggestion] First describe in one sentence "what the user needs to understand", then choose the effect. When you cannot state a benefit, prefer a static change. You can emphasize an occasional, important change moderately. For a frequent operation, reduce the motion extent and the repetition cost. Brand expression can be an added benefit, but it must not sacrifice operability or information completeness.

## 3. Selection basis: build a motion design language

### 3.1 How to choose each dimension

The table below is [Summary/Suggestion], not an official numeric standard.

| Dimension | Role | Basis for choice and boundary |
|---|---|---|
| Duration | Sets the time in which the change can be tracked | Short for frequent, local feedback; allow more observation time for a complex relation. Longer does not mean more natural, and too short can lose the purpose |
| Easing | Describes how speed changes | Deceleration helps settle; continuous back-and-forth needs a join; constant speed expresses an ongoing process. Use spring only when extra emphasis has value, and avoid implying repeated state |
| Delay | Separates intent or organizes order | A short delay for a hover hint avoids false triggers; direct operations should give feedback first. Delay must not become a gate that waits for a decorative effect |
| Translation | Expresses origin, direction and relation | Use a distance enough to see the relation; large-area, long-distance movement costs more. Do not make unrelated objects follow the same path and create a false relation |
| Scale | Expresses hierarchy, appearance and light emphasis | Keep content readable and position trackable; a small scale is usually more restrained than a strong bounce. Scaling a large area amplifies visual motion |
| Opacity | Expresses show/hide and old-to-new handover | Suitable for a change with a simple relation; avoid two texts readable at once, which causes ghosting. Opacity is not the same as unfocusable or hidden from assistive technology |
| Blur | Softens detail during the transition | Optional decoration; it lowers instant readability and adds render cost. Omit it first for dense text, low performance or reduced motion |
| Stagger | Makes a group of changes show order | Use only when the order has meaning; total wait grows with the count, and the last content must not stay unavailable for long |

[Suggestion] Consider both "how soon feedback starts" and "how soon the visual change ends". The user can get received feedback immediately, and the visual transition finishes later. The total time of sequential playback includes each segment duration, gaps and stagger. Parallel playback cannot simply be added. Do not check only one duration.

### 3.2 How to use semantic motion tokens

[Official] The guide says to match a token by **purpose**, not by the nearest original number. [Guide Motion tokens and refine notes][guide]

[Suggestion] Semantic means that a value can answer "what is this value responsible for", for example "light feedback", "surface enter", "surface exit", "emphasis feedback". These are explanatory words in this spec. They are not a requirement to add new variable names. Identify the existing meaning first, and keep the same purpose consistent. Keep a separate parameter only when a truly different interaction needs it.

Below are a few official references only. For the full definition, see the [fixed version tokens][tokens]:

| Official token | Reference value in that version | Official example use | What you must judge when using it |
|---|---|---|---|
| `--duration-quick` | 150ms | Popover close, text replace, and so on | Whether it is enough to understand the change, and whether there is extra serial wait |
| `--duration-fast` | 250ms | Popover open, selection indicator move, and so on | Frequency, scope and content availability time |
| `--duration-stagger` | 40ms | Stagger interval between adjacent items | The total delay caused by the count |
| `--ease-smooth-out` | `cubic-bezier(0.22, 1, 0.36, 1)` | Surface show/hide and position change, and so on | Whether it fits the start and end of the action |
| `--distance-micro` | 4px | Text replace | Whether the content is still easy to read |
| `--scale-large` | 0.96 | Modal show/hide | The name describes the scale within its system; do not read it as a general size |

[Suggestion] A complete motion agreement should express at least: trigger condition, purpose of the change, motion properties, rhythm, end state, interruption policy and reduced-motion plan. A table of milliseconds alone is not a design language.

Short example: the choice takes effect immediately; the indicator moves from its current position to the new position; on a fast re-selection it turns to the latest target; under reduced motion it lands directly. The core here is selection continuity, and it does not depend on a fixed duration.

## 4. General patterns: start from the change the user needs to understand

In this section, each "official reference" describes the source capability. "Choice, misuse, verification" is [Summary/Suggestion].

### 4.1 Appear and disappear

- **The user needs to understand**: what appeared, how it relates to the current content, and where they return after closing.
- **How motion helps**: fade expresses show/hide, and a light scale expresses a surface that floats above the original content. The motion direction should match the real relation.
- **Official reference**: [Modal open / close][modal] shows center-scale enter and exit; in that version the reference is open 250ms, close 150ms.
- **Applicable conditions**: the appearance of the surface needs to establish hierarchy. For a small-scope state change only, a static hint or a fade may be enough, and you do not need a heavier surface.
- **Not applicable and misuse**: making all content a popup; using the same long duration for every close; still blocking interaction after a transparent exit; delaying focus handling to finish the animation.
- **Verification**: enter, exit, and re-open during exit all reach the correct state; focus stays in an understandable place; no invisible interactive area remains after close.

### 4.2 Expand and collapse

- **The user needs to understand**: which content belongs to this heading, and which part collapse hid.
- **How motion helps**: keep the change of the content area in step with the expand marker, and reduce the disorientation from a sudden reflow.
- **Official reference**: [Accordion expand][accordion] expresses the expanded state through area height change and arrow flip; the exact grid technique is an implementation detail.
- **Applicable conditions**: the local content clearly belongs to the trigger, and the size change can be presented steadily.
- **Not applicable and misuse**: a long content expansion that creates large-area motion; clipping content to control the animation; a hidden control that can still get focus after a visual collapse; an arrow that does not match the real state.
- **Verification**: short and long content, dynamic content change, and fast reverse operations all settle correctly. If content being hidden contains focus, plan where focus goes. For a large area reflow, use a static expansion or a lighter hint.

### 4.3 Switch and replace

- **The user needs to understand**: which item is selected, what content was replaced, and whether they are still in the same context.
- **How motion helps**: moving the selection indicator expresses continuous selection; a light handover expresses old content becoming new content.
- **Official reference**: [Tabs sliding][tabs-recipe] shows the selection indicator move; [Text states swap][text-swap] shows text exit and new text enter. The first does not play the switch animation for first-screen positioning and size adjustment.
- **Applicable conditions**: mutually exclusive options have a clear position relation, or the state at the same position changes in an understandable way.
- **Not applicable and misuse**: letting the indicator move replace selection meaning; text that keeps flipping and is hard to read; playing queued selections that are already stale; making the keyboard wait for the animation to end.
- **Verification**: after fast repeated selection, the latest valid state is shown; focus, selected state and content agree; the first display does not slide in from a wrong position. Frequent data updates can replace directly, and a stable label helps comparison.

### 4.4 Loading and completion

- **The user needs to understand**: content is not ready yet, the system is still responsive, and when the result can be used.
- **How motion helps**: a suitable placeholder keeps the space expectation, light activity expresses processing, and the activity ends when the result appears.
- **Official reference**: [Skeleton loader and reveal][skeleton] shows the handover from placeholder to content; its actual reveal function is separate from the demo replay timing.
- **Applicable conditions**: the wait has a perceptible length, and the content structure can be reasonably estimated. For an unknown structure, use a simple status hint.
- **Not applicable and misuse**: delaying ready content to play a full loop; using demo timing to represent real completion; loading forever after an error; pretending unknown progress is an exact percentage.
- **Verification**: instant completion, long wait, failure and cancellation each have a clear state; content is usable as soon as it is ready; the user still knows that processing continues after motion is off; the placeholder does not cause a severe layout jump.

### 4.5 Success and error feedback

- **The user needs to understand**: whether the operation is complete, or what needs correction.
- **How motion helps**: a limited emphasis draws attention, then a clear, readable result stays.
- **Official reference**: [Success check][success] shows a completion mark; [Error state shake][error] shows shake, error style and hint, and includes an auto-recovery example.
- **Applicable conditions**: an important but infrequent result needs confirmation, or the user may miss a local error. Shake and celebration are optional.
- **Not applicable and misuse**: a strong celebration for every success; constant shake during continuous input; expressing an error only by color or motion; mechanically reusing the auto-dismiss timing of an error hint.
- **Verification**: the result matches the real state; while the error is unresolved, the information needed to fix it is still available; under reduced motion, text or a clearly semantic mark remains. A short hint can auto-dismiss only when it does not carry the only necessary information.

### 4.6 Hover, focus and selection

- **The user needs to understand**: which objects are operable, where the current focus is, and which states are already selected.
- **How motion helps**: light feedback confirms the current target, and a stable appearance after selection expresses a persistent state.
- **Official reference**: [Tooltip open/close][tooltip] shows a hover or focus hint with a short delay; [Toggle][toggle] shows the switch position change; for the selection position relation, see [Tabs sliding][tabs-recipe].
- **Applicable conditions**: the hint gives supplementary information, and the state change has a clear meaning. An optional mouse decoration need not be reproduced frame by frame under the keyboard, but the information and the operation ability should be equivalent.
- **Not applicable and misuse**: putting necessary information only in hover; treating focus as selected; a focus hint that must wait for a fade-in; a late tooltip after the pointer has already passed; a switch bounce that gives the illusion of a repeated state.
- **Verification**: keyboard usable, focus immediately visible, touch does not depend on hover; no stale hint after hover ends or focus moves. An applicable extra hint meets the dismissable, hoverable and persistent requirements; see section 6.

## 5. Continuity and interruptibility

[Summary] Continuity is not a requirement that all animation play fully. It is a requirement that the user understands how the current state becomes the next state. Enter and exit should share the object identity and a reasonable path, but they do not need to mirror exactly or have the same duration.

[Suggestion] Judge by the following situations, and do not disable operations by default to wait for the animation to end:

| Situation | Recommended behavior | What to avoid |
|---|---|---|
| Close during enter, open during exit | Continue or reverse from the current visible state; a static landing is also an acceptable fallback | Jumping back to the start and replaying, or a closed surface suddenly reappearing |
| Same action triggered again | Give light feedback when confirmation is needed again; do not replay the full animation for the same target | Repeated input that builds an ever-longer queue |
| Fast switch | For motion that expresses the current state, use the latest valid target | An old timer or old completion notice overwriting the new state |
| Continuous events with independent meaning | Keep the event information, and merge the visual presentation | Losing information that must be kept in pursuit of "latest" |
| User cancel | Express the actual cancel result or a pending-confirmation state, and stop meaningless motion | Stopping the animation only, while still showing a wrong process state |
| Size or content change | Re-establish the target position and readability, and land directly if needed | Playing initialization and reflow as if they were a user action |
| Reduced motion or animation off | Form the correct final state directly, and keep feedback and operation ability | Locking the interface until an animation-end event that must happen |

[Suggestion] Minimum check sequence: open -> close immediately -> re-open; switch several targets in a row; cancel during processing; content or size change during the transition; enable the reduced-motion preference during the animation. For each case, check the visual, the meaning, the focus and the operability, not only the final screenshot.

## 6. Accessibility and performance boundaries

### 6.1 Reduced motion is not hidden information

[Official] The recipes read here provide `prefers-reduced-motion` handling and require it to be kept. [Guide][guide]

[Suggestion] Reduce unnecessary translation, scale, bounce, blur and looping activity. You can switch directly to the final state, or use a lighter opacity change when suitable. Reduced motion does not mean deleting all state hints. Do not check only that the media query exists: actually enable the preference, and confirm that the wait logic, final visibility, error hint and focus are still correct.

[External standard] WCAG 2.2 [2.3.3 Animation from Interactions (AAA)][wcag-motion] requires that interaction-triggered motion animation can be disabled, unless it is essential to the function or information. It is not the same mandatory requirement in all AA checks. This spec still recommends reduced motion as part of basic experience design. Necessary motion must explain concretely why it cannot be replaced.

### 6.2 Keyboard, focus and state semantics

[External standard] For keyboard operation, reasonable focus order and visible focus, see WCAG [2.1.1][wcag-keyboard], [2.4.3][wcag-order], [2.4.7][wcag-focus]. For status messages, see [4.1.3][wcag-status]. Visual animation cannot replace these capabilities.

[Suggestion] Focus does not follow a decorative object, and does not stay in content that is hidden or removed. Selected, expanded, error and processing states should be perceptible and identifiable by assistive technology. You do not need to announce every frame of motion.

[External standard/Suggestion] For Tabs arrow keys, entry method and automatic/manual activation, reference [WAI-ARIA APG Tabs][apg-tabs]. The exact choice depends on whether the content can show in time. The click example in the official motion recipe is not the full Tabs behavior. When no valid selected item exists, keep a reasonable keyboard entry for the available options. Define the focus policy for a disabled item by control semantics, not by the sliding effect.

[External standard] For extra content triggered by hover/focus, WCAG [1.4.13 (AA)][wcag-hover] requires it to be dismissable, hoverable and persistent under applicable conditions, and defines exceptions. Do not conclude that the whole tooltip behavior meets that requirement just because the official tooltip animation disappears when it leaves the trigger.

### 6.3 Flashing, looping and reading distraction

[External standard] WCAG [2.3.1 (A)][wcag-flash] has explicit requirements for flashes per second and the general/red flash thresholds. Do not judge only by animation duration or by eye as "mild". When high-contrast fast flashing exists, evaluate it against the thresholds.

[External standard] [2.2.2 (A)][wcag-pause] usually requires a pause, stop or hide mechanism for moving, blinking or scrolling information that starts automatically, lasts more than five seconds, and is presented in parallel with other content. Necessary activity has exceptions. Automatically updating information has separate control requirements and does not use the five-second threshold.

[Suggestion] Not touching these conditions does not mean a constant decoration is worth keeping. Prefer calm in long reading areas. You can supplement a processing indicator with static text, and avoid constantly taking attention just to show "still alive".

### 6.4 Render cost and benefit

[External guidance] Browser performance guides advise using transform and opacity where possible, checking layout, paint and compositing cost, and using `will-change` with care. [web.dev performance guide][performance]

[Suggestion] These are preferences, not unconditional bans: an expanding area may really need a layout change, and transform does not guarantee smoothness in every case. Blur, large-area transparent overlays, many concurrent animations or many separate layers can cause significant cost. Base the decision to keep them on actual area, content count, device capability and measurement.

[Suggestion] Do not promote `will-change` to a global default just because a recipe shows it. Watch long-lived layer and memory cost. First remove unnecessary properties, shrink the motion area or simplify the effect, then decide whether extra optimization is needed. Smoothness only on common devices is not enough to prove usability on low-performance devices.

## 7. Verification method: how to evaluate a motion

### 7.1 Six judgment dimensions

The following is [Suggestion]. Each item should have an observation result. Do not give only an evaluation of "smooth, natural".

| Dimension | Question to answer | Suitable evidence |
|---|---|---|
| Clear purpose | What change does it help the user understand? | A one-sentence purpose statement; a comparison with the static option |
| Understand the change | Are origin, target, selection and result clear? | The user's explanation and misjudgment after the operation, not only whether it looks good |
| Timely and consistent | Does it respond in time, and is a similar change predictable? | Actual feedback delay, full sequence, and observation of fast operations |
| Reading and operation | Does it hinder reading, clicking, keyboard or focus? | Verification with long content, continuous operation, keyboard and assistive technology |
| Complete information | Can the same operation still be done after motion is reduced or off? | State and result check in static/reduced-motion mode |
| Benefit and cost | Is the visual benefit worth the render and attention cost? | Performance comparison and user behavior with and without the effect |

### 7.2 What each of the four verification types proves

| Category | What it can prove | What it cannot prove alone |
|---|---|---|
| Design review | Whether intent, direction, hierarchy, rhythm and consistency are reasonable | Real operability, runtime performance, user benefit |
| Functional verification | Whether state, keyboard, focus, interruption and reduced motion work as expected | Large-scale user understanding or performance on all devices |
| Performance measurement | Frame time, dropped frames, long tasks, layout/paint and resource cost on the given device, browser and load | Whether the user understands or likes the effect |
| Real user study | Understanding, task efficiency, errors, distraction and discomfort in a specific population and task | Conclusions for an uncovered population or unconditional causality |

[Suggestion] A performance record should state the device, browser, content size and concurrency context. Do not use a fixed frame-rate slogan as the acceptance line for all cases. A user study should separate preference from actual performance. When the sample and context are limited, state the limits. When there is no study, do not claim that "efficiency is already improved".

### 7.3 Minimum evaluation record

[Suggestion] For each motion with a real purpose, you only need to answer briefly:

1. What does the user need to understand, and is the static option already enough?
2. Why this pattern, this scope and this rhythm?
3. How do enter, exit, repeat, interrupt and cancel each end?
4. Is the information complete under reduced motion, keyboard and assistive technology?
5. Which design observations, functional checks and performance measurements did you do? What is still unverified?
6. If you keep an exception, what benefit does it give, and what is the evidence?

This is a set of evaluation questions. It does not require a full study for each light feedback. The coverage grows with interaction frequency, motion area, complexity and user risk.

## 8. Sources, versions and reuse notes

### 8.1 Transitions official sources

This study is fixed to commit [`9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62`][commit], with commit time 2026-10-14 13:48:14 UTC. The repository sources below and the recipe links in this spec are all fixed to that commit.

- [Official repository README][readme]: the relation between positioning, showcase and reusable recipes.
- [Official Agent guide and recipe index][guide]: selection rules, semantic tokens, effect boundaries.
- [Motion tokens][tokens]: shared scales and concrete effect parameters.
- [Official site page source][homepage-source]: to check the product showcase content. The official entry is [Transitions.dev](https://transitions.dev/). A direct connection this time returned HTTP 403, so the fixed version page source was used. This does not claim that the online interaction effect was browsed or verified.
- The nine concrete recipes linked in this document: modal, accordion, tabs, text swap, skeleton, success, error, tooltip, toggle. They are used to check concrete expression and boundaries.

[Official] The [repository license][license] separates a custom license for motion/skills from the MIT license for tool code. Do not call the whole repository MIT. The motion license allows use and modification in personal and commercial products, and restricts republishing the collection or a significant part of it as a competing motion library. Redistribution scenarios such as templates have extra terms. For concrete reuse, also read the [Skill license][skill-license] and the full terms it points to. This spec keeps only a few parameters, original summaries and source links. It does not copy or redistribute the motion collection. It makes no authorization promise beyond the license read.

### 8.2 Additional sources

- [WCAG 2.2][wcag]: the relevant success criteria read in the text this time; each link keeps its item and level.
- [WAI-ARIA APG Tabs][apg-tabs]: component keyboard and semantics pattern guidance.
- [web.dev: high-performance CSS animations][performance]: browser rendering and measurement guidance.

These additional pages were read on 2026-10-15. The links may update later. They are not presented as official Transitions claims.

### 8.3 What this spec adds

[Summary] The purpose, dimensions and pattern classification come from a re-organization of the official material. It does not treat the full effect catalog as a base standard.

[Suggestion] Continuity and interruption policy, static fallback, retention of error information, the verification matrix and exception judgment are added to form a spec that can be reused long term. Accessibility and performance conclusions are marked separately with external sources, and do not pretend to be official Transitions guarantees.

When you adopt this, use this document as the single source of motion principles. You can bring in an existing base spec by reference, or merge the content and keep only one authoritative version. State concrete default values and adaptation decisions separately, but do not maintain a second copy of the same principles. On an upstream update, check the change and the reason first. Do not replace a verified design choice automatically just because of a version update.

[readme]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/README.md
[guide]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/SKILL.md
[tokens]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/_root.css
[modal]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/06-modal.md
[accordion]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/21-accordion.md
[tabs-recipe]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/16-tabs-sliding.md
[text-swap]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/04-text-states-swap.md
[skeleton]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/14-skeleton-reveal.md
[success]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/10-success-check.md
[error]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/12-error-state-shake.md
[tooltip]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/17-tooltip.md
[toggle]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/27-toggle.md
[homepage-source]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/index.html
[license]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/LICENSE
[skill-license]: https://github.com/Jakubantalik/transitions.dev/blob/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62/skills/transitions-dev/LICENSE.txt
[commit]: https://github.com/Jakubantalik/transitions.dev/commit/9cb3a4afe2a8aea0e2fab66fc784fc37830ceb62
[wcag-motion]: https://www.w3.org/TR/WCAG22/#animation-from-interactions
[wcag-keyboard]: https://www.w3.org/TR/WCAG22/#keyboard
[wcag-order]: https://www.w3.org/TR/WCAG22/#focus-order
[wcag-focus]: https://www.w3.org/TR/WCAG22/#focus-visible
[wcag-status]: https://www.w3.org/TR/WCAG22/#status-messages
[wcag-hover]: https://www.w3.org/TR/WCAG22/#content-on-hover-or-focus
[wcag-flash]: https://www.w3.org/TR/WCAG22/#three-flashes-or-below-threshold
[wcag-pause]: https://www.w3.org/TR/WCAG22/#pause-stop-hide
[wcag]: https://www.w3.org/TR/WCAG22/
[apg-tabs]: https://www.w3.org/WAI/ARIA/apg/patterns/tabs/
[performance]: https://web.dev/articles/animations-guide
