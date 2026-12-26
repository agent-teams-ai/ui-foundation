# Repository bootstrap and documentation

UI Foundation contains architecture and research documents, private
experiments and three packages: [theme](packages/theme/README.md),
[components](packages/ui-tamagui/README.md) and
[Electron shell](packages/electron-shell/README.md). The [Combobox study](docs/research/ui-foundation-plan.md#private-combobox-experiment)
examines interactions. The [dense screen stand](experiments/dense-screen/README.md)
measures Tamagui against plain DOM. Follow each experiment's own reproduction
instructions. The root `pnpm check` validates documentation
only. Each package has its own lock file, `pnpm sdk:check` and workflow.
New packages follow [package admission](#package-admission).

## Documentation: portable mode

Use the exact development dependency `@agent-teams/docs-protocol@0.7.1`, the
committed native `pnpm-lock.yaml` and this repository's `docs.config.yaml`.
The local profile owns document types, metadata, owners, templates and indexes.
Ordinary documentation work does not require a managed Cohort, an organization
admission receipt or an update in another repository.

Use Node from `.node-version` (the manifest also permits the patched Node 24
line) and the exact pnpm version in the root [packageManager field](package.json).
Use each fixture’s own pin when working inside it.

```sh
pnpm install --frozen-lockfile --ignore-scripts --engine-strict
pnpm check
pnpm docs:info -- --json
pnpm docs:find -- --text "UI Foundation" --json
pnpm docs:context -- --max-documents 5 --json
```

For new documents, follow the checked
[authoring Skill](.agents/skills/docs-authoring/SKILL.md): discover existing
material, preview creation, inspect the result and apply that exact plan digest.
If the result requires a manual index link, add its exact link to the indicated
index, then run `pnpm check` again. Existing documents are edited in place and
checked against the same complete catalog.

The ordinary [Documentation workflow](.github/workflows/docs.yml) installs the
frozen dependency graph, checks the actual catalog and agent route, exercises
search and context, and previews creation without mutation. It also copies the
profile and documents to a temporary directory, creates a document with the
preview's exact digest, adds the returned index link, validates and finds the
new document, and verifies rejection of invalid owner metadata. Its Bash step
only coordinates the installed CLI and disposable files; it implements no
second authoring or validation engine. The temporary fixture is removed after
both successful and failing runs.

This is bounded repository evidence for the exact artifact and tested runtime,
not general qualification of other consumers, managed mode or production UI
packages. The initial hosted pilot installed the artifact and generated the
native lock, then rejected noncanonical agent instructions; those instructions
are corrected here. PR and resulting-main CI establish the current result.

## When managed mode is needed

A future requirement for centrally enforced documentation policy or special
admission evidence can opt this repository into the existing managed route.
That work must select a compatible qualified artifact, verify package origin,
install its own reviewed workflow and profile, and qualify the required checks
before claiming managed admission. Existing mandatory checks in managed
repositories remain in force until their replacement is qualified.

- [Portable Docs Protocol guide](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/reference/open-source-docs-protocol.md)
- [Portable package and managed adapter boundary](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/decisions/0043-new-only-portable-documentation-package-boundary.md)
- [Portable-first onboarding, Central #515](https://github.com/agent-teams-ai/.github/issues/515)
- [Managed admission contract](https://github.com/agent-teams-ai/.github/blob/main/docs/repository-admission.md#admission-contract)

## Package admission

While a package is `0.x`, it is admitted locally:
[ADR-0003](docs/decisions/0003-local-admission-for-0-x-packages.md) lists the
conditions. Central admission is not connected now. When it is, use the route
below.

Select a real bounded first capability, its public contract and independent
fixture consumers, then the exact compatible FMS/CMS/Engineering Foundation
profile, toolchain and native package-manager lock through the
[organization admission route](https://github.com/agent-teams-ai/.github/blob/main/docs/repository-admission.md#new-repository-bootstrap).
Follow the [Engineering Quality Standard](https://github.com/agent-teams-ai/.github/blob/main/docs/engineering-quality-standard.md)
and its strict TypeScript policy for new JavaScript-runtime implementation.

Keep UI Foundation product-neutral and selectively consumable. Choose actual
renderer and accessibility evidence for the capability; do not copy unrelated
backend dependencies or build a second module engine. Public independently
consumed contracts remain separate from their implementations at real package
boundaries. Build, pack, install, conformance, complete quality checks, owner
identity and production CI remain separate evidence from documentation setup.

- [Immutable FMS v1.1](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/feature-module-standard/v1.1.md)
- [Get Modular consumer guidance](https://github.com/agent-teams-ai/get-modular/blob/main/docs/guides/consumer-quickstart.md)
- [Foundation consumer adoption](https://github.com/agent-teams-ai/engineering-foundation/blob/main/docs/development/consumer-adoption.md)
