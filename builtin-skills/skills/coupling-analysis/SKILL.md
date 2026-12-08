---
name: coupling-analysis
version: 1.0.0
description: Use when someone asks if modules or services are too coupled, why a change in one module breaks others, whether to extract or merge a module, or wants an architecture dependency review. Analyzes coupling by integration strength, distance, and volatility.
license: MIT
metadata:
  labels: [backend]
---

# Coupling Analysis

Analyze coupling on three dimensions (from "Balancing Coupling in Software Design", Vlad Khononov):

1. **Strength**: what the components share.
2. **Distance**: where the coupled code is.
3. **Volatility**: how often the components change.

A design is balanced when:

- Strongly coupled components are close together (cohesion).
- Distant components are loosely coupled.
- Stable components can accept stronger coupling.

## Phase 1: Context

1. Get the scope: all the codebase, or one area. Get the level: classes, packages, modules, or services.
2. Classify each area as a subdomain. Ask the user, or infer from the code:

   | Subdomain | Volatility | Signs |
   |---|---|---|
   | Core | High | Business logic that gives a competitive advantage. The business changes it often. |
   | Supporting | Low | Simple CRUD that supports the core |
   | Generic | Minimal | Authentication, billing, email, logging, storage |

## Phase 2: Map the structure

1. List each module: name, path, responsibility, dependencies (imports, injection, HTTP calls, shared tables).
2. Draw the dependency graph. `A → B` means "A depends on B". Knowledge flows from B to A.
3. Measure the distance by the nearest common container:

   | Nearest common container | Distance |
   |---|---|
   | Same method or class | Very low |
   | Same package | Low |
   | Same module or library | Medium |
   | Different services | High |
   | Different systems or organizations | Maximum |

   If different teams own the two modules, increase the distance by one level.

## Phase 3: Classify the strength

For each dependency, select the level (strongest first):

| Level | Meaning | Code signs |
|---|---|---|
| **Intrusive** | Uses internals that were not designed for integration | Reflection on private members, reading the database of another service, dependency on internal files or configuration |
| **Functional** | Shares business rules or workflows | Same rule in two places (symmetric), operations that must succeed together (transactional), calls that must occur in a fixed sequence (sequential), comments such as "update X when you change Y" |
| **Model** | Uses the internal domain model of the other module | Imports the domain entities of another module, depends on internal enums or field meanings |
| **Contract** | Uses a model designed for integration | DTOs for each use case, versioned APIs, OpenAPI or Protobuf contracts, anti-corruption layers |

Symmetric functional coupling can exist without any import. Read the business rules to find it.

## Phase 4: Estimate the volatility

- Use the subdomain type first.
- Use git history if available:

  ```bash
  git log --since="6 months ago" --format="" --name-only | sort | uniq -c | sort -rn | head -20
  ```

  Files that often change in the same commit can have functional coupling that the code does not declare.
- A supporting module with strong coupling to a core module has high volatility too.

## Phase 5: Evaluate each pair

Use 0 for low and 1 for high. Maintenance effort = strength × distance × volatility.

| Strength | Distance | Volatility | Result |
|---|---|---|---|
| High | High | High | **Critical**: complex and expensive to change |
| High | High | Low | Acceptable: strong but stable |
| High | Low | any | Good: cohesion |
| Low | High | any | Good: loose coupling |
| Low | Low | High | **Attention**: unrelated code mixed together |
| Low | Low | Low | Acceptable |

## Phase 6: Report

1. **Summary**: modules analyzed, dependencies mapped, critical issues, moderate issues, overall health (Healthy, Attention, Critical).
2. **Dependency map**: `[A] --[INTRUSIVE]--> [B]`.
3. **Issues by severity.** For each issue, give:
   - The modules and the coupling level.
   - The evidence, with file paths.
   - The three dimensions and the result.
   - The impact and the recommendation.
4. **Good patterns found.**
5. **Recommendations** in priority sequence: high, medium, low.

## Fixes by pattern

| Pattern | Level | Action |
|---|---|---|
| Reflection on private members | Intrusive | Refactor now. |
| Reading the database of another service | Intrusive | Refactor now. Add an API. |
| Duplicated business rule | Functional (symmetric) | Move the rule to one owner. |
| Distributed transaction | Functional (transactional) | Check if the two parts belong together. |
| Required call sequence | Functional (sequential) | Encapsulate the sequence, or document the protocol. |
| Domain entity returned across modules | Model | Add an integration DTO. |
| Internal enum used outside | Model | Add a public contract enum. |
| DTO for a use case, versioned API, anti-corruption layer | Contract | Keep. |

## Limits

- Volatility is more accurate with git data than with static reading.
- Organizational distance needs input from the user.
- Runtime coupling (timing, shared state) is difficult to see in static code.
- Use the result as a starting point. Business context changes the conclusions.
