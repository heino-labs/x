# Design: <feature name>

- **Date**: YYYY-MM-DD
- **Status**: Draft | Approved
- **Request**: <the request of the user, in one or two sentences>

## Intent

<Why the user wants this. Who uses it. What problem it solves.>

## Goals, non-goals, and anti-goals

- **Goals**: <results that this work must give>
- **Non-goals**: <items that are out of scope>
- **Anti-goals**: <results that are a failure even if the code works>

## User stories

Give each story a priority (P1 is the most important).
Each story must be testable and usable without the other stories.

### Story 1: <title> (P1)

<The user journey in plain language.>

- **Why this priority**: <the value>
- **Independent test**: <how to test this story alone>
- **Acceptance scenarios**:
  1. **Given** <initial state>, **when** <action>, **then** <expected result>.

## Edge cases

- <What occurs at a limit value, for empty input, or for an error?>

## Requirements

- **FR-001**: The system must <capability>.
- **FR-002**: Users must be able to <action>.

## Key entities

- **<Entity>**: <what it represents, and its relations. Do not give implementation details.>

## Success criteria

Make each criterion measurable and independent of technology.

- **SC-001**: <for example: "A user completes the sign-up in less than 2 minutes.">

## Approaches

| Approach | Trade-off | Chosen |
|---|---|---|
| <A> | <cost and benefit> | Yes, because <reason> |
| <B> | <cost and benefit> | No |

## Constraints

- <versions, dependencies, platforms, rules of the project>

## Assumptions

- <defaults that you chose because the request did not say>

## Calls made by the author

- <each decision that you made for the user, with the reason>

## Left to the builder

- <details that the builder can decide>
