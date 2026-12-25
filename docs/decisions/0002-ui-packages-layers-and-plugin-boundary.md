---
id: ADR-0002
type: adr
status: accepted
owner: ui/maintainers
summary: Split the library into packages, keep products responsible for brand and logic, and define when code becomes shared.
---

# ADR-0002: UI packages, layers and plugin boundary

Accepted by the owner on 2026-12-25.

## Context

Products should install the library from npm, set their brand and update by
version instead of copying code. Without a rule for what is shared, the library
would collect props and components that serve one product.

## Decision

Public npm packages under Apache-2.0, all in this repository:

| Package | Content | Depends on |
| --- | --- | --- |
| `@agent-teams/ui-theme` | Color roles, validation, contrast, DTCG conversion | Nothing |
| `@agent-teams/ui-tamagui` | Components, Tamagui config and theme styles | `ui-theme`, React, Tamagui, optionally React Native |
| `@agent-teams/electron-shell` | `app://` protocol, content policy, safe window | Electron only |

The first product consumer of all three is the TypeScript frontend template.
Independent consumers here are `fixtures/theme-only` for `ui-theme`, and later
`fixtures/compact` and `fixtures/touch` for both UI packages. The Electron shell
is checked by the consumer in its own tests.

The two UI packages are released together with the same version. The Electron
shell has its own version.

| Layer | Content | Home |
| --- | --- | --- |
| Shared UI | Behavior, accessibility, sizes, theme roles | This repository |
| Shared logic without UI | Operations and state used by several products, without React or Tamagui | A package of the owner of that logic |
| Product | Brand, light or dark choice, texts, validation, operations, navigation, screens, provider | The product repository |

- The library has no texts of its own. Labels come through props.
- Token values belong to the product, in DTCG files processed by Style Dictionary.

**When code becomes shared:**

1. Clearly common code starts in the library if a second consumer is named and
   two independent fixtures check the behavior.
2. Everything else starts in a product and moves when a second product needs the
   same behavior. A similar look is not enough.
3. New props follow the same rule. A prop for one product goes back to it.
4. The old copy is removed in the same work.

**Plugins:** an ordinary plugin describes fields and actions as data. The
application renders them with these components and checks permissions itself. An
isolated plugin screen receives a `Theme` as plain data. `ui-tamagui` is not a
plugin API, otherwise each breaking minor would affect installed plugins. Form
schemas, component registries and loaders have other owners.

## Consequences

- A theme-only consumer installs one package and no React.
- A color outside the shared roles stays in the product, which also checks it.
- While versions are `0.x`, a breaking change is a minor release with a changelog
  and a migration note.
