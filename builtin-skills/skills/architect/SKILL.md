---
name: architect
version: 1.0.0
description: Use before you write code for a non-trivial change, or when someone asks to design or architect a feature, so that the types, signatures, and module structure are correct before implementation fixes them in place.
license: MIT
metadata:
  labels: [common]
---

# Architect

Design the shape before you write the code.
A wrong shape costs more to fix after the implementation exists.

## Procedure

1. **Trace.** Find every system, module, and data flow that the change touches. Read the code.
2. **Sketch two shapes.** For each shape, write only:
   - The types and data structures.
   - The function and method signatures.
   - The module boundaries and the dependencies between them.
3. **Compare.** Use the criteria below. Select one shape. Give the reason.
4. **Show the sketch** to the user before the implementation.
5. **Stay in control.** During the implementation, compare the code with the sketch. If the code must change the shape, change the sketch first.

## Criteria

Prefer the shape where:

- Each piece of state has one owner.
- Each task has one way to do it.
- Callers need to know the least.
- Dependencies follow the module rules of the project.
- Invalid states cannot be expressed in the types.

## Redesign signals

Redesign instead of patching if:

- The same workaround occurs in several places.
- Two modules change together for each feature.
- A caller must know the internal sequence of another module.
- A flag parameter selects between two different behaviors.

## Large or disputed designs

For a large or disputed design, write each option as a short design document (see the `brainstorming` skill).
Let the user select. Do not decide alone.

## Output

```text
## Shape A: <name>
<types, signatures, module diagram>
Trade-off: <cost and benefit>

## Shape B: <name>
<types, signatures, module diagram>
Trade-off: <cost and benefit>

## Selected: <A or B>
Reason: <one or two sentences, with the criteria>
```
