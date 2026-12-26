---
id: research.multi-product-frontend-review
type: study
status: proposed
owner: ui/maintainers
summary: Review the shared UI, starter and application boundaries across web, desktop and mobile, with failure cases, owners and an order for fixes.
---

# Scaling the frontend across products and platforms

## Scope and status

**Ready with conditions for a first product slice.** Keep the small UI library and the three hosts. The editor runs from a clean checkout. Before distributing it widely, fix product identity, rebranding and the second development run. Before connecting real data, close the stale command path. Before shipping, qualify each platform separately. Otherwise every long-lived copy will inherit the same fixes to make on its own.

This is a proposed engineering review at the [revisions below](#evidence-and-reproduction). It changes no accepted decision, release policy, package, product contract or admission status. Observed results, failure scenarios inferred from source, existing limits and proposed checks are identified separately. The recommendations apply to trusted first-party UI.

| Decision point | What has to be true | Owner who can demonstrate it |
| --- | --- | --- |
| Before distributing the starter widely | [Two products can coexist](#1-two-installed-products), [the first development run is repeatable](#4-from-a-clean-copy-to-the-second-run), [a rebrand still passes meaningful checks](#5-brand-changes-without-test-surgery), [one place composes the app](#6-what-the-architecture-checks-actually-enforce) | Frontend template |
| Before a feature sends protected commands | [The previous selection cannot issue a new command](#2-command-lifetime-and-authority), [the destination is explicit](#3-selecting-a-backend-on-desktop) | Product |
| Before embedding independently delivered UI | [One host owns renderer configuration](#7-many-features-in-one-document) | Embedding host |
| Before inviting independent upgrades | [A fresh install and a lagging consumer both work](#8-independent-upgrades), [a partial release can be recovered](#9-publication-and-installation-are-separate) | UI Foundation for the pair, each product for adoption, Central for publication machinery |
| Before enabling a platform | [The actual platform passes its release checks](#10-what-qualifies-each-platform), [expensive screens meet their own budgets](#11-dense-screen-decision) | Shipping product |
| Before declaring the migration complete | [Remove duplicate ownership](#12-duplication-and-stale-instructions), [prove a real slice outside the starter](#delivery-order) | Each owner below |

## What should scale

The hard case is three different products using the same released packages. Consider a public site with server HTML and no native install, a desktop workspace connected to a customer server, and a phone approval flow that can resume after a long suspension. A fourth case is a management view embedded in the workspace. They can share a button, text entry semantics, modal behavior and contrast rules. They do not share a navigation stack, storage lifetime, target selection or release date.

| Responsibility | Single source of truth | Dependency direction and limit |
| --- | --- | --- |
| Roles, conversion, contrast | [`ui-theme`](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/theme/README.md#L80-L95) | Products and the Tamagui adapter consume the neutral vocabulary. Brand assets and extra roles stay with the product. |
| Component behavior and renderer adaptation | [`ui-tamagui` exports](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/package.json#L17-L35) | Features use Button, TextField and Dialog. Use Tamagui directly for layout and text. Web and native can have separate internals behind the same props. |
| Web page or native app root | [Host composition](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/app/_layout.tsx#L8-L16) | The host creates a config, theme choice, navigation, sessions and concrete adapters. A feature receives its narrow application API. A screen should never choose a store. |
| Local desktop rendering | [`electron-shell`](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/electron-shell/src/serve-app.ts#L9-L36) | The desktop main process consumes the protocol, window and policy helpers. The product selects destinations, identity, privileges, packaging and update policy. Mobile and web do not import Electron. |
| Service behavior | [Product vision](https://github.com/agent-teams-ai/agent-teams-frontend/blob/1cae08bfdb74ba93f5e0e0377ec405c2d9c2ad45/docs/architecture/vision.md#L54-L67) | Application logic depends on ports. Concrete browser, desktop and mobile adapters depend on those ports. Server decisions remain authoritative. |
| Starting a repository | [Template copy](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/BOOTSTRAP.md#L14-L17) | One-time example and composition. Once created, a product owns its source and lockfile. Later shared fixes must reach it through a version or an explicit migration. |
| Repeatable verification | [Engineering Foundation](https://github.com/agent-teams-ai/engineering-foundation/blob/530fa3cd9e215be1bd1f728942ae10b85bcf682b/docs/decisions/0082-stack-toolchain-installed-consumer-check.md#L10-L29) | Shared checks consume small declarations. Each consumer supplies its assertions. Tooling stays out of runtime dependencies. |

This is a good separation of reasons to change. Swapping the editor store in one layout should leave the screens alone. Changing how a modal handles focus should require one package change and adoption by each app. A new product-specific approval rule should affect neither. The [frontend scope decision](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/docs/decisions/0003-frontend-stack-and-template-scope.md#L25-L63) is worth keeping. No catalog, wallet, plugin host, Get Modular runtime or live updates are needed to fix the findings here.

### What a team adding a feature should have to learn

The [public component entry](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/src/index.ts#L1-L10) is small. For example, [Button](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/src/components/Button/Button.tsx#L17-L28) takes its visible and accessible label from the product and distinguishes pending interaction from disabling. The [host config](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/tamagui-config.ts#L1-L14) adds local settings to [the shared config builder](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/src/config/createUiConfig.ts#L19-L42). That is one implementation of the common defaults. Keep `/config` and `/styles` at the root. A feature author should normally need only the component entry, layout primitives, translated strings and a typed application contract.

Use a second slice such as reviewing a change request as the test of developer experience. This is a proposed exercise.

1. Define the allowed operation, inputs, revision and distinct success, failure and conflict outcomes in the owning feature. The [sample contract](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/packages/document-contracts/src/features/document/application/api.ts#L13-L37) shows how little the view needs. Bind real and test adapters at the application edge.
2. Put the feature lifetime at the smallest route or workspace that must keep it alive. [DocumentSession](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/components/DocumentSession/DocumentSession.tsx#L13-L22) wraps the stack to keep the editor alive while visiting Appearance. Repeating this at the root for every future screen would start unnecessary work and keep state alive after navigation. Count reads before entering a feature and live subscriptions after leaving it.
3. Keep the same typed operation and conflict handling across platforms. Desktop may show a split view with keyboard commands, web may expose a linkable route and a phone may navigate to a full screen with one primary action. Use a platform file for different input or focus mechanisms. Keep product copy, formatting and navigation together with the feature. Test a translated long label, right-to-left layout, large type and keyboard-only operation.
4. Add a second feature without touching the first one's provider, importing its storage adapter or changing a neutral component for a product-only action. Record every required edit outside the new feature. A route registration and composition change are expected. Repeated edits to unrelated screens, a second installer or a new global service list are signals to revisit the boundary.

### Three ways to support more teams

Estimates are for the first round of handwritten coordination code and checks for two consumers, excluding product features, device qualification, generated files and unrelated fixes. Scores out of ten are design judgments. Higher complexity costs more.

| Option | Confidence | Reliability | Complexity | Approximate lines | Consequence |
| --- | ---: | ---: | ---: | ---: | --- |
| Leave all integration and checks in copies | 5 | 4 | 2 | 50–120 per copy initially | Easy to start. Every later fix to identity, adoption or testing needs rediscovery and separate edits. |
| **Keep three packages, share narrow checks, version changes and test two unlike consumers** | 9 | 8 | 4 | 300–600 shared and 40–100 per consumer | Each upgrade can be traced and refused. A product still assembles its own runtime. |
| Put navigation, identity, storage, sessions, data loading and updating in one shared app framework | 3 | 4 | 9 | 2,000–4,000 before product exceptions | A web-only site would inherit desktop and mobile decisions. Unrelated releases and failure modes become coupled. |

**First challenge to the recommendation.** A tiny web product should not need an Expo workspace or a desktop job. Keep [the Vite fixture without React Native](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/fixtures/compact/package.json#L5-L18) alongside [the Expo fixture](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/fixtures/touch/package.json#L5-L16) as tests of the same artifacts. Let that product consume the packages directly. Add a starter variant only when maintaining a separate bootstrap demonstrably costs less than selecting the packages. Avoid a matrix of template forks.

**Second challenge.** A shared check can become another way to block adoption. Run portable checks against a pinned tool version, publish an actionable mismatch with the exact unsupported combination and let a lagging app retain its last qualified release. Keep platform evidence and rollout decisions with that app. If two consumers disagree over policy, share the input validation or fixture and leave the policy out.

## 1. Two installed products

**High before a second copy. Reproduced on macOS.** [Copy logic](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/scripts/copy-consumer.ts#L119-L148) changes workspace names, the Expo slug and the URL scheme. Both [Electron productName](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/desktop/package.json#L20) and [Expo display name](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/app.config.ts#L12-L20) remain `Document Studio`. [Bootstrap](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/BOOTSTRAP.md#L14-L16) explicitly leaves final identifiers to the product. The practical problem appears much earlier, when two copies run under the same OS account.

In a disposable directory, apply `prepareConsumerIdentity` to the desktop manifest for two distinct project IDs and scopes. Give each directory its own transformed manifest and a minimal `dist/main.js` that prints `[app.getName(), app.getPath("userData"), app.getPath("sessionData")]`. Run Electron 45.8.2 against each directory with the same isolated macOS home, before opening any window.

| Workspace name | Name seen by Electron | Both paths relative to that home |
| --- | --- | --- |
| `@first-review/desktop` | Document Studio | `Library/Application Support/Document Studio` |
| `@second-review/desktop` | Document Studio | `Library/Application Support/Document Studio` |

This establishes a shared default profile path. The probe did not open a real account or observe a credential leak. [Electron documents the path defaults](https://www.electronjs.org/docs/latest/api/app#appgetpathname). Sharing a default can matter as soon as either app persists session data. There is a second collision if two builds use one output directory. The [test target uses product name, platform and architecture](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/tests/browser/desktop-target.ts#L26-L37) and the [packager permits overwrite](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/scripts/desktop/package-desktop.ts#L19-L29).

**Frontend template fix.** Derive distinct development names and output directories from the copy ID. Use a stable product and channel identifier for the desktop profile before the first session is created. Check both paths explicitly. Keep user-visible branding editable independently. Refuse an occupied foreign package destination. Provide a minimal example for release identity in the existing bootstrap and refuse sample IDs in the product's release check. Leave publisher IDs, certificates, bundle IDs, Android application IDs, URL associations and upgrade policy to each product. Do not migrate an ambiguous existing profile by guessing which app owns it.

**Acceptance.** Start A and B under one temporary home, write unrelated non-secret markers, restart both and prove that each sees only its own marker. Exercise a rebrand, stable and preview installations, a shared output parent and an attempted duplicate ID. Repeat on each supported desktop OS. Install the two mobile builds side by side and open the same route through each app's registered link, both cold and warm.

### Two web applications on one hostname

**Medium, reproduced.** The [cookie helper](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/theme/ThemeProvider/themeCookie.ts#L3-L18) always writes `theme-choice` with `Path=/`. I served two loopback HTTP servers on different ports using these exact format and read functions in Chromium. A saved `forest.Dark`, B received it and set `ocean.Light`, then A read `ocean.Light`. This affects a preference on a shared hostname. It says nothing about credentials or apps on unrelated hosts.

Use a stable product-specific cookie name in the host, scope its path to the deployment where appropriate and keep the same choice parser in [server rendering and hydration](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/theme/ThemeProvider/themeRequest.web.tsx#L20-L43). Keep personalized HTML private as in [the Expo configuration](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/app.config.ts#L9-L19). Test two paths and two ports in one browser context, a forged name, deleted brands and a fresh visitor. A deliberately shared preference would need an explicit common owner.

## 2. Command lifetime and authority

**High before real writes. Reproduced with the in-memory example.** The [hook returns command references and calls dispose on cleanup](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/components/DocumentEditorState/useDocumentEditor.ts#L5-L21). The [model checks generations after asynchronous work](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/components/DocumentEditorState/editorModel.ts#L49-L85). [Disposal increments the counter](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/components/DocumentEditorState/editorModel.ts#L150-L173), so an already running save cannot publish a late reply. A command held by a delayed callback can still start a *new* save with a fresh counter.

Run from the frontend template root with the pinned Node version.

```sh
node --input-type=module-typescript <<'NODE'
import { createEditorModel } from './apps/universal/src/components/DocumentEditorState/editorModel.ts'
let calls = 0
const editor = createEditorModel({
  read: async () => ({status: 'empty'}),
  rename: async input => {
    calls++
    return {status: 'saved', document: {title: input.title, revision: 1}}
  }
})
await editor.load()
editor.setTitle('queued title')
const savedCallback = editor.save
editor.dispose()
await savedCallback()
console.log(calls, editor.getSnapshot())
NODE
```

Observed one rename and a ready snapshot with revision 1. Expected zero calls from a closed session. The [switch tests](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/tests/document-switch.test.ts#L52-L108) are valuable evidence for late results. This probe covers dispatch after disposal. It does not establish a write to a different account in a running product.

**Frontend template fix.** Give each active editor lifetime fresh command references. Revoke all entry points that can perform work or publish state before releasing the old selection. Check the active lifetime both before calling the API and on return. A retained `load` or `retry` must never reactivate an old handle. Keep the read-only snapshot usable for React. A permanent closed flag on a memoized object alone can break the setup, cleanup, setup cycle in Strict Mode. Test that cycle and old references together.

**Product fix.** Reuse the [existing two-host experiment and its cases](https://github.com/agent-teams-ai/agent-teams-frontend/blob/1cae08bfdb74ba93f5e0e0377ec405c2d9c2ad45/docs/research/workspace-target-isolation-web-discriminator.md#L51-L75). It already distinguishes data partitions from [A → B → A selection lifetime](https://github.com/agent-teams-ai/agent-teams-frontend/blob/1cae08bfdb74ba93f5e0e0377ec405c2d9c2ad45/docs/research/workspace-target-isolation-web-discriminator.md#L119-L122). The [product requires revocation](https://github.com/agent-teams-ai/agent-teams-frontend/blob/1cae08bfdb74ba93f5e0e0377ec405c2d9c2ad45/docs/architecture/vision.md#L94-L101). Bring that evidence to the real session owner. Keep target, principal, tenant, project, incarnation, realm and profile in the appropriate storage identity. A generation identifies a live selection even on return to the same key. Do not add any of those fields to Button or Dialog.

| Case | Required outcome |
| --- | --- |
| Queue a save on A, switch to B, then invoke A's callback | Zero new requests. B's draft and error state are untouched. |
| Start a save on A, switch to B and back to A before the reply | Old completion cannot update either new selection. Reconcile an uncertain write with the original owner before offering retry. Cancellation alone cannot prove that a server did nothing. |
| Log out, lose scope, change target or fail a refresh | Revoke old commands, detach subscriptions and hide protected projections. Preserve a dirty draft only under its authorized partition and retention policy. Server verifies every write. |
| Two browser tabs, two desktop windows, mobile background and resume | Repeat with one stale view and one current view. Revalidate authority before accepting a pending intent. A deep link cannot select an account implicitly. |
| React development remount and API replacement | Live editor loads, one action makes one request, stale handlers and subscriptions stay inactive. |

## 3. Selecting a backend on desktop

**High for the first connected desktop slice. Design constraint.** [The starter](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/desktop/src/main.ts#L5-L18) calls `serveApp({ root })`. The shell [installs its handler once](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/electron-shell/src/serve-app.ts#L35-L48) and [captures exact connection origins](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/electron-shell/src/content-policy.ts#L45-L65). The current offline editor fits. A workspace where a user enters a new self-hosted endpoint after startup cannot assume the renderer can immediately connect there.

1. **Product main process** selects an approved target and its exact API and socket origins before starting the rendering session. The packaged local UI stays local. Start with one target per session. Keep the choice and credential handling outside the neutral shell.
2. On a change, confirm the selection, reconcile outstanding writes, revoke the previous session and restart with the new policy. If cancellation or validation fails, show the blocked state and keep the target explicit. No silent fallback between managed, customer and local deployments.
3. Test two real test servers, a refused third destination and an unavailable destination. Verify that old windows cannot keep sending commands, that a renderer cannot widen the allowed set and that a local-only session remains local. Keep navigation, popup, frame and permission restrictions in place.
4. Only if simultaneous targets become a proven need, qualify separate sessions and policy lifetimes. Clarify their ownership in a separate design before broadening shell behavior. A privileged local supervisor, untrusted content and a general-purpose bridge are outside this migration.

**Two smaller desktop traps.** The [packaging allowlist](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/scripts/desktop/package-desktop.ts#L7-L28) includes direct dependencies. The [bootstrap explicitly warns](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/BOOTSTRAP.md#L25) about indirect dependencies under pnpm. Introduce a fixture dependency with a child, require a clear rejection or bundle the host, and run the packaged app away from the workspace. The present package smoke passed. Separately, calling [`resolveRoute`](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/electron-shell/src/routes.ts#L44-L65) with `documentRequest=true` produced `fallback=true` for `app://local/appearance` and `false` for `app://local/users/jane.doe`. A missing dotted route has no SPA fallback. Choose opaque route IDs or an explicitly qualified page mapping before supporting such deep links. Test cold launch, direct reload and a [missing script that must still fail](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/electron-shell/tests/asset-handler.test.ts#L99-L105).

## 4. From a clean copy to the second run

**High for adoption. Reproduced.** A clean install, web launch and ordinary copy work independently. Following [Start here](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/README.md#L9-L18) and then using the same checkout for the documented checks or a permanent copy breaks that sequence.

1. Install and run the commands in [the baseline](#evidence-and-reproduction) through `pnpm web`. Stop the server normally. Inspect `git status --short --untracked-files=all` and `git status --ignored --short apps/universal`.
2. Expo produced `apps/universal/.expo`, `expo-env.d.ts` and a nested `.gitignore`. `pnpm check` reported three violations, source classification for the declaration and ignore file plus language classification for the latter. The [mobile setup](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/BOOTSTRAP.md#L27) describes cleanup. This also happens on the web path.
3. In the same Git checkout run `pnpm template:copy -- /absolute/existing-parent/new-app new-app @new-app/`. [Permanent copy refuses untracked inputs](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/scripts/copy-consumer.ts#L203-L209) including the new ignore file. This safeguard should remain.

**Frontend template fix.** First spell out copy-before-development in the quick start. Then identify exactly what the pinned Expo invocation creates. Own stable starter files where supported, keep volatile output out of source classification and out of portable copies with narrowly scoped declarations. Check both the source census and copy inventory independently. Never delete a developer's ignore rules, stage unknown files, ignore all declarations or disable the untracked guard. If the shared tooling cannot express the narrow exclusion, extend that capability once in Engineering Foundation with rejecting tests.

**Acceptance.** In a temporary Git clone, start and stop web twice, run the full check and create a retained copy. Repeat after native development startup. Compare the source inventory, verify that generated local state is absent in the copy and build it independently. Add a genuine untracked source, a custom ignore file and an unexpected file beside the generated files as controls. No unknown input may silently enter a copy.

### The organization's own scope

**Medium, reproduced and intentional.** `pnpm template:copy -- /absolute/existing-parent/org-scope-test agent-teams-frontend @agent-teams/` fails on the external `@agent-teams/docs-protocol` dependency. [The rule rejects a whole overlapping scope](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/scripts/copy-consumer.ts#L90-L117). The [intended client name](https://github.com/agent-teams-ai/agent-teams-frontend/blob/1cae08bfdb74ba93f5e0e0377ec405c2d9c2ad45/package.json#L1-L4) already uses that scope. [Bootstrap requires a unique scope](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/BOOTSTRAP.md#L14-L17).

Use a distinct internal workspace scope for the pilot and keep the existing product repository identity. Create a reference copy in a new directory and import the minimal slice through a normal review. Never regenerate over the client. If sharing a scope becomes necessary, move exact owned-name substitution into the common copy machinery only after [dependency classification](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/architecture/foundation/dependency-declarations.yaml#L1-L20) can distinguish internal names from external packages in the same scope. Test subpaths, prefix lookalikes, lock resolution and collisions in both templates. Preserve all external package names byte for byte.

## 5. Brand changes without test surgery

**High for accessibility. Reproduced.** The [palette check](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/theme/src/contrast.ts#L6-L22) covers text on surfaces and `onAccent` on `accent`. The sample also uses `accent` as foreground for [LIVE and the Appearance link](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/components/DocumentEditor/DocumentEditor.tsx#L96-L129) and a [header label](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/components/WorkspaceHeader/WorkspaceHeader.tsx#L29-L32). Those are different pairs.

In a disposable copy set `accent` to the `surface` color (`#f4f8fc`) and `onAccent` to the `text` color (`#142538`) in `tokens/oceanLight.json`. Both `pnpm tokens:build` and `pnpm tokens:check` passed. The [generator](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/scripts/tokens/generate-themes.ts#L59-L70) correctly enforced the pairs it was given. I then ran `pnpm web:single`, served the export and compared the computed text color with the first opaque ancestor in Chromium. Both YOUR WORKSPACE and Appearance settings rendered as `rgb(244, 248, 252)` on the same [surface](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/components/Screen/Screen.tsx#L6-L12), a contrast of 1:1. LIVE rendered in that color on white. Document details remained readable as `rgb(20, 37, 56)` on white. This failure requires the changed palette.

**Smallest safe fix.** In the template, use a verified foreground on each backing surface, retaining an underline or other non-color link cue. If colored links are required, explicitly check the product's extra pairs after all overrides. Reuse shared contrast arithmetic through a small additive helper if needed. A new *mandatory* pair changes the [accepted input contract](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/theme/README.md#L89-L95) and needs a coordinated minor version and migration. Add an adversarial palette to CI, then inspect actual computed foreground and backing colors for both modes, disabled controls, focus and nested panels.

**Medium for customization. Reproduced independently.** In [`tokens/brands.json`](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/tokens/brands.json#L1-L4), change the second ID from `forest` to `cedar` and its label to `Cedar UI`, keeping both palette references. The token commands passed. `pnpm test:frontend-model` went from 8/8 to 7/8. `pnpm --dir apps/universal exec tsc -p tests/tsconfig.json --noEmit` reported TS2345 at the [cookie test](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/tests/theme-cookie.test.ts#L7-L14). The browser checks also hard-code [IDs, class construction and capitalization](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/tests/browser/request-themes.ts#L42-L60), [a label and RGB result](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/tests/browser/request-themes.ts#L88-L126), [rendered page colors](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/tests/browser/rendered-pages.ts#L35-L43) and [the second brand](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/tests/browser/web-smoke.ts#L83-L105). Those additional dependencies were inspected in source.

**Frontend template fix.** Take expected IDs, display labels and palette references from the raw manifest. Read expected colors independently from the source palette. Never use the generator's own output as the only oracle for that generator. Keep known fixed test palettes for conversion, contrast and invalid cases. Vary one, two and three brands, reordered defaults, a label independent of its ID, reused palettes where allowed, a long translated label and right-to-left text. Assert SSR before JavaScript, hydration, System appearance, native changes, persistence and fallback from a removed brand. Deliberately swap two generated mappings and require a failing test.

## 6. What the architecture checks actually enforce

**Medium now, high once teams add screens.** The [written rule](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/docs/owners/starter.md#L99-L102) gives adapter selection to the application. The [current layout](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/app/_layout.tsx#L1-L16) follows it. The [dependency boundary](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/architecture/foundation/source-dependencies.yaml#L65-L72) gives every screen the composition root's access to memory and composition.

In a disposable template with Engineering Foundation 4.3.3, run `pnpm foundation:check architecture.source-dependencies --consumer .` against the unchanged tree, then against [DocumentEditor](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/components/DocumentEditor/DocumentEditor.tsx#L61-L75) with these two lines added.

```ts
import { createMemoryDocumentStore } from "@starter/document/memory"
export const localStore = createMemoryDocumentStore()
```

The individual check returned zero diagnostics in both cases. Replacing the probe with `import "node:fs"` failed with `architecture.source-dependencies.forbidden-builtin-dependency`. This is a gap in the declared permission set. There is no observed rogue store in the original application.

**Frontend template fix.** Separate the small application composition entry from presentation using disjoint roots supported by the checker. If needed move just the adapter wiring into its own file and allow only the entry to reach it. Verify that routing files cannot become a second composition path. Permit contracts and UI dependencies to screens. Test a legitimate adapter swap at the root, a screen importing the adapter, a screen importing the assembly function and a Node builtin. Require a specific diagnostic for each forbidden import. Keep plain helpers inside their feature.

### The check for missing checks

**Medium, reproduced.** [`checkCommands`](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/scripts/check-commands.ts#L6-L42) locks a subset of the [actual command chain](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/package.json#L31-L52). Run it against a temporary directory with a fresh copy of the root manifest for each change.

| Single mutation in `scripts` | Observed result of `checkCommands(tempDirectory)` |
| --- | --- |
| Remove ` && pnpm frontend:check` from `check` | Accepted |
| Set `frontend:check` to `echo pass` | Accepted |
| Set `test:frontend-model` to `echo pass` | Accepted |
| Set `test` to `echo pass` | Rejected |

[The renamed consumer invokes the frontend check separately](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/scripts/renamed-consumer.ts#L362-L368). This evidence concerns the integrity assertion alone. It does not show that every other CI job would accept a broken app.

Extend the [existing negative cases](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/scripts/boundary-consumer.ts#L129-L143) to cover removal, replacement and nested no-ops. Preserve a single authoritative list of the frontend commands and their required invocations, including model tests, both app checks and tokens. The template owns that list. If both templates need the same command-chain verifier, Engineering Foundation can own the small validator. Keep browser and packaged tests explicit in platform jobs and make their actual conclusions visible.

## 7. Many features in one document

**High for embedded UI, low for separate apps. Reproduced in Chromium against the installed `ui-tamagui@0.1.1` styles entry.** The [installer](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/src/styles/installThemeStyles.ts#L1-L26) expects one call before rendering. The [template](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/theme/ThemeProvider/ThemeProvider.tsx#L17-L25) does that. The [two-root test](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/tests/web/dialog.test.ts#L144-L176) proves useful behavior for [two themes of one sample](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/fixtures/compact/src/dual-root.tsx#L1-L16). Two separately configured apps are a different case.

| Browser probe in a fresh document | Observed |
| --- | --- |
| Call `installThemeStyles(() => ':root{--a:1}')` and then install `:root{--b:2}` | Computed values for A and B go from `["1",""]` to `["","2"]`. The second installation replaces the first sheet. |
| Start with a non-empty `style[data-href~="tamagui-css"]` from A and ask to install B | The call returns true. B's CSS callback runs zero times and B's variable is absent. |

These are minimal probes of the installation contract. Independent pages do not share a document. Changing the element ID alone would leave global selectors, server detection and [the read of the active Tamagui config](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/src/theme/semibold.ts#L23-L26) unresolved.

**UI Foundation** should document one host-owned renderer configuration per shared runtime and one style installation per document for the supported integration. The **embedding product** should supply themes through that configuration. A trusted embedded view consumes the host context and uses named subtrees where needed. It must not install another config, own the document theme or ship a private React instance. Keep its standalone bootstrap separate from its embeddable entry. If independent configurations are unavoidable, keep independent documents until a genuinely isolated integration is qualified.

**Acceptance.** Render the same feature standalone and inside a differently branded host. Exercise server-rendered HTML, hydration, two roots, a dialog in each, unmount in either order, same-owner hot reload and a deliberately incompatible second config. Require a clear refusal for the unsupported case before any replacement. Verify contrast, focus return and absence of content-policy violations. On native, test host and nested themes with one config, without importing the DOM installer.

## 8. Independent upgrades

**Systemic risk.** Copying the starter gives every product an independent source tree. [The support decision](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/docs/decisions/0001-tamagui-as-the-single-ui-base.md#L27-L49) qualifies one Expo line. An older product can stay pinned and will miss fixes until it upgrades. [The published manifest](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/package.json#L63-L74) requires the exact matching theme and bounded React, Tamagui and optional React Native peers. Public declarations mostly hide renderer types, with a deliberate `/config` exception. The host still owns configuration and is exposed to renderer changes.

The [Central preset](https://github.com/agent-teams-ai/.github/blob/1e0a21f7869f27fe85810fe70233db7b0450e860/renovate-config.json#L50-L79) groups the UI pair and the framework set separately and disables automerge for both. A grouped change is a proposal. For the reviewed Expo 58 baseline keep React Native on the supported `~0.88.2` line. Hold 0.89 until the Expo, renderer and package peers are qualified together. A UI version bump and framework change may need one coordinated consumer PR even if proposed separately.

**One concrete difference in the same Expo line.** Both projects declare Expo 58.1.5. In the [touch fixture](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/fixtures/touch/pnpm-lock.yaml#L3760-L3769) `@expo/fingerprint@0.22.0` resolves `minimatch@10.2.6`. The [template override](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/pnpm-workspace.yaml#L29-L32) deliberately selects a different line for that same edge and the [lockfile](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/pnpm-lock.yaml#L6356-L6365) resolves `11.0.21`. A passing fixture therefore does not exercise the template's exact tool graph. This difference is in Expo tooling and by itself says nothing about code shipped in a UI archive.

**UI Foundation follow-up.** Review the reason for the consumer override in the fixture too. Prefer an upstream fix, otherwise qualify a narrow override with an explicit removal condition. Compare the resolved edge after each frozen install, run the Expo export and keep a separate consumer test against the released pair. Track exceptions with their owner and expiry condition. Do not force unrelated transitive dependencies to match across all apps.

### A small upgrade process for many repositories

1. **UI Foundation** records the exact pair, tested peer versions, exceptions, migration steps and evidence in each release. Keep the [packed type checks](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/docs/decisions/0001-tamagui-as-the-single-ui-base.md#L34-L41), including negative inputs. Add a consumer example for supported host configuration. Maintain the theme-only and web-only cases alongside Expo. Use the same checked archives in consumer trials.
2. **Frontend template** uses the [exact catalog](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/pnpm-workspace.yaml#L5-L9) and a frozen strict install. Publish the list of integration changes needed by existing copies, such as a corrected profile default or a new check. Give each change a source revision, affected paths, applicability test, acceptance command and rollback. A brief migration note is sufficient. Reserve automated edits for repeated mechanical work.
3. **Each product** records its starter revision once and tracks its actual versions in the existing lockfile. Record which targets passed against a given commit and which remain withheld. Read this evidence from repositories before creating a central inventory service. Keep lockfiles authoritative. A project can skip a template-only change if it can show the affected example was retired.
4. **At the next breaking change**, try the same pair in a small web-only site and an Expo plus Electron host. Keep a second app on the preceding line. Verify that the new app can ship, the old lock still installs and the old app is reported as outside the current support line. Roll back code, lock and built assets as one known-good release. A desktop or phone binary already installed may outlive a server deployment, so test its API behavior against the new server and any data migration separately.
5. **Escalate on evidence.** If a store review or desktop distribution delay leaves a product unable to receive an important fix, decide explicitly whether to accelerate the upgrade or change the one-line support decision. Do not silently widen peers or promise indefinite backports.

For a reusable business feature, first keep the application port and UI together under the owning product. Extract a feature package only for an actual common behavior with named consumers, a stable input contract, tests against two hosts and a clear release owner. It should depend on the UI packages and its contract. UI Foundation must stay usable without that feature, an account service or a particular router. Teams that only share colors can use tokens.

## 9. Publication and installation are separate

**Working today.** [The release workflow](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/.github/workflows/npm-release.yml#L50-L75) submits checked artifacts to the central Trusted Publisher, verifies the registry consumer and [promotes afterwards](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/.github/workflows/npm-release.yml#L107-L116). [The 0.1.1 run](https://github.com/agent-teams-ai/ui-foundation/actions/runs/51913344407) completed the pair. No long-lived npm publishing token is needed for this flow. [A later run](https://github.com/agent-teams-ai/ui-foundation/actions/runs/51931324827) succeeded at preparation and skipped publish, verify and promote. The [release rules](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/docs/architecture/releases.md#L26-L39) distinguish a successful no-op from a new release.

### Installing an incompatible pair

**Medium, inferred failure window.** [Quick start](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/README.md#L7-L16) resolves two independent `latest` tags. `--save-exact` pins the result only after selection. [Central promotes packages sequentially](https://github.com/agent-teams-ai/.github/blob/1e0a21f7869f27fe85810fe70233db7b0450e860/.github/workflows/npm-publish.yml#L298-L319), theme first in this release. If the second update fails, the public tags can describe theme N and components N−1. The [release consumer](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/tests/packed-consumer.ts#L29-L43) instead installs a named candidate with its specified peers. The frozen starter is protected. No current tag split was observed.

**UI Foundation fix.** Show one known matching version in both positions, for example `npm install --save-exact @agent-teams/ui-tamagui@0.1.1 @agent-teams/ui-theme@0.1.1` for this snapshot. For a newer install, select the component version once and use its declared theme peer. Test the documented command with a registry fixture where each tag in turn is one version behind. Check the installed root dependency graph. Budget about 40–80 handwritten lines for the fixture and example check.

### An unrelated merge can strand a candidate

**Medium, inferred from two intentional protections.** [The local comment](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/.github/workflows/npm-release.yml#L35-L41) assumes the newer commit will release instead. That is conditional. The exact [pinned promotion workflow](https://github.com/agent-teams-ai/.github/blob/ff94f77116923d7842a37a8004a5f4e31d65201e/.github/workflows/npm-publish.yml#L203-L207) checks current main and [pinned preparation](https://github.com/agent-teams-ai/.github/blob/2e23f7b2f4f72d6f20ebd66bdf8d856f170cfa4b/scripts/prepare-npm-release.mts#L104-L119) refuses automatic promotion of existing versions. Both files matched the Central snapshot by Git blob ID.

1. Commit A uploads N and starts its consumer checks.
2. An unrelated change B lands on main. A is refused at the current-main check before a tag change.
3. Even if B triggers another qualifying run and the package archives are identical, N is already present. The automatic decision is `none`. A second possibility is that one tag moved before B landed.
4. A tag difference alone cannot distinguish an interrupted promotion from an intentional rollback. [Central explicitly documents partial promotion](https://github.com/agent-teams-ai/.github/blob/1e0a21f7869f27fe85810fe70233db7b0450e860/docs/npm-trusted-publishing.md#L160-L170).

**Recovery today.** Surface a pending action, retain registry evidence and follow the [existing manual recovery path](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/docs/architecture/releases.md#L84-L109). Confirm the intended source, versions and bytes before a new run. Never upload existing bytes again or undo an intentional rollback. Changed bytes require a new version for a changed release.

**Central improvement.** First test the sequence above offline and improve the no-op message and run summary. Only automate recovery if the retained receipt, checked artifact identities, current authority and evidence of uninterrupted release intent can all be verified. Otherwise require explicit recovery. Keep anti-downgrade checks. Exercise a deliberate rollback, new bytes, a newer release, expired evidence and failure between tag changes. UI Foundation owns the package order and consumer checks. Central owns the reusable decision and evidence, roughly 120–200 lines plus tests if automated. Avoid another publishing implementation in a starter.

## 10. What qualifies each platform

Existing evidence supports a pilot. Keep the following known gaps visible and qualify only the targets a product actually offers. A simulator result, an exported bundle and a signed installation answer different questions.

| Target | Useful evidence at this snapshot | Proposed release test and failure policy |
| --- | --- | --- |
| Web single page | Edit, save, navigation, theme, narrow layout, Chromium composition input and desktop reuse of the export | Load a deep URL cold, navigate Back, refresh, lose connectivity mid-write and restore. Check focus, keyboard-only use and real screen readers. Hold affected flows if users cannot recover drafts. |
| Web static | Route files, missing page and hydration in three engines | Test actual hosting rules, asset base paths, cold links, stale cached assets during deployment and a rollback. Keep personalized HTML out of the static export. |
| Web server | Concurrent theme requests and hydration through the Node adapter | Test production proxy and cache behavior with two principals and products on one hostname. Verify request-scoped state before JavaScript, after hydration and on logout. Withhold personalized routes on any cross-request reuse. |
| Desktop | macOS local unpackaged and unsigned packaged smoke, Linux CI, shell tests for directory and ASAR | On macOS, Windows and Linux where offered, install the final package, launch through the OS, open links, exercise file and network policy, upgrade in place and reopen data. Use a black-box check after hardening disables the inspector used by [the starter smoke](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/BOOTSTRAP.md#L21-L25). Record signer and artifact identity. |
| iOS and Android | Two native bundle exports, [existing simulator and emulator exercises](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/README.md#L258-L273), [Maestro flow](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/tests/native/document-editor.yaml#L1-L10) | Run release builds on physical devices. Exercise touch, real IME confirmation, focus with keyboard open, Back, rotation, large text, right-to-left layout, safe areas, deep links, offline recovery, process death, upgrade and resume after revocation. Hold affected targets until the core flow passes. |

### Native modal behavior is an observed limit

The [package record](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/README.md#L264-L280) already includes some TalkBack and VoiceOver checks. It also reports that a reader can leave a native dialog and reach the page behind, two simultaneous dialogs can focus the wrong one, the keyboard can obscure tall actions and a character can flash in a focused read-only field. These deserve a higher priority than broad screenshot coverage for a confirmation flow.

**UI Foundation** owns modal behavior. The [native wrapper](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/src/components/Dialog/Dialog.native.tsx#L23-L43) and [entry focus](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/packages/ui-tamagui/src/components/Dialog/useScreenReaderEntry.native.ts#L14-L33) are the starting points. Reproduce with a background destructive action and a long translated dialog. Prefer an established modal primitive that isolates the background and restores focus. If the host must mark siblings inaccessible, make that integration explicit and prove cleanup on unmount and cancellation. Serialize opening dialogs in the product until concurrent behavior is qualified.

**Acceptance.** Navigate forward and backward with each reader, activate and dismiss using the platform convention, announce errors once, keep all actions reachable with the keyboard up and restore focus to a valid trigger. Repeat when the trigger disappears and when another dialog opens. Test the read-only field across an IME transition. For web and desktop add Escape, Tab and Shift+Tab. Record device, OS, app revision, build kind and what was actually heard or operated.

### Visual regression coverage

The [four planned screenshots](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/docs/architecture/ui-packages-plan.md#L184-L193) are useful before many teams customize themes. Add one existing fixture screen in two brands and two modes in a pinned Chromium CI job. Stabilize fonts, viewport, motion and inputs, retain the actual image and diff on failure and require review of baseline changes. Keep semantic checks for focus, names, contrast, clipping and hit areas. A screenshot cannot demonstrate focus confinement or an announced error. Reuse the fixture gallery and avoid another component catalog.

## 11. Dense screen decision

**Keep the current decision to defer DOM rows. Correct the contradictory conclusion.** The [experiment set its thresholds under 2× CPU slowdown](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/experiments/dense-screen/README.md#L29-L32) and [concludes that a DOM row is required](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/experiments/dense-screen/README.md#L82-L90). The [later plan](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/docs/architecture/ui-packages-plan.md#L147-L173) defers that change. [The client repeats the Mac prerequisite](https://github.com/agent-teams-ai/agent-teams-frontend/blob/1cae08bfdb74ba93f5e0e0377ec405c2d9c2ad45/docs/research/cross-platform-headless-architecture.md#L30-L38). Preserve the original threshold and results, label the experimental recommendation as superseded and link the current decision from it. Record this as an accepted performance risk until the application confirms it.

[Recorded Linux results](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/experiments/dense-screen/README.md#L52-L76), p95 in milliseconds. Each pair is web / Electron. These are prior measurements.

| Operation | Budget | Tamagui, 2× | DOM, 2× | Only rows on DOM, 2× | Tamagui, normal CPU |
| --- | ---: | ---: | ---: | ---: | ---: |
| Filter 5,000 rows | 50 | 75 / 72.1 | 26.1 / 29.9 | 32.4 / 34.2 | 32.4 / 32.8 |
| Open screen | 200 | 256.9 / 302.6 | 185.3 / 209.9 | 224.9 / 186 | 168.5 / 135.3 |

A row optimization alone still misses the web opening budget. Even the full DOM reference misses the slowed Electron opening budget. Do not report a general pass based on the unthrottled filter.

1. **UI Foundation** repeats the stand on a Mac before the client moves. Retain machine, acceleration, versions, raw samples and both CPU settings. Separate cold first open from subsequent opens. Keep list positioning with [`top` and check CSS rule growth](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/experiments/dense-screen/README.md#L92-L96).
2. **Product** repeats the load on its actual workspace, with real row content, frequent updates, keyboard navigation and the embedded editor. Report cold start, time to interactive content, memory and long frames alongside input p95. Profile representative physical phones separately for the mobile list or approval flow.
3. Compare a deferred filter and Tamagui compilation independently. The [current event probe](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/experiments/dense-screen/measure.ts#L38-L49) records after a frame. For deferred work additionally time the first frame containing the correct final rows for the latest query. Refuse stale results and record both echo and completion. A fast text echo alone can hide a slow result.
4. Only if representative data still misses the declared budget, isolate the measured hot row behind the same public component API inside this library. Recheck keyboard semantics, focus, selection, accessibility, bundle cost and web / Electron timing. Keep native implementation independent. If startup still misses, profile loading separately.

## 12. Duplication and stale instructions

### Keep one owner per change

| Evidence | Assessment and proposed action |
| --- | --- |
| [Seven frontend Document sources](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/packages/document/src/features/document/composition/module.ts#L1) match [the backend example](https://github.com/agent-teams-ai/typescript-backend-template/blob/51ec9d70e51c50b7772628d0cf58a5f7e65f7847/packages/document/src/features/document/composition/module.ts#L1) by Git blob ID, including API, two adapters, use case, two domain files and composition | Disposable teaching code. Retire it as a unit with its example tests when a real slice replaces it. If these examples must remain synchronized, give one test fixture an owner and compare behavior. Avoid a production dependency on a sample domain. |
| `scripts/artifacts.ts`, `clean.ts`, `pack.ts` and `managed-copy-source.ts` also match by blob ID | Consolidation is in progress. [Engineering Foundation #550](https://github.com/agent-teams-ai/engineering-foundation/pull/550) merged the installed-consumer check. [#551](https://github.com/agent-teams-ai/engineering-foundation/pull/551) covers the feature profile reader and command. Neither automatically migrates the templates. Adopt released tools in each template, prove old failure cases against the replacement, then remove the covered local path in the same change. Inventory remaining scripts separately. |
| [Editor disabled condition](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/components/DocumentEditor/DocumentEditor.tsx#L67-L75), [model save guard](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/components/DocumentEditorState/editorModel.ts#L72-L76), [normalization](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/packages/document/src/features/document/domain/title.ts#L1-L4) | Small drift risk. Compute the unchanged-title and save eligibility rule once in the presentation model for click and Enter. Preserve the domain's validation and the intended error for empty input. Preview formatting is a display choice. Avoid exposing internal domain helpers just to share `trim()`. |
| [Host config, request theme and providers](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/apps/universal/src/theme/ThemeProvider/ThemeProvider.tsx#L25-L55) sit alongside the [shared roles and components](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/docs/decisions/0002-ui-packages-layers-and-plugin-boundary.md#L34-L53) | This split is useful. Tokens, controls and shell mechanisms are reused from npm. Product selection and persistence have different lifetimes. Extract only a proven repeated pure mapping or conformance case. |

To compare exact blobs, run the following in each template repository with its full reviewed revision as `REV`. Compare the path and object ID, excluding generated output.

```sh
git ls-tree -r "$REV" packages/document packages/document-contracts | grep '/src/.*\.ts$'
git ls-tree -r "$REV" scripts/artifacts.ts scripts/clean.ts scripts/pack.ts scripts/managed-copy-source.ts
```

### Corrections by the repository that owns the statement

- **Frontend template.** [README](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/README.md#L3-L5) claims organization admission passes. The [admission run](https://github.com/agent-teams-ai/typescript-frontend-template/actions/runs/51915153626) is green but reports `configured_not_qualified` in `gh run view 51915153626 -R agent-teams-ai/typescript-frontend-template --log`. [Central Docs policy](https://github.com/agent-teams-ai/.github/blob/1e0a21f7869f27fe85810fe70233db7b0450e860/governance/docs-protocol-policy-v2.json#L1657-L1668) separately says `pending_classification`. Use the exact statuses. [Central #634](https://github.com/agent-teams-ai/.github/pull/634) tracks the toolchain policy. It does not establish this repository's admission. Recheck the policy entry and native receipt after adoption. This matters for claiming managed compliance and need not stop a private evaluation.
- **Frontend template.** [README package links](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/README.md#L22-L35) point to moving main while [the plan](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/docs/architecture/ui-packages-plan.md#L211-L214) asks for documentation matching the installed version. Link the installed README or immutable release revision, label development links and test that a pinned consumer can follow its own examples after the next release.
- **Central.** The [maintained starter guide targets the backend](https://github.com/agent-teams-ai/.github/blob/1e0a21f7869f27fe85810fe70233db7b0450e860/docs/development/maintained-typescript-starter.md#L1-L8). Its [rename and manual detachment instructions](https://github.com/agent-teams-ai/.github/blob/1e0a21f7869f27fe85810fe70233db7b0450e860/docs/development/maintained-typescript-starter.md#L189-L208) still describe `scripts/rename-project.sh`. Route readers to the [backend bootstrap](https://github.com/agent-teams-ai/typescript-backend-template/blob/51ec9d70e51c50b7772628d0cf58a5f7e65f7847/BOOTSTRAP.md#L430-L441) and [frontend bootstrap](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/BOOTSTRAP.md#L5-L17) for the actual portable-copy commands. Keep shared policy central and avoid another procedural copy.
- **UI Foundation.** [Root bootstrap](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/BOOTSTRAP.md#L21-L25) specifies pnpm 11.28.10 while the [root manifest](https://github.com/agent-teams-ai/ui-foundation/blob/bd79a19fc312bf47a736d30af873a3467d0c733f/package.json#L7) pins 11.29.1. Refer to the root pin and check documented commands against it. Individual fixtures may intentionally pin their own versions. Align the dense-screen conclusion and release comment as described above.

## Delivery order

Each owner can deliver and roll back its own changes separately. The sequence below is a proposal. The fixes to the starter can proceed while the product measures the current baseline.

| Order | Deliverable and accountable owner | Required proof before moving on |
| --- | --- | --- |
| 1 | **UI Foundation** corrects the quick start, support limits, benchmark note and root tool version. **Central** separately corrects its own starter guide and interrupted-release message. | Follow the versioned instructions in a clean consumer. Simulate a split pair and interrupted promotion offline. |
| 2 | **Frontend template** fixes the second-run workflow and copy identities. | Create two new projects from one checkout after web development. Exercise isolated desktop profiles and independent server preferences. Preserve rejection of unknown files. |
| 3 | **Frontend template** fixes palette usage and test inputs, then restricts composition and protects the checks. | Change ID, labels and colors without editing tests. Reject invisible text, adapter imports and no-op scripts. |
| 4 | **Frontend template** closes the stale command path. **Product** independently applies its existing partition and selection semantics to real operations. | Run dispatch-after-disposal, late completion, A → B → A, offline resume and remount cases with call counts. Block protected writes until they pass. |
| 5 | **UI Foundation** qualifies modal behavior and platform fixtures. **Engineering Foundation** releases shared tooling for template adoption. | Check real reader traversal and four reference images. For tools, compare old and new rejection cases in both templates and remove superseded scripts. These two efforts can proceed independently. |
| 6 | **Product** confirms the Mac result with UI Foundation, then integrates one read-only workspace flow behind a reversible entry point. | Use actual product API, navigation, loading, error, empty and revoked states. Prove direct web load, packaged desktop cold launch and native resume. Retain the previous route until the slice passes. |
| 7 | **Product** adds one reversible edit with conflict handling and rolls out per qualified platform. **UI Foundation** rehearses the next update in a second unrelated consumer. | Recover uncertain writes without automatic replay. Roll back the client while retaining data compatibility. Demonstrate a lagging release alongside an updated app. |

For each product release keep a short record with source commit, lock digest, installed package versions, artifact identifier, target and device, command or manual scenario, result, outstanding limit and owner. Existing CI artifacts and release notes are enough initially. Use that evidence to answer which applications are affected by the next fix and which have taken it.

## Evidence and reproduction

### Revision set

Source links above are pinned. These were the reviewed main revisions. Engineering Foundation advanced from the initial handoff during the review.

| Repository | Revision |
| --- | --- |
| ui-foundation | [`bd79a19fc`](https://github.com/agent-teams-ai/ui-foundation/commit/bd79a19fc312bf47a736d30af873a3467d0c733f) |
| typescript-frontend-template | [`4090baa8f`](https://github.com/agent-teams-ai/typescript-frontend-template/commit/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6) |
| agent-teams-frontend | [`1cae08bfd`](https://github.com/agent-teams-ai/agent-teams-frontend/commit/1cae08bfdb74ba93f5e0e0377ec405c2d9c2ad45) |
| .github | [`1e0a21f78`](https://github.com/agent-teams-ai/.github/commit/1e0a21f7869f27fe85810fe70233db7b0450e860) |
| engineering-foundation | [`530fa3cd9`](https://github.com/agent-teams-ai/engineering-foundation/commit/530fa3cd9e215be1bd1f728942ae10b85bcf682b) |
| typescript-backend-template | [`51ec9d70e`](https://github.com/agent-teams-ai/typescript-backend-template/commit/51ec9d70e51c50b7772628d0cf58a5f7e65f7847) |

### Clean starter baseline

macOS arm64, Node 26.15.1, pnpm 11.29.1. Clean source and frozen dependencies with an existing local package cache. The [catalog](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/pnpm-workspace.yaml#L5-L25) selected Expo 58.1.5, React 19.3.1, React Native 0.88.2 and Tamagui 3.3.3. Use separate disposable checkouts for development, copying and each mutation above. Substitute existing absolute parent directories and new destinations for paths in examples.

```sh
pnpm install --frozen-lockfile --ignore-scripts --config.engine-strict=true --strict-peer-dependencies
pnpm build
pnpm frontend:check
pnpm web --localhost --port 16948
```

Build and eight model tests passed. The web editor opened and saved in Chromium. See [the second-run failure](#4-from-a-clean-copy-to-the-second-run) for the subsequent check in that checkout. With Playwright browsers available, these three exports and nine browser combinations passed.

```sh
pnpm web:single
pnpm test:web chromium firefox webkit
pnpm web:static
pnpm test:web:static chromium firefox webkit
pnpm web:server
pnpm test:web:server chromium firefox webkit
```

Both desktop smoke paths succeeded with Electron 45.8.2. The package was unsigned.

```sh
pnpm --dir apps/desktop exec install-electron
pnpm web:single
pnpm --dir apps/desktop build
pnpm test:desktop
pnpm desktop:package /absolute/temporary-output
pnpm test:desktop /absolute/temporary-output
```

The retained copy and its checks succeeded from a clean source. In that copy a Chromium smoke passed and Expo exported two Hermes bundles. No device run or native store build is implied.

```sh
pnpm template:copy -- /absolute/existing-parent/my-project my-project @my-org/
cd /absolute/existing-parent/my-project
pnpm web:single
pnpm test:web chromium
pnpm --dir apps/universal exec expo export --platform ios --platform android --output-dir dist/native --max-workers 2
```

[Template CI](https://github.com/agent-teams-ai/typescript-frontend-template/actions/runs/51915153270) passed Node 24, Node 26 and Linux desktop. [UI components CI](https://github.com/agent-teams-ai/ui-foundation/actions/runs/51930395551) passed. [Shell CI](https://github.com/agent-teams-ai/ui-foundation/actions/runs/51930395538) failed to acquire a hosted runner. Inspect `gh api repos/agent-teams-ai/ui-foundation/check-runs/160557840094/annotations`. Local `pnpm sdk:check` in `packages/electron-shell` passed 15 tests and the directory and ASAR checks. The local result leaves the hosted run unresolved.

### Published packages

The three registry archives matched the [template's recorded integrity](https://github.com/agent-teams-ai/typescript-frontend-template/blob/4090baa8faedbcd5e4f10b85e449ac49a34dbdc6/pnpm-lock.yaml#L260-L297) and unpacked installed files. The documented public entry points matched the consumer. The reviewed main tree contains later edits. A local rebuild differed internally and public declaration differences observed were formatting. For reproducibility, use the installed archive as the release reference.

| Package | Version | SHA-256 of npm tarball |
| --- | --- | --- |
| `@agent-teams/ui-theme` | 0.1.1 | `65ce5cba4966e5fd7e60981599ffbeb95af4e2b042636475af48e249ff4492c3` |
| `@agent-teams/ui-tamagui` | 0.1.1 | `e2c09b3c7da56307da515a6a2190326c9e32eaeb213f3cc69b7de8b05e85d21b` |
| `@agent-teams/electron-shell` | 0.2.1 | `8bab4a947e56c2f51c19b49ada7f0b28094c345a35cd0c8deec07bc2a86d7b60` |

For each exact package and version, read `npm view "$PACKAGE@$VERSION" dist.integrity dist.tarball --json`. Compare SHA-512 integrity with the frozen lock and the archive, compute `shasum -a 256` over the compressed bytes and compare the unpacked file inventory and bytes to the package installed under the consuming workspace. Check `npm view "$PACKAGE" dist-tags --json` separately. A tag is mutable and cannot establish archive identity.
