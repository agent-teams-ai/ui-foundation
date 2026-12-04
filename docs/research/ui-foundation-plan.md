---
id: research.ui-foundation-plan
type: study
status: proposed
owner: "ui/maintainers"
summary: Research and qualify independent UI mechanisms before selecting production packages.
---

# UI Foundation research and qualification

Status: planned. The independent owner boundary is accepted; no UI framework,
renderer, package design or implementation is selected.

| Priority | Research | Required output |
| --- | --- | --- |
| P0 | Existing headless and accessible widgets; e.g. React Aria, Radix, Zag, other appropriate renderer libraries | Current primary-source comparison of licenses, maintenance, a11y, native/DOM coupling, composability, bundle and portability; choose reuse rather than a framework rewrite |
| P0 | Neutral headless interaction and tokens | Decide what is genuinely portable, public contract/implementation and optional renderer boundaries; compare existing design-token formats and theme/locale extension |
| P0 | First independent fixture capability | Select one useful interaction (e.g. dialog/form or menu with focus and validation), test keyboard/touch, state transitions, errors and lifecycle; independently wire a generic application and a separate admin-like host with no Agent Teams code |
| P1 | Compatible Web/Desktop/Mobile profiles | Compare shared browser components and native presentation using common headless contracts/tokens; record actual platform support, renderer constraints and bundle costs, not a universal rendering claim |
| P1 | Composable feature UI | Evaluate explicit UI slots/semantic contributions and customizable host-owned presentation using existing LMU/Get Modular research; test lazy loading, repeated mount/unmount, focus, overlay/portal disposal, compatibility and isolation only for the selected renderer and scope |
| P1 | Delivery | Design exact package/export and optional peer closure, packed install in independent consumers, release/versioning and accessibility/visual regression routes; reuse Engineering Foundation checks |

For each substantive option give complexity (10 hardest), expected reliability
and confidence /10, estimated scoped handwritten production LOC and clear
assumptions. Retain rejected options, two critique rounds and primary-source
evidence in [Engineering Research](https://github.com/agent-teams-ai/engineering-research).
Do not invent package versions or claim a comparison has executed.

Start foundation-first, without waiting for a product UI. Test the same packed
neutral artifacts in independently wired consumers; at least one must have
no Management/Agent Teams dependency. Verify no accidental product or renderer
imports in neutral exports. Exercise qualified actual renderer profiles,
including accessibility and localization. Later Management and Frontend
adoption supplies its own integration and E2E evidence. Product feature UI
and unrelated backend capabilities are outside scope.

Where a consumer selects a live contribution profile, qualify its neutral
interaction behavior in an actual supported renderer: retained or explicitly
reset focus, owned overlay and portal disposal, subscription/resource cleanup,
and a usable host control after contribution removal. The product Host retains
admission, grants, command/data custody and recovery policy. This is additional
evidence for the selected profile; it does not require every primitive to expose
a plugin lifecycle. The proposed independent Select/Combobox experiment in
[UI Foundation PR #3](https://github.com/agent-teams-ai/ui-foundation/pull/3)
remains a bounded interaction candidate, not proof of an arbitrary plugin
renderer.

See [BOOTSTRAP](../../BOOTSTRAP.md) before package/tooling adoption; use
[Management's client research](https://github.com/agent-teams-ai/agent-teams-management/blob/main/docs/research/management-reuse-plan.md#client-settings-and-distribution-boundary)
and [LMU presentation research](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/headless-plugins-and-ui.md)
rather than duplicate them.


## Shared headless candidate evidence — 2026-12-04

Frontend PR #5 now consolidates the source-pinned advisory comparison of [Zag, Ark UI, React Aria Components, Radix Primitives and Headless UI](https://github.com/agent-teams-ai/agent-teams-frontend/pull/5). Reuse that source inventory rather than maintaining a second competitor table here.

UI Foundation's decision remains narrower and independent: identify which interaction semantics are genuinely framework-neutral, then qualify one accessible interaction in two independently wired Hosts. Zag's cross-framework state machines are a candidate for the bounded behavior spike; Ark and the React-specific libraries are possible renderer adapters only. No dependency is selected or adopted by this link.

The first fixture should prove one concrete interaction (Dialog or Combobox, selected by actual consumer need), including keyboard and screen-reader behavior, focus/portal lifecycle, localization/RTL where relevant, repeated mount/unmount, resource cleanup and a usable Host control after removal. Compare the smallest viable existing library with direct native Host implementation; keep a library only if it materially reduces repeated implementation while preserving the neutral boundary. Do not add a generic widget lifecycle, universal renderer or framework package to the neutral core.
