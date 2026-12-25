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
renderer adapter. The [private theme experiment](experiments/theme-contract/README.md)
installs one packed artifact into two separate consumers. Each supplies its
own brand and local component styles. The proposed API remains experimental.

## Packages

- [`@agent-teams/electron-shell`](packages/electron-shell/README.md): serves a
  packaged web app in Electron with a strict content policy and a locked-down
  window. It has no UI dependencies and its own version. Not published yet.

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

## SDK engineering

The future portable UI library will follow the [Universal SDK engineering standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md), selecting the embedded profile and the renderer-specific evidence that applies to its actual boundary. The [private Combobox experiment](docs/research/ui-foundation-plan.md#private-combobox-experiment) records bounded packed-consumer evidence. No UI package is released or qualified. The Electron shell keeps its own [adoption record](packages/electron-shell/README.md#adoption-record).

## Start here

- [Architecture and ownership](docs/architecture/vision.md)
- [Research and qualification plan](docs/research/ui-foundation-plan.md)
- [Repository bootstrap and Docs Protocol](BOOTSTRAP.md)
- [Agent instructions](AGENTS.md)
- [Central ecosystem map](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/ecosystem-vision.md)

**Status:** owner-selected repository boundary (2026-12-02), documentation
and a private [two-Host Combobox research experiment](docs/research/ui-foundation-plan.md#private-combobox-experiment).
The Electron shell is the first package. No production renderer, UI package/API
or supported UI runtime profile is yet released or qualified.
Use the foundation-first research and admission sequence.
