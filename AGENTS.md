# Agent navigation

**Live-update-first:** before applicable module design, implementation or review,
read the [organization rule and maintained executable examples](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md#live-update-first-start-here).
Check their current source, contracts and qualification before using them.

Read [README](README.md), [decisions](docs/decisions/README.md),
[UI packages plan](docs/architecture/ui-packages-plan.md) and
[BOOTSTRAP](BOOTSTRAP.md). Follow the
[organization Engineering Quality Standard](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md)
and [ecosystem vision](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/ecosystem-vision.md).
Follow the [Universal SDK engineering standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md) when defining independently consumable UI packages. Keep private experimental evidence distinct from production SDK admission; of the packages here only the Electron shell is on npm. The [Electron shell](packages/electron-shell/README.md#adoption-record) keeps its own adoption record and checks.

- UI Foundation is product-neutral. No dependency on Agent Teams Frontend,
  Management, Identity, Platform, Orchestrator or Runtime; no product resource
  models, permissions, backend SDK or credentials in neutral packages.
- Reuse qualified established UI/accessibility mechanisms. No universal
  renderer, homemade framework, global app store or duplicate module engine.
- Separate neutral headless contracts/behavior, tokens and actual
  renderer-specific artifacts where independent use justifies it. Do not
  impose a DOM/React Native dependency on a headless artifact.
- Respect accessibility, localization, input/focus, theming, lifecycle and
  renderer compatibility. A hidden button never enforces backend authority.
- Use published contracts and narrow composition boundaries. Preserve
  Get Modular, Extension Foundation and LMU ownership; arbitrary custom
  third-party UI requires qualified isolation owned by the host.
- Compare alternatives with complexity, reliability, confidence /10 and
  scoped handwritten LOC; critique twice before dependent implementation.
  Qualify the same packed neutral artifacts with independent consumers,
  including an application with no Agent Teams or Management code.
- Follow BOOTSTRAP before production source or Docs adoption. No placeholder
  packages, guessed version pins or invented qualification evidence. The
  adoption records of the packages are in their README:
  [theme](packages/theme/README.md#adoption-record) and
  [components](packages/ui-tamagui/README.md#adoption-record).

<!-- agent-teams-docs:route/v1 begin -->
Use [.agents/skills/docs-authoring/SKILL.md](.agents/skills/docs-authoring/SKILL.md) for documentation.
<!-- agent-teams-docs:route/v1 end -->
