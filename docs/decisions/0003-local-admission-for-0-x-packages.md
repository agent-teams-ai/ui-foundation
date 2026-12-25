---
id: ADR-0003
type: adr
status: accepted
owner: ui/maintainers
summary: Admit 0.x packages through a local decision and repository checks, without central admission.
---

# ADR-0003: Local admission for 0.x packages

Accepted by the owner on 2026-12-25.

## Context

[Bootstrap](../../BOOTSTRAP.md) required central organization admission before
the first package. For small `0.x` libraries this costs more than it protects.

## Decision

A `0.x` package is admitted here when:

1. An accepted decision names the package, its boundary and its consumers.
2. It follows the [Universal SDK standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md),
   profile E (embedded library), and its README has an adoption record: public
   contract, what was checked and what was not.
3. It has its own lock file, `LICENSE`, `README` and `CHANGELOG`, and the
   `sdk:check` and `sdk:pack` commands.
4. CI runs `sdk:check` for each change to the package. This includes installing
   the packed archive in an independent consumer and rejecting invalid input.

The standard is a set of build and check rules, not a runtime dependency.

## Consequences

- Central admission is not connected now. Connecting it later also means agreeing
  the type check exception in [ADR-0001](0001-tamagui-as-the-single-ui-base.md).
- This does not change branch protection or required checks.
