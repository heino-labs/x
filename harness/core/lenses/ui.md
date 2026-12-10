---
id: LENS-UI
kind: lens
prefix: U
version: 1.0.0
status: active
---

# Lens: ui

## Purpose

Make each screen that the change touches usable for each user, with correct data in the language and the time zone of that user.

## Situation

1. Each screen, form, and state that the change adds or touches.
2. The design system and the UI rules of the project, if it has them.
3. The languages, time zones, and devices of the users, or `unknown`.

## Questions

| ID | Question | Look at |
| --- | --- | --- |
| U1 | What does the screen show while it loads, when it is empty, after a success, and after an error? Does the user know the next action? | Spec screens, components |
| U2 | Where does the form show an input error and a server error? Does the user keep the values that they typed? | Form code, validation messages |
| U3 | Which time zone and format does each date, number, and amount use? Where does the code convert it? | Formatters, stored values |
| U4 | Can a user do the task with the keyboard only? Does each control have a label? Does a color carry a meaning alone? | Components, labels |
| U5 | Does the layout hold with a long text, a translation, or a narrow screen? | Layout, message files |
| U6 | Does the change use the components of the project, or does it add a new pattern? | Design system, project UI rules |

## Output

Evidence: file:line · project rule · screen · assumed · unknown.

Invariants: `I-U<n>: <one sentence>`, for example "each amount shows the currency of the order".

- The server still checks each input. Security owns that rule.
- Give each invariant a component test or a check in the browser.
