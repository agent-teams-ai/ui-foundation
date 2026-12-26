# UI Foundation

Product-neutral, selectively consumable foundation for reusable user interfaces.
Independent of Agent Teams, its backends, its design/branding and its business
entities.

## Direction

Provide reusable accessible interaction mechanisms, design tokens and compatible
presentation adapters/components, with optional headless behavior. Prefer existing
qualified open-source primitives and renderer libraries over rebuilding them.
A UI kit can be one package family; the foundation is not a new UI framework,
universal renderer, design editor or application-wide state manager.

The repository owns only neutral UI capabilities. It does not own application
screens, authentication, membership, authorization decisions, business state,
product navigation, deployment or commercial logic. Consumers can select just
the packages they need; no mandatory dependency on a product, browser renderer,
desktop shell or native runtime.

## Shared components and independent brands

Start with [shared themes and product UI](docs/architecture/shared-themes-and-product-ui.md)
to decide whether a change belongs in a product, a shared contract or a
renderer adapter.

## Packages

- [`@agent-teams/ui-theme`](packages/theme/README.md): color roles, validation,
  contrast check and DTCG conversion in plain TypeScript.
  [On npm](https://www.npmjs.com/package/@agent-teams/ui-theme).
- [`@agent-teams/electron-shell`](packages/electron-shell/README.md): serves a
  packaged web app in Electron with a strict content policy and a locked-down
  window. It has no UI dependencies and its own version.
  [On npm](https://www.npmjs.com/package/@agent-teams/electron-shell).
- [`@agent-teams/ui-tamagui`](packages/ui-tamagui/README.md): text field, dialog
  and button for web, Electron and Expo, built on Tamagui.
  [On npm](https://www.npmjs.com/package/@agent-teams/ui-tamagui).

The [UI packages plan](docs/architecture/ui-packages-plan.md) describes the rest,
and [Package releases](docs/architecture/releases.md) describes publication.

## Related owners

- [Agent Teams Frontend](https://github.com/agent-teams-ai/agent-teams-frontend):
  product client applications, Workspace, product UI and client preferences.
- [Management](https://github.com/agent-teams-ai/agent-teams-management):
  reusable administration domain, SDK and functional admin UI, optionally
  consuming UI Foundation. No reverse dependency.
- [Get Modular](https://github.com/agent-teams-ai/get-modular):
  applicable module composition contracts; no duplicate loader here.
- [Extension Foundation](https://github.com/agent-teams-ai/extension-foundation)
  and [Live Module Updates](https://github.com/agent-teams-ai/live-module-updates):
  extension admission and update mechanisms in their qualified scopes.

## Development

Install the root and the packages with `pnpm install --frozen-lockfile --ignore-scripts`
and build the packages, because the type-aware rules read their declarations.
Then `pnpm lint` and `pnpm format:check` in the root check all packages with
[Stack Toolchain](https://github.com/agent-teams-ai/engineering-foundation/blob/main/packages/stack-toolchain/README.md).
The tests of each package are described in its README.

## SDK engineering

The packages follow the [Universal SDK engineering standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md), embedded profile. The [private Combobox experiment](docs/research/ui-foundation-plan.md#private-combobox-experiment) records bounded packed-consumer evidence; it qualifies no package. What was checked for each package is in its adoption record: [theme](packages/theme/README.md#adoption-record), [components](packages/ui-tamagui/README.md#adoption-record) and [Electron shell](packages/electron-shell/README.md#adoption-record).

## License

[Apache-2.0](LICENSE)

## Start here

- [Architecture and ownership](docs/architecture/vision.md)
- [Decisions](docs/decisions/README.md) and [UI packages plan](docs/architecture/ui-packages-plan.md)
- [Repository bootstrap and Docs Protocol](BOOTSTRAP.md)
- [Agent instructions](AGENTS.md)
- [Central ecosystem map](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/ecosystem-vision.md)

**Status:** Tamagui, the packages and the Apache-2.0 license are selected
(2026-12-25). All three packages are on npm. The theme and the components are released
together. The frontend template installs all three.
