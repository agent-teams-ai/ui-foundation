---
id: research.ui-foundation-plan
type: study
status: superseded
owner: "ui/maintainers"
summary: Research and qualify independent UI mechanisms before selecting production packages.
---

# UI Foundation research and qualification

Status: history. The renderer and packages are selected in the
[decisions](../decisions/README.md); current work follows the
[UI packages plan](../architecture/ui-packages-plan.md). The text below records
the state before that choice. The Combobox experiment on Zag stays as evidence
and is not a candidate for the library.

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

Follow the organization [Universal SDK engineering standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md) when a production embeddable package is selected. The current private Combobox experiment supplies bounded same-artifact evidence in independent Web Hosts; its private same-release fixture does not select a public SDK contract, production package or supported renderer profile.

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

UI Foundation's decision remains narrower and independent: identify which interaction semantics are genuinely framework-neutral, then qualify one accessible interaction in two independently wired Hosts. Zag's cross-framework state machines are a candidate for the bounded behavior spike; Ark and the React-specific libraries are possible renderer adapters only. No production dependency is selected or adopted by this link.

The first fixture should prove one concrete interaction (Dialog or Combobox, selected by actual consumer need), including keyboard and screen-reader behavior, focus/portal lifecycle, localization/RTL where relevant, repeated mount/unmount, resource cleanup and a usable Host control after removal. Compare the smallest viable existing library with direct native Host implementation; keep a library only if it materially reduces repeated implementation while preserving the neutral boundary. Do not add a generic widget lifecycle, universal renderer or framework package to the neutral core.

## Private Combobox experiment

The current assigned P0 slice is an editable, filterable Combobox in two Web
Hosts. `experiments/combobox-web` contains a private same-release fixture over
Zag's existing machine and vanilla DOM bindings. It is a research implementation,
not selection of a production renderer, package family or stable public SPI.
The first-production-admission requirements in BOOTSTRAP remain open. Its
locally packed archive is never published; neither Host is an Agent Teams
product integration or a second independent SPI implementation.

The produce catalogue owns a form, selection output and a second independent
picker. The department administration view owns asynchronous options, request
cancellation, RTL direction and removal/recovery policy. Both use neutral data
and independently written composition code. Neither imports Agent Teams,
Management, backend clients, credentials or a shared Host helper. The adapter
owns its DOM subtree, overlay portal and Zag subscription; the Host explicitly
places focus on its recovery control after removal. No renderer isolation or
authorization claim is made by hiding or removing the widget.

### Bounded alternatives and two critique rounds

These estimates concern this disposable interaction and its qualification, not
a production UI kit. U is confidence in fitness, N expected scoped reliability
and C complexity; all are ordinal judgments out of 10. P is incremental
handwritten integration code, T tests and fixture/tooling code. Generated locks,
dependencies, documentation, native implementations, manual assistive-technology
testing and production admission are excluded. Time assumes one experienced
engineer and focused review; estimate confidence is moderate.

| Approach | P / T estimate | Engineer-days | U / N / C | Falsifying boundary |
| --- | --- | --- | --- | --- |
| Zag machine with a small vanilla Web adapter; current experiment candidate | 250–400 / 450–800 LOC | 2–4 | 7 / 7 / 5 | The same packed adapter must work in both independently installed Hosts and release owned resources |
| Native HTML select with Host-owned data updates | 80–160 / 250–450 LOC | 1–2 | 5 / 8 / 2 | Prefer this if editable filtering is unnecessary; it does not provide the experiment's editable query interaction |
| Existing React Aria Combobox within React Hosts | 180–320 / 450–800 LOC | 2–4 | 5 / 8 / 5 | Appropriate only if the consumers select React; that prerequisite is deliberately unresolved here |

The conditional recommendation is to measure the Zag candidate for these two
uncommitted Web Hosts. The strongest counterexample is a simple native select:
when a consumer does not need editable filtering, its smaller integration may
be preferable. This experiment does not establish comparative superiority,
screen-reader compatibility or production suitability. The broader
source-backed alternatives remain in the Frontend comparison linked above and
the [integrated research owner record](https://github.com/agent-teams-ai/engineering-research/blob/main/docs/studies/agent-teams-live-platform-integrated-roadmap-2026-12-04.md).

Two self-critique rounds preceded dependent implementation; independent review
is a separate PR requirement and is not claimed by this record:

1. **Ownership and packaging:** two copies of one app would give weak evidence.
   The fixtures therefore have different state, data and lifecycle owners,
   separate manifests and native locks, fresh independent installation roots and
   independently stated expected outputs. One tarball is packed once, hashed and
   installed into both roots. Bundling rejects any import repaired from the
   source checkout or another Host. This proves a reusable adapter boundary
   within one release, not independently versioned public contracts.
2. **Recovery and accessibility:** reusing a DOM-aware machine does not prove a
   DOM-free core, native UI or assistive-technology certification. Keep this a
   Web adapter; use Zag's existing keyboard/accessibility behavior rather than
   another state machine. Check observable keyboard, focus, ARIA relationships,
   owned portal/listener cleanup and Host recovery in a real browser. Keep
   manual screen-reader, touch, visual/theming, locale text and additional
   renderer qualification explicitly open.

### Exact inputs and executable matrix

The experiment pins `@zag-js/combobox` and `@zag-js/vanilla` to `1.49.0`.
Primary source is the [Zag vanilla adapter and machine snapshot](https://github.com/chakra-ui/zag/blob/d722f29f78431da0c2c564904ab852aaf1d0f03b/examples/vanilla-ts/src/combobox.ts),
with the [vanilla package manifest](https://github.com/chakra-ui/zag/blob/d722f29f78431da0c2c564904ab852aaf1d0f03b/packages/frameworks/vanilla/package.json)
and [Combobox package manifest](https://github.com/chakra-ui/zag/blob/d722f29f78431da0c2c564904ab852aaf1d0f03b/packages/machines/combobox/package.json).
Those packages declare MIT; no license for a production UI Foundation package
is selected here. Tooling uses strict TypeScript `7.0.2`, pnpm `11.28.10`,
`@types/node@24.19.4`, [Playwright `1.65.2`](https://github.com/microsoft/playwright/releases/tag/v1.65.2)
and [esbuild `0.28.2`](https://github.com/evanw/esbuild/releases/tag/v0.28.2).
Native locks record the actual package graph and integrity. CI uses the
repository's exact `.node-version` and Playwright's bundled Chromium revision;
neither an esbuild transpilation nor a green documentation check replaces the
strict compiler or browser suite.

| Boundary | Observable acceptance |
| --- | --- |
| Same artifact, separate consumers | Build and pack once; identical archive SHA-256 and installed package bytes; two frozen native installs in fresh roots; strict compilation of public imports and actual bundles without checkout fallback |
| Keyboard and accessible relationships, each Host | Named combobox/listbox, matching controls and active-descendant IDs, ArrowDown selection, one callback, closed popup and retained input focus |
| Escape and empty filter, each Host | Escape does not commit; empty result status is visible to the accessibility tree and Enter cannot select a nonexistent item |
| Removal and remount, each Host | Twelve cycles remove the owned portal, return focus to Host recovery, avoid callbacks from a detached old input and permit one fresh selection; recovery still works |
| Catalogue isolation | Disabled choice is not keyboard-highlighted; choosing and retaining the second picker does not mutate the first picker |
| Administration data/lifecycle | Host-supplied asynchronous options are selectable with RTL propagation; removing the picker cancels its pending request before remount and an old response cannot populate the new picker |

Eleven browser scenarios must complete; a partial inventory fails. The driver
writes `.qualification/evidence.json` only after all scenarios pass, recording
the tested Git revision, clean/modified source state, actual runtime/browser,
archive hash, both bundle sizes and each scenario. Output is generated evidence,
not a checked-in success receipt. CI prints the same record in its job log.
No product E2E, arbitrary plugin isolation, manual screen-reader, native, SSR,
other-browser, complete localization or visual/theme claim follows from it.

The [first hosted run](https://github.com/agent-teams-ai/ui-foundation/actions/runs/47546336497)
passed the initial keyboard, Escape and empty-filter cases, then exposed a
lifecycle-test sequencing error: after remount it sent another ArrowDown before
Zag's opening highlight had been published and selected Apple rather than Kiwi.
The [source-pinned machine](https://github.com/chakra-ui/zag/blob/d722f29f78431da0c2c564904ab852aaf1d0f03b/packages/machines/combobox/src/combobox.machine.ts)
schedules that initial highlight on a frame. Tests now assert each expected
active-descendant before the next action, retaining the expected item, callback
count and full scenario inventory; they do not add sleeps or retries. Rapid key
bursts before the first rendered highlight remain unqualified counterevidence,
not a repaired production behavior or a reason to erase the failed run.
The [second hosted run](https://github.com/agent-teams-ai/ui-foundation/actions/runs/47546806891)
passed seven scenarios and found that the administration popup covered the
Host's remove button. Both Hosts now place their own controls before the picker;
the tests keep ordinary pointer clicks and the same focus/recovery assertions.

From `experiments/combobox-web`, with the repository's supported Node and exact
pnpm:

```sh
pnpm install --frozen-lockfile --ignore-scripts --engine-strict
pnpm exec playwright install chromium
pnpm check
```

After an intentional fixture change, `pnpm refresh:consumer-locks` creates both
consumer locks from the newly packed artifact using the native package manager
and runs the same full qualification. Review those locks, then run `pnpm check`
again; ordinary checks and CI cannot refresh them. A machine that cannot download
or launch the pinned Chromium has no browser witness. Strict compilation and
successful packing/installing remain partial evidence; use the hosted job for
the complete qualification instead of recording a local browser success.

The `Combobox experiment` workflow always classifies the full merge-base-to-head
change with the trusted base's small input map, including deleted paths and both
sides of renames. Experiment code, fixture/consumer locks, tests, accepted
boundary/plan, toolchain, workflow and selector inputs select the suite; unknown
paths, incomplete history and the initial absence of a reviewed selector select
the complete suite. Only mapped unrelated documentation changes can omit it.
The always-evaluated result fails for missing classification or a selected
failed/cancelled/skipped job. Deterministic selector cases and a disposable Git
history exercise these decisions through the actual PR/push CLI, including an
earlier implementation change followed by a docs-only latest commit;
the initial PR uses the full bootstrap route, not self-authorized omission.
No existing required check or protection setting is removed or changed.
