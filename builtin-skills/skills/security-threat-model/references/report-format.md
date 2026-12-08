# Threat model report format

Write the sections in this sequence.

## Executive summary

One short paragraph: the main risk themes and the areas with the highest risk.

## Scope and assumptions

- In-scope paths and out-of-scope items.
- Assumptions.
- Open questions that can change the priorities.

## System model

### Components

<one line for each component, with its evidence path>

### Data flows and trust boundaries

For each boundary, write `source → destination` and give:

- The data that crosses it.
- The channel or protocol.
- The security guarantees (authentication, encryption, origin checks, rate limits).
- The validation or schema checks.

### Diagram

One compact Mermaid diagram. Use these rules so that it renders correctly:

- Use `flowchart TD` or `flowchart LR`. Use only `-->` arrows.
- Use simple node IDs (letters, numbers, underscores) and quoted labels: `A["API server"]`.
- Do not use `title` or `style`.
- Keep edge labels to plain words: `-->|HTTPS|`.
- Do not put file paths or URLs in labels.
- Use subgraphs for trust zones.

## Assets and security objectives

| Asset | Why it matters | Objective (C / I / A) |
|---|---|---|

## Attacker model

### Capabilities

### Non-capabilities

## Entry points and attack surfaces

| Surface | How it is reached | Trust boundary | Notes | Evidence |
|---|---|---|---|---|

## Top abuse paths

5 to 10 numbered paths. Each path: attacker goal → steps → impact.

## Threat table

| ID | Source | Prerequisites | Action | Impact | Assets | Existing controls (evidence) | Gaps | Mitigations | Detection | Likelihood | Severity | Priority |
|---|---|---|---|---|---|---|---|---|---|---|---|---|

- IDs: `TM-001`, `TM-002`, and so on.
- Priority: critical, high, medium, or low.
- Prerequisites: one or two sentences.

## Priority calibration

For this repository, define critical, high, medium, and low. Give two or three examples for each level.

## Focus paths for review

| Path | Why it matters | Threat IDs |
|---|---|---|

## Asset and control categories

Use these lists to check that the model is complete. Include only the items that apply.

Assets:

- user data
- authentication artifacts
- authorization state
- secrets and keys
- configuration and feature flags
- source code and build artifacts
- audit logs
- availability-critical resources
- tenant isolation data

Controls:

- identity and access
- input protection
- network protection
- data protection
- isolation
- observability
- supply chain
- change control
