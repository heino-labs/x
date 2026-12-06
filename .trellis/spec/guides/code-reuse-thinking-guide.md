# Code reuse judgment

Before you add a helper, component or service, or merge similar code, find the existing implementation, callers and tests.

- Does the similar code express the same business concept, or is the similarity only in the form?
- Should the callers change together for the same reason? A different reason to change usually means keeping separate implementations.
- After extraction, is the dependency direction correct? Do not push business rules into a generic UI or low-level utility just to share code.
- Does the abstraction reduce the cost of understanding, or does it add switches, optional parameters and hidden state?
- Is there an existing component, type, schema, repository or parsing entry to use?
- Which callers does a change to the shared implementation affect, and how do you prove the old behavior is kept?

Count, line count and similarity are not automatic abstraction thresholds. Parsing external data needs a clear contract owner, but that does not require a new generic decoding framework.

Concrete rules: [Components](../frontend/component-guidelines.md), [Types](../frontend/type-safety.md), [Layering](../backend/directory-structure.md), [Testing](../testing/index.md).
