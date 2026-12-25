---
id: research.headless-cross-platform-seams
type: study
status: superseded
owner: "ui/maintainers"
summary: Qualify neutral UI behavior, web widget adapters, native presentation and plugin-compatible host surfaces without coupling product capabilities to React or inventing a universal renderer.
---

# Framework-neutral UI Foundation and cross-platform presentation seams

**Superseded on 2026-12-25.** [ADR-0001](../decisions/0001-tamagui-as-the-single-ui-base.md) selects Tamagui for web, desktop and mobile instead of Zag and Ark, and defines where `skipLibCheck` is allowed. [ADR-0002](../decisions/0002-ui-packages-layers-and-plugin-boundary.md) defines the packages and the plugin boundary. The recommendation and gates below are history.

**Evidence review:** 2026-12-03. **Status at that time:** proposed research/qualification design, **not** a framework decision, approved production package, implementation or plugin SDK. The accepted [UI Foundation ownership](../architecture/vision.md), [research plan](ui-foundation-plan.md), [organization ecosystem map](https://github.com/agent-teams-ai/.github/blob/main/docs/architecture/ecosystem-vision.md), [Get Modular](https://github.com/agent-teams-ai/get-modular/blob/main/docs/guides/consumer-quickstart.md), [Extension Foundation](https://github.com/agent-teams-ai/extension-foundation/blob/main/docs/architecture/extension-model.md) and [LMU headless UI direction](https://github.com/agent-teams-ai/live-module-updates/blob/main/docs/architecture/headless-plugins-and-ui.md) retain their owners and constraints.

## Recommendation

**Select Zag.js + Ark UI as the first *Web interaction* qualification candidate; compare the same fixture against Base UI and React Aria before production adoption.** Do not turn that Web recommendation into a universal UI-runtime requirement or promise native iOS/Android support. Preserve portable *semantic behavior and design tokens* independently of renderer. A custom UI widget may use Zag's DOM-oriented machine behind a Web adapter; the optional native adapter renders its own controls when the DOM machine cannot be used. Keep a simple button simple; do not add an abstract state machine or public port for every control.

The old [Radix-heavy personal-account desktop source](https://github.com/777genius/agent-teams-ai/blob/main/package.json) is neither the dependency baseline nor a **selection bonus**. Any Radix candidate must win the same tests, agent-code-generation workload and real scope costs as alternatives.

## Separate the meanings of headless

| Concern | Portability claim | Correct owner |
| --- | --- | --- |
| Pure reusable semantic interaction state (e.g. a local field selection model, normalized action outcome) | Can be renderer- and DOM-free *if real consumers justify extracting it* | UI Foundation **only** if product-neutral; product-specific behavior stays in its product/Management |
| Accessible Web widget mechanics (focus, keyboard roving, ARIA, DOM event handling, popover placement, overlay lifecycle) | Framework-neutral **across supported DOM adapters**, not native-mobile neutral | UI Foundation's Web-specific module using a qualified library such as Zag/Ark |
| Visual style and themes | DTCG-style neutral token data transformed for Web CSS/native styles; product brand/layout decisions are external | UI Foundation owns neutral tokens; consumer owns product theme |
| Rendered components | Compatible React Web, future Vue/Svelte or native UI implementations with actual qualification | UI Foundation owns **optional** neutral reusable kit/adapters, not product screens |
| Headless product feature, plugin capability or backend action | Independent of all widget libraries, DOM, React and Electron | Product capability owner, Get Modular composition, EF trust, LMU replacement; **not** UI Foundation |
| Optional plugin-proposed semantic form/card or custom view | Host maps approved presentation intent onto its own controls, or isolates custom code under an admitted profile | Product extension Host and existing EF/LMU/GM owners, not a UI Foundation plugin loader |

**Critical limitation:** Zag's machines are framework-agnostic but most widget machines explicitly interact with the **DOM**. Ark UI supplies separate React/Vue/Solid/Svelte component APIs, not one identical JSX artifact. React Native has no DOM/HTML/CSS, so transplanting Ark Web widgets into native screens is not a supported claim. Sources: [Zag introduction](https://zagjs.com/overview/introduction), [Ark architecture](https://ark-ui.com/docs/overview/about), [Expo FAQ](https://docs.expo.dev/faq/).

## Neutral library design: dependency rule, not package count

Illustrative logical roles (not mandated npm packages; split only after independently used artifacts make it worthwhile):

```mermaid
flowchart TD
  Test[Independent consumer A or B] --> Web[Optional DOM Web UI kit/adapters]
  Test --> Native[Optional native UI implementation]
  Test --> Tokens[Neutral tokens]
  Web --> Tokens
  Native --> Tokens
  Web --> Zag[Qualified Zag and Ark]
  Native --> NativeControls[Qualified native controls]
  Web -. only where proven necessary .-> Pure[Optional small pure neutral interaction]
  Native -. only where proven necessary .-> Pure
  Product[Frontend or Management features] --> Web
  Product --> Native
  Product --> Tokens
  Product -. not an import edge .-> Ports[Product-owned semantic actions]
```

- **Core/tokens:** no `react`, `react-native`, DOM globals, `@ark-ui/react`, backend SDK, product models, GM/EF runtime or Electron import in claimed neutral packages. A reusable token **format** may follow the stable [DTCG 2025.10 Community Group specification](https://www.designtokens.org/TR/2025.10/format/), which is **not** a W3C Recommendation. Emit CSS variables and native token values with explicit conversions. Theme scopes for host and plugins must be deliberate, not ambient global overrides.
- **Web adapter/kit:** wrap small *tested* Ark components with semantic styling and accessibility policy only when needed. Prefer composition over mirroring every external prop; expose accessibility and theme seams, not the entire Zag machine as a permanent public ABI. Specialized Tree, Table and editor can use proven alternatives per **scope**; choose one primary overlay/focus manager per DOM realm.
- **Native adapter:** evaluate React Native/Expo UI (or other selected native renderer) independently. It can consume the same tokens and pure semantic state; platform navigation, gestures, focus and accessibility may differ. Expo [`@expo/ui` universal controls](https://docs.expo.dev/versions/latest/sdk/ui/universal/) are a **candidate** for some controls, not a replacement for a Web DOM-first editor.
- **Web Components:** allow only when a separate browser host actually needs reusable rendered elements; they do not create a security sandbox or a native iOS/Android control by themselves.
- **Product boundary:** UI Foundation does **not** own Agent, Team, Run, Workspace, auth, scope/target/session, Billing, local sync policy or product command orchestration. A neutral kit cannot depend on Agent Teams Frontend or a private SaaS package.
- **Composition:** only outer host composition uses applicable Get Modular adapters. UI Foundation supplies ordinary libraries; do not force a plugin envelope, GM import, new resolver, optional-peer closure or dynamic runtime on a simple reusable button.

## How headless UI meets plugin presentation — without conflation

An admitted headless plugin may expose a portable capability **without any view**. A host then chooses to render it in Web, Desktop or Mobile using qualified UI Foundation components. A declarative form/card contribution (possibly standard **A2UI** in a later separately accepted profile) can be host-rendered using the *same* Web and native kits. Neither Ark nor Zag defines or authorizes plugin actions, catalogs, installations, live updates or privileged IPC.

For a specialized custom UI, the Host chooses a separate compatible trusted slot or **qualified isolated origin/iframe/webview** profile; EF admission, capability grants and LMU update semantics remain separate. A Web Component sharing a DOM is **not** an isolation boundary. A plugin manifest cannot grant itself access to a private API. On native Mobile, run code/UI only under the target's supported app-store, renderer and permission profile — **do not assume third-party native code can be dynamically installed**. See [Apple App Review 2.5.2 and 4.7](https://developer.apple.com/app-store/review/guidelines/) and [Google Play device/network abuse](https://support.google.com/googleplay/android-developer/answer/16559646).

## Web library alternatives and the key experiment

| Option for the same **Web** widget fixture | Complexity /10 (higher harder) | Expected reliability /10 | Evaluation confidence /10 | Reason to keep or reject |
| --- | ---: | ---: | ---: | --- |
| **Zag + Ark** | 5 | 8 | 8 | First candidate: machines across Web frameworks; must validate DOM overlay edge cases and exact installed versions |
| **Base UI** | 3 | 8 | 8 | React-first DX and available examples; no framework-portable widget behavior and [two-copy overlay issue](https://github.com/mui/base-ui/issues/6211) |
| **React Aria** | 5 | 9 | 8 | Strong a11y, Tree/collection patterns and complex controls; React-specific |
| **Radix** | 4 | 8.5 | 8 | Mature React widgets; no selection bonus for past use, potential [force-mount accessibility issue](https://github.com/radix-ui/primitives/issues/4286) |
| **Vercel UI SDK** | 6 | 6.5 | 6 | Rich portable behavior composition, but rapidly changing beta, [Tree exit issue](https://github.com/vercel-labs/ui/issues/1797); retest before switching |

These are **qualitative estimates** derived from docs and dated issues, not measured reliability scores. Open issue counts are not comparable. The earlier UI SDK [#488](https://github.com/vercel-labs/ui/issues/488) and [#489](https://github.com/vercel-labs/ui/issues/489) were **closed** in November; do not repeat them as current blockers. See [Ark](https://ark-ui.com/), [UI SDK](https://ui-sdk.dev/), [React Aria](https://react-aria.adobe.com/), [Radix](https://www.radix-ui.com/primitives) and [Base UI](https://base-ui.com/).

### First independent fixture

Test a **neutral searchable Select/Combobox with async options and a dismissible popover**: unavailable data, keyboard focus, RTL, screen readers, touch, reduced motion, portal nesting, programmatic open/close, SSR/hydration and repeated mount/unmount. Use two **independently wired** test Hosts: (A) non-Agent-Teams generic catalog and (B) independent admin-like application, both consuming the **same packed library artifact**. Deliberately deny unsupported capabilities. Test a strict TypeScript `>=7.0.2` consumer with `exactOptionalPropertyTypes`, no `skipLibCheck` workaround for library errors, and two distinct consumer dependency closures.

Optional native research separately reuses **tokens/semantic outcomes** in a React Native/Expo fixture and exercises VoiceOver/TalkBack and gestures. Do not report a native DOM-widget pass. One Web and one native build are not evidence of a shared renderer. A future plug-in renderer fixture is **another test**, not implied by passing a Select.

**Scoped rough handwritten LOC estimate** (not executed, for *one Select/Combobox control + integration*, excluding library source/tooling/platform shells): Zag+Ark Web wrapper 80–220 TS/TSX, independent-host wiring 100–240 TS/TSX total, cross-host E2E 250–550 TS/TSX. A native control adapter would add about 100–240 TS/TSX and 180–400 mobile test LOC. Count separately, record actual changed LOC, and reject abstractions that cost more than the proven reuse.

## Two independent self-critique passes

1. **Portability can be an expensive illusion.** If React is our only actual frontend for years, Ark adapters may not save more than Base UI's lower authoring cost. Even with Zag, custom JSX and CSS still require a rewrite to move to Solid or Vue. Mitigation: preserve portable semantic actions, tokens and product data; choose Zag only if the identical two-host behavior proof or future Web-framework need justifies it.
2. **Web-headless is not pure-headless and plugins can escape the intended layer.** A DOM machine in a `core` export would make native/mobile and non-browser imports fail. A plugin loading arbitrary UI in the trusted Host would conflate rendering, privilege and install authority. Mitigation: explicit entrypoints, independent installed consumer tests, host-granted capabilities, isolated custom UI and no UI-library imports in product core.

## Adoption and rejection gates

**Do not accept** a production UI Foundation dependency or public package based only on this paper. Require exact-source license and peer/engine check, selected Web and native profile contracts, real pack/install, independently specified observable behavior, negative permission/lifecycle controls, FMS v1.1 and Engineering Foundation native CI. Separate portable Docs Protocol checks from these production gates per [BOOTSTRAP](../../BOOTSTRAP.md).

If Zag+Ark shows worse agent-generated correction count, unresolved overlay or accessibility defects than Base UI or React Aria under the **same** requirements/versions, choose the measured Web alternative. If a native-first product uses `@expo/ui`, do not contort the Web architecture to emulate native. When two genuinely different UI consumers exist, promote only the shared contracts/controls they actually need; do not precreate a universal UI package family.

## Paradev implementation reference (2026-12-02; advisory)

[Central source-pinned research dossier](https://github.com/agent-teams-ai/engineering-research/blob/bac02d07ee3bce3a0b4b2efd318ce0510c9597e7/docs/competitors/competitor-watchlist.md#paradev-targeted-source-audit-2026-12-02) (PD-11, PD-14/15). Study shared UI packages and separate renderer/application composition as practical cross-platform references. Compare neutral headless behavior, tokens, accessibility, Web and native adapter boundaries; shared packages do not prove cross-renderer semantic parity, extension trust or independently qualified SDK artifacts. Do not adopt product UI or dependencies on the Paradev or Agent Teams backends.

Reference only: inspected source and documented claims, no executed competitor benchmark or adoption. Reconcile current owner evidence, existing contracts and counterexamples before considering a change; no new implementation is authorized by this link.
