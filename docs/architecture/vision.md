---
id: architecture.vision
type: architecture
status: active
owner: "ui/maintainers"
summary: Own the neutral UI foundation and its consumer boundaries.
---

# UI Foundation architecture and ownership

Owner-selected product-neutral repository boundary, 2026-12-02. The renderer,
packages, license and version line were selected on 2026-12-25, see
[decisions](../decisions/README.md) and the [UI packages plan](ui-packages-plan.md).

## Layers and allowed dependencies

| Layer | Owns | Does not own |
| --- | --- | --- |
| Neutral interaction | Accessible, reusable widget state/behavior and optional headless interfaces | Product data, account/session authority, application-wide state |
| Design primitives | Neutral tokens, theming contracts, typography/spacing/color conventions, localization/accessibility extension seams | Agent Teams brand, organization preferences or app navigation |
| Renderer adapters | Actual Web or other qualified renderer components, bindings, lifecycle and accessibility behavior | Universal rendering promise, backend API calls, native privilege grants |
| Optional UI kit | Reusable controls/forms/dialogs/tables/layout built from qualified primitives | Members, billing, agents, tasks, product-specific settings or business validations |
| Desktop shell (`electron-shell`) | Serving a packaged web application in Electron with a strict content policy and a locked-down window, see [why it is here](ui-packages-plan.md#electron-shell) | IPC, user permissions, keys, menus, application updates and signing |
| Product feature UI (external) | Management admin modules and Agent Teams Frontend workspace, product UX and client state | Reimplementation of neutral primitives without a concrete reason |

Illustrative dependency graph (not a required package graph):

```mermaid
flowchart TD
  Front["Agent Teams Frontend"] --> UI["UI Foundation"]
  Front --> Mgmt["Management UI modules"]
  Mgmt --> UI
  External["Independent application"] --> UI
  External --> Mgmt
  UI --> Existing["Qualified external UI/accessibility libraries"]
```

No arrow from UI Foundation to a consuming product. Neutral core can be
imported without a renderer, product, network service or composition host
where that profile is claimed. Web components may depend on a compatible
browser renderer; native implementations must qualify separately. Share
source, behavior or tokens across platforms where practical; do not claim
one binary, component or layout works everywhere from a headless test.
Product-specific tokens and presentation policy remain in their product.

Prefer small independently consumable package families by responsibility,
not one package per button or a generic library collection. Reuse existing
libraries before authoring replacements. Keep optional composition adapters
at the outer boundary; [Get Modular](https://github.com/agent-teams-ai/get-modular)
owns applicable composition. [LMU headless/custom UI](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/headless-plugins-and-ui.md)
and [Extension Foundation](https://github.com/agent-teams-ai/extension-foundation)
own qualified replacement/trust/distribution boundaries. The host owns
plugin admission, action authorization, renderer isolation and lifecycle;
UI Foundation does not own arbitrary code execution or a universal plugin API.

## Consumer boundaries

[Management](https://github.com/agent-teams-ai/agent-teams-management) owns
functional admin UI, headless feature logic and domain SDKs.
[Agent Teams Frontend](https://github.com/agent-teams-ai/agent-teams-frontend)
owns Workspace, application shell, product views and target-specific adapters.
SaaS/private contributions stay in [Platform](https://github.com/agent-teams-ai/agent-teams-platform).
Each can use a compatible subset of UI Foundation. Other projects may use
UI Foundation without those products. Keep the public dependency closure
and examples free from Agent Teams-specific types, brand and endpoints.
See [the owner-selected frontend split](https://github.com/agent-teams-ai/agent-teams-management/blob/main/docs/architecture/vision.md#owner-selected-frontend-repository-boundaries-2026-12-02).

## Qualification boundary

The [UI packages plan](ui-packages-plan.md) lists the stages and open risks.
Prove actual packed artifact exports, dependencies, independent consumers,
keyboard/touch/focus/accessibility, localization, responsive behavior,
theme override and lifecycle in claimed renderers. Product integration
and production admission remain separate. Do not implement features solely
to fill a diagram.
