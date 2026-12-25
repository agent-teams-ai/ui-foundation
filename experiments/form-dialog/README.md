# Private form and dialog qualification

This is a bounded experiment, not a release or a wallet. The theme contract and the Tamagui adapter are separate archives; consumers own brand values, screen layout, text, validation and the asynchronous operation. Each component has its own directory. Exact peers are the only tested versions.

## Current candidate 0.0.4

Sources in `adapter/`, `consumers/` and `tests/` are this candidate. Both consumers install the same [adapter archive](fixtures/adapter-0.0.4.tgz), SHA-256 `a475de1ac24928b4a8101d2fba9d1bd730fcb8988f2154003beaf468aaad1b41`, and the same [theme archive](fixtures/theme-0.0.2.tgz), SHA-256 `dddb3164cca65cfae7947c864aea661f94a017877dc450f37a9ba50a9fc2e94c`, packed from the theme experiment, which has since become [`@agent-teams/ui-theme`](../../packages/theme/README.md) with a changed API. Its old source is in the Git history at `ca3aa7a`. `fixtures/theme.tgz` is the older 0.0.0 build; only the historical locks under `variants/` refer to it.

Changes since 0.0.3: the web dialog no longer cuts off the focus outline of controls at its left, right and bottom edges. The public API is the same, and the native tree gets no new spacing. The room is 4 px, for Tamagui's 2 px outline and up to 2 px of offset; a consumer that draws a wider outline has to keep it inside its own control.

### Consumer × host × scenario × version

| Consumer | Host | Scenario | Adapter / theme | Result |
| --- | --- | --- | --- | --- |
| both | Chromium, Firefox, WebKit, strict `style-src` | validation, IME guard, keyboard submit, rejected save, single operation, focus return, axe, theme switch, 20 open/close cycles, RTL, zoom, low windows | 0.0.4 / 0.0.2 | PASS ([log](evidence/0.0.4/web-matrix.log), macOS, headless) |
| both | same | close request by Escape, backdrop and Cancel during a save; the button keeps its name, progress is a separate status | 0.0.4 / 0.0.2 | PASS, same log |
| both | same | paste; long German and French labels at 1280 and 320 px | 0.0.4 / 0.0.2 | PASS, same log |
| both | same | both themes: text contrast with focus, hover and pressed controls; 3:1 focus outline that is not cut off; disabled controls are dimmed (their text contrast is not measured, WCAG exempts it) | 0.0.4 / 0.0.2 | PASS, same log and [images](evidence/0.0.4/states.png) |
| compact-editor | same | two roots, portals, unmount during a save | 0.0.4 / 0.0.2 | PASS, same log |
| compact-editor | Node, production server build | theme and components rendered without a DOM; two requests with different themes | 0.0.4 / 0.0.2 | PASS ([log](evidence/0.0.4/package-checks.log)) |
| compact-editor | Electron 45.8.2, macOS, `app:` scheme, strict header | dialog flow | 0.0.4 / 0.0.1 | PASS ([log](evidence/0.0.4/electron-macos.log)); not repeated with theme 0.0.2 |
| touch-review | Metro, iOS and Android Hermes export | imports resolve and bundle; nothing is run | 0.0.4 / 0.0.2 | PASS ([log](evidence/0.0.4/package-checks.log)) |
| touch-review | Android 16 (API 36) emulator, Expo Go | safe area, 48dp targets, keyboard, rejected save, double tap, Back | 0.0.3 / 0.0.0 | PASS ([log](evidence/0.0.3/android-emulator.log)); **not repeated** since |
| touch-review | iOS 26.3 simulator, Expo Go | validation, theme switch, keyboard submit, rejected save, double tap, cancel | 0.0.3 / 0.0.0 | PASS ([log](evidence/0.0.3/ios-simulator.log)); **not repeated** since |
| compact-editor upgraded, touch-review unchanged | Chromium | upgrade and rollback of the adapter | 0.0.3 → 0.0.4 → 0.0.3 / 0.0.1 throughout; touch-review 0.0.3 / 0.0.1 | PASS ([log](evidence/0.0.4/upgrade-rollback.log)) |

Theme 0.0.2 differs from [0.0.1](fixtures/theme-0.0.1.tgz) in one point: `contrastFailures` throws on a malformed color instead of returning no failures.

The touch screen changed after the native runs: the Save button keeps its label, and a status line above the buttons shows progress. [android-native.ts](tests/android-native.ts) has a new last step, Back during a save, that has never been run. Rerun the Android flow on an emulator and the iOS flow on a simulator before these changes count as native evidence.

Not covered: a real IME (the guard is tested with synthetic events), hydration and streaming of the server output, SSR with a per-request nonce, nested dialogs, landscape and other low native windows, Android 10 and older (React Native sends no keyboard events there under `adjustResize` or `adjustNothing`, so the panel would not move above the keyboard), physical devices, VoiceOver, TalkBack, NVDA, high contrast and forced colors, packaged Electron, Electron on Windows and Linux, native release builds.

### Known incompatibilities

| Combination | Result |
| --- | --- |
| Any React, React Native or Tamagui version other than the exact peers | Untested. The peers stay exact because this is the only graph that was run; React 18 is [rejected](evidence/0.0.3/package-checks.log) at install |
| Adapter's own strict check with `skipLibCheck: false` | FAIL: 80 diagnostics, none in this package's source (Tamagui 3.3.3, and React Native globals against DOM). The build still needs the skip. A separate consumer of the public declarations passes without it |
| Strict `style-src` without the host setup below | The page is unstyled or the modal stops receiving clicks |
| Vite development SSR (`ssrLoadModule`) of the components | FAIL: React Native Web's CommonJS dependencies are not evaluated. The production server build works |
| Every focused control disabled at once, as during a save, then a press on the last disabled one | One Tab can land on the opener behind the dialog before the next Tab returns inside. The adapter does not prevent it; the consumers ignore the opener while a save runs. Fixed in [`ui-tamagui`](../../packages/ui-tamagui/README.md), where a test repeats this case |
| A theme without all nine roles | Rejected by the theme contract. The adapter's `/theme` helper only checks types |

### What the adapter removes

[The same form from plain Tamagui](consumers/compact-editor/plain.tsx) was run next to the adapter version ([probe](tests/plain-comparison-browser.ts), identical in three engines, 320×160 window):

| Behavior | Plain Tamagui as first written | Adapter |
| --- | --- | --- |
| Field has an accessible name; its error is linked and marks it invalid | no | yes |
| Enter that confirms an IME candidate does not submit | no, it submits | yes |
| Every action is reachable when the window is lower than the dialog | no | yes |
| Dialog and field use the product's semantic colors | no, the generic background | yes |
| Escape closes and focus returns to the opener | yes | yes, from Tamagui |
| Native: panel above the keyboard, Android Back as a close request | not measured | yes, on 0.0.3 |

Each missing behavior can be added to the plain form by hand; the adapter saves repeating that in every product. It adds nothing for buttons, layout, icons, radius or the open/close mechanics, so those stay plain Tamagui in the consumer. That is also how the products differ from one archive: compact-editor has 2 px corners, a Save icon and a row of actions; touch-review has 6 px corners, no icon and a column of 48 px actions. The probe asserts both.

### Integration

```tsx
import { useRef, useState } from "react";
import { createV6Config } from "@tamagui/config/v6";
import { Button, TamaguiProvider, Text, YStack, createTamagui } from "tamagui";
import { contrastFailures, createTheme } from "theme-contract-experiment";
import { Dialog, TextField } from "ui-form-dialog-experiment";
import { toTamaguiTheme } from "ui-form-dialog-experiment/theme";

const brand = createTheme({ surface: "#f4f8fc", panel: "#ffffff", text: "#142538", muted: "#52677d", accent: "#0754a5", onAccent: "#ffffff", border: "#cbd9e7", focus: "#0754a5", danger: "#ae2537" });
// One local override; an unreadable result leaves the brand as it was.
// The check covers text pairs only, not `border` (the button fill) or `focus`: look at those as rendered.
const custom = createTheme(brand, { muted: "#40566b" });
const theme = contrastFailures(custom).length === 0 ? custom : brand;
const config = createTamagui(createV6Config({ themes: { product: toTamaguiTheme(theme) } }));

export function Rename({ save }: { save: (name: string) => Promise<boolean> }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);
  const busy = useRef(false); // state is too late for the second of two quick presses
  async function submit() {
    if (busy.current) return;
    busy.current = true; setPending(true);
    let saved = false;
    try { saved = await save(name); } catch { /* reported below like a refusal */ }
    busy.current = false; setPending(false);
    if (saved) setOpen(false);
    else setError("Save failed. Try again."); // the dialog and the text stay
  }
  return <TamaguiProvider config={config} defaultTheme="product">
    <Dialog open={open} onOpenChange={next => { if (!busy.current) setOpen(next); }} trigger={<Button>Rename</Button>} title="Rename" description="Shown to everyone in the project."
      actions={<YStack gap={8}>
        <Text role="status" aria-live="polite" color="$muted">{pending ? "Saving..." : ""}</Text>
        <Button aria-busy={pending} disabled={pending} onPress={() => { void submit(); }}>Save</Button>
      </YStack>}>
      <TextField label="Name" value={name} onChange={text => { setName(text); setError(""); }} onSubmit={() => { void submit(); }} disabled={pending} {...(error ? { error } : {})} />
    </Dialog>
  </TamaguiProvider>;
}
```

The host owns the brand, the provider, all text, validation, the operation and the decision about a close request. The consumers show the parts left out here: moving focus back to the field, and ignoring a late result after an unmount.

Host duty for a strict `style-src`: pass `disableInjectCSS` to `TamaguiProvider`, emit `config.getCSS()` as a same-origin file at build time, and allow one constant hash, that of an empty style element (`'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='`), which Tamagui fills through CSSOM. Without that hash the modal stops receiving clicks.

### Package, upgrade and rollback

[package-checks.ts](tests/package-checks.ts) scans both archives for unexpected files, imports of undeclared packages or of files outside the archive, external links, machine paths, email addresses and secrets; it loads the theme entries in a directory that contains only the two archives, with no React; and it asserts that each consumer has one copy of React, React Native, Tamagui and the package that owns the provider context, and that the adapter resolves the same files as its host. [Output](evidence/0.0.4/package-checks.log).

In a separate copy, compact-editor went from 0.0.3 to 0.0.4 while touch-review kept 0.0.3 and an unchanged lock; both used theme 0.0.1 throughout. The 0.0.3 baseline and the upgrade were installed with `pnpm install --no-frozen-lockfile --ignore-scripts`, which wrote the lock for each archive. Restoring the old archive and lock with `pnpm install --offline --frozen-lockfile --ignore-scripts` gave the same bundle as before the upgrade. The dialog and pending-save probes passed at every step. On 0.0.3 the state probe reports the cut-off outline in compact-editor; after the upgrade compact-editor passes, and the probe stops at touch-review, which is still on 0.0.3. To roll back, restore the previous archive and lock; no source change is needed.

### Reproduce

Copy `adapter`, `tests` and each consumer to separate directories, as `compact` and `touch`. Place the two archives above as `adapter.tgz` and `theme.tgz` in each consumer and run `pnpm install --frozen-lockfile --ignore-scripts` in every directory. Build compact with `pnpm build`; in touch run `node generate-css.ts`, then `pnpm exec expo export --platform web --output-dir dist`. Then, from the `tests` copy:

- `./matrix.sh <dir with compact/ and touch/>` runs every web probe in the three engines; `ENGINE=firefox ./run.sh <dir> 1 node pending-browser.ts` runs one.
- `node package-checks.ts <adapter.tgz> <theme.tgz> <compact> <touch>` runs the package checks, and `node server-render.ts` inside compact renders on a server.
- `ELECTRON=<binary> SPIKE_ROOT=<compact/dist> node electron-probe.ts` runs the desktop flow.

For the declaration check, copy [declaration-consumer.ts.txt](evidence/0.0.3/declaration-consumer.ts.txt) into an installed consumer as `declaration-consumer.ts` and run `pnpm exec tsc --noEmit --ignoreConfig --strict --skipLibCheck false --module nodenext --types react declaration-consumer.ts`.

## History

The commands in this part are records. Every statement here that strict CSP fails or is unestablished is about 0.0.0 to 0.0.2, served without the empty-style hash; the current candidate passes under the header described above. `consumers/` has since moved on and no longer builds against the 0.0.0 to 0.0.2 archives; the older consumer sources are not kept here, so those runs cannot be repeated from this repository alone.

## Evidence and limits

On Linux x86-64, Node 26.12.1, pnpm 11.28.10, React 19.3.0, RN 0.88.2 and Tamagui 3.3.3:

| Consumer | Host | Evidence |
| --- | --- | --- |
| compact-editor | Vite + React Native Web / Chromium | Independent install and build; field validation and error attributes, theme switch retaining draft, rejected and successful synthetic saves, synchronous double-submit guard, Escape and focus return. |
| touch-review | Expo + React Native Web / Chromium | Same shared archives, independently installed with different brand, layout and labels; same limited interaction checks. |
| touch-review | Metro iOS and Android JS/Hermes exports | Both exports passed, including after the landmark/color correction ([iOS](evidence/touch-ios-after.log), [Android](evidence/touch-android-after.log)); no simulator, real device, native interaction or screen reader was exercised. |

[browser log](evidence/form-browser.log) and [full declaration failure](evidence/form-adapter-full-tsc.log) record both sides. Consumer typechecks use `skipLibCheck`; the adapter's actual strict check with `skipLibCheck: false` **fails**, with ten dependency declaration diagnostics. `build:experiment` explicitly enables the skip only to make a runtime test archive. This is a blocker for package admission, not a compatible release. Web Dialog results do not establish strict CSP, SSR, Electron, all keyboard cases, assistive technology or native behavior. Existing independent qualification records the CSP failures and remaining mobile constraints.

Artifacts are frozen test inputs, not published packages: `adapter.tgz` SHA-256 `990bea9dc7aaaa7d2d8d109ecf0def610a46657ea2bdecffaf56ab66586a6ae5`; `theme.tgz` SHA-256 `57d90b7c4e4f8935662210ffcd250ee17c2bb0def439ee98980eea38ffc6fd64`. They were packed from this adapter and the sibling theme experiment. In particular they provide the exact bytes referenced by both lockfiles; a fresh pack may have a different archive hash. Before trusting a modified source, rebuild, compare installed JS and declarations, regenerate appropriate locks in a disposable copy, and repeat the checks.

## Reproduce in disposable directories

Use Node 26.12.1, pnpm 11.28.10, an available Chromium for Playwright and a writable cache on the external disk. Copy only `consumers` and the two archives to a fresh temporary directory, then place a copy of each archive at `adapter.tgz` and `theme.tgz` inside **each** consumer. Never share node_modules. From each consumer run `pnpm install --frozen-lockfile --ignore-scripts --strict-peer-dependencies` and `pnpm typecheck`. In compact-editor run `pnpm build`. In touch-review run `pnpm exec expo export --platform web --output-dir dist --max-workers 2`; native resolution can additionally be checked with `--platform ios` and `--platform android` and distinct output directories. Start two loopback servers using [static-server.ts](tests/static-server.ts), with `SPIKE_ROOT` set to the absolute path of each `dist`, `SPIKE_MODE=single`, and `SPIKE_PORT` set to 18900 and 18901 respectively. Set `SPIKE_STRICT=1` for the separate strict-CSP probe. Run [the typed Playwright probe](tests/browser.ts) with a separately installed Playwright and its Chromium. The probe must be typechecked using the matching Node and Playwright declarations before execution. Use no CSP override when comparing this particular run; strict CSP is a separate failed qualification.

To reproduce the negative adapter declaration check, copy `adapter` to another independent directory, run the same frozen install, and `pnpm typecheck`; the checked-in log shows the expected dependency diagnostics. `pnpm build:experiment` is for reproducing this limited runtime evidence only. Removing the experiment directory, leaving existing theme work untouched, rolls back this addition.

## Independent template and version cycle

A fresh `template:copy` named `orbit-ui` installed the same `adapter.tgz` in its universal app. [The isolated route](tests/template-route.tsx) and [browser probe](tests/template-browser.ts) exercised empty validation and save. The first integration attempt exposed `exactOptionalPropertyTypes`: passing `error={undefined}` fails; the fixture uses a conditional property instead. [Failure](evidence/orbit-ui-add.log), [typecheck and export retry](evidence/orbit-ui-retry.log), and [browser result](evidence/orbit-browser.log) are preserved. This is a reversible test in the copy; the real template has no dependency on this unpublished experiment.

In another isolated compact-editor copy, [variant patch](variants/adapter-v2.patch) adds an optional placeholder, producing local 0.0.1 archive SHA-256 `8d20010eb3ec03fadddede0daed88558d89ee03211573567c14bb98403282235`. One consumer was updated and rebuilt, the other retained its 0.0.0 installation; the browser probe passed for both. Restoring the first consumer's exact old archive and lock followed by a frozen offline install, rebuild, and the same probe also passed. [Log](evidence/adapter-version-browser.log). The new placeholder itself was not exercised by those unchanged screens; this demonstrates this narrow compatibility and rollback, not general semver, all props, or release admission. The same declaration blocker applies to the experimental build.

## CSP and automated accessibility negative controls

The same two web builds were served over loopback with `default-src 'self'; script-src 'self'; style-src 'self'` and no inline allowance. Both dialogs opened, but Chromium reported 55 and 57 `style-src-elem` violations respectively: strict CSP **fails**. [Probe](tests/csp-browser.ts), [initial log](evidence/form-csp-browser.log), [after screen correction](evidence/form-csp-after.log). These counts are observations of this run, not guarantees for other runtimes; Electron was not repeated for this adapter.

With no CSP header and the dialog open, axe-core 4.14.1 found two serious color-contrast nodes and three moderate region nodes in compact-editor; touch-review had three moderate region nodes. [Probe](tests/axe-browser.ts), [log](evidence/form-axe-browser.log). The detailed targets were the consumer page texts: black text on the compact dark surface and three elements outside a landmark. The consumers were changed to apply the theme text color and a main landmark; after rebuilding, the same open-dialog axe scan reported zero violations for both, and the interaction probe passed again ([details before](evidence/form-axe-details.log), [after](evidence/form-axe-after.log), [interactions after](evidence/form-browser-after.log)). This limited result does not establish complete accessibility. The first axe invocation failed because `browser.newPage()` supplies an incompatible context; [that harness failure](evidence/form-axe-runner-error.log) was corrected with `browser.newContext()` and is not an accessibility result. Automated axe does not replace keyboard, visual or screen-reader checks.

## Two roots, portals, and semantic colors

A later independent macOS run added a production-build test page with two React roots and the same archived adapter. With Node 26.15.1, pnpm 11.28.10 and Chrome 159.0.8154.112, the original `vite@8.4.5` lock was rejected by the active pnpm minimum-release-age policy; [terminal excerpt](evidence/macos-frozen-install-policy-20261221.log). It was not bypassed. This test therefore uses a separately resolved `vite@8.4.4` graph ([manifest and lock](variants/vite-8.4.4/)); its results do not constitute a replay of the original lock. The browser test's own TypeScript 7.1.2 check and runtime use an existing separate Playwright 1.66.1 runner, not app dependencies.

The control showed two different root surface colors and proved that the semantic `$surface`/`$text` tokens reached the dialog portal. It also exposed a defect in the original adapter: on the dark root the dialog and field rendered white, ignoring the product's `panel` and `surface` roles. The first broad assertion was insufficient because it passed when only the diagnostic token probe changed; the corrected assertion checks the actual dialog, input and colors. [Diagnostic](evidence/dual-root-token-diagnostic.log); [negative control](evidence/dual-root-panel-fail.log).

The separate [0.0.2 experiment patch](variants/adapter-theme-0.0.2.patch) explicitly applies semantic theme roles to the dialog and field. Its [test archive](fixtures/adapter-theme-0.0.2.tgz) has SHA-256 `98e51c538a26421a0ce15c7667ea81440e7fd10e5f74e0c7b9c3c4fa22d085b9`; it does not replace 0.0.0 or imply release. In this one Vite/Chrome production build, the [corrected probe](evidence/dual-root-theme-candidate.log) observed distinct root themes, portal and field colors following the owning root, 8 Tab/Shift+Tab movements contained in the dialog, draft/focus/selection retained across the programmatic theme change, Escape restoring focus, and the surviving root remaining usable when either root was unmounted. It also remounted the first root after a synthetic pending save and checked that the old completion did not alter the new value. This is a single browser with one foreground-focused headless page, not a native/device or strict-CSP result; it does not test a dynamically configurable UI API, screen readers or concurrent modal dialogs. The test's two roots use two themes of one sample; the separate-consumer results above address a different integration boundary.

To reproduce the two-root variant, copy `consumers/compact-editor` to a new directory, replace its manifest and lock with the two files under `variants/vite-8.4.4` for the baseline, copy `fixtures/adapter.tgz` and `fixtures/theme.tgz` into it, and use the frozen install/build commands above. For the candidate use `variants/vite-8.4.4-theme-candidate` and copy `fixtures/adapter-theme-0.0.2.tgz` as `adapter.tgz`. Serve `dist` on `SPIKE_PORT=18902` with the static server, then run `tests/dual-root-browser.ts`; set `BROWSER_EXECUTABLE` if using a locally installed Chrome. Preserve the baseline failure and candidate result separately. The adapter still uses a build with `skipLibCheck`; strict declarations and CSP remain unresolved. The public field contract does not yet expose an application-owned imperative focus handle, so focus-management requirements are not fully qualified.

**Correction to the earlier brand claim:** the initial compact and touch examples used identical brand color values and only differed in their initial light/dark selection. Their earlier functional logs establish independent installs and layouts, but do **not** establish independent brands. The touch example now has a separately owned green palette. Using the identical 0.0.2 archive, a separate Expo/RNW install with its own [manifest and lock](variants/touch-theme-candidate/) and the Vite host with its own lock passed [actual colors, theme switching, input and focus](evidence/two-host-theme.log), and [validation/save/Escape](evidence/two-host-functional.log). This is web-only evidence for the new brand pair.

The candidate's stricter adapter declaration check was repeated and still failed with 10 dependency diagnostics ([log](evidence/adapter-theme-strict-tsc.log)). Fresh no-CSP axe scans of both open dialogs found no automated violations in the initial themes or after switching themes and displaying a validation error ([initial log](evidence/two-host-axe.log), [both phases](evidence/two-host-axe-phases.log)). The separate strict-header check still found 56 and 57 `style-src-elem` violations ([log](evidence/two-host-csp.log)); opening a dialog does not make this a CSP pass. Metro iOS and Android Hermes JS exports also passed on the new Touch source and 0.0.2 archive ([iOS](evidence/touch-candidate-ios.log), [Android](evidence/touch-candidate-android.log)); no native app or device was run.

For this second consumer, copy the Touch source to a new directory, replace its manifest and lock with `variants/touch-theme-candidate`, place the theme archive at `theme.tgz` and the candidate archive at `adapter-theme-0.0.2.tgz`, then install frozen. Build the web export and serve it on port 18901 alongside the candidate Vite build on 18900. Typecheck and run `tests/two-host-theme.ts`, `tests/browser.ts`, `tests/axe-browser.ts` and `tests/csp-browser.ts` using the independently installed `tests` manifest and lock. Use the strict header only for the CSP probe. The candidate depends on the named theme roles; missing roles, other renderers, native modal interaction, accessibility technology, and release compatibility still require separate qualification.

With the candidate already installed in each independent directory, `pnpm install --offline --frozen-lockfile --ignore-scripts --strict-peer-dependencies` also exited 0 for both; pnpm reported `Already up to date`. This checks lock acceptance on those existing installs, not reconstruction into new empty directories from the offline store. Lock hashes: Vite candidate `b383c6ac0aec71c5a6d23a8be08bfb8c43eda8a542be17d4fd200f9e0bd2324a`; Expo candidate `35c161c8624dae1c64feffbdd49dbffb29fabf263cf523effeaa8328ff3f0be1`.

A bounded Chromium viewport check ([source](tests/responsive-browser.ts), [log](evidence/responsive-browser.log)) covered 320×568, 390×400, 667×320 and 1024×320 on both web hosts. The synthetic long input remained in the control, the Save click produced the empty-field error, and the recorded field, error, Save and Cancel rectangles were within the viewport in all eight cases. This tests rectangle visibility and the Save interaction in these browser viewports; it does not prove native keyboard behavior, 200% zoom, RTL, translations, IME, full-value visibility or touch-target compliance.

The measured web Save and Cancel buttons were 38 CSS pixels tall in the Touch example. The plan calls for larger touch controls, so the current example does not demonstrate that requirement; native hit areas are unknown. Increasing their size must be retested at short viewport heights. Further local builds were stopped when the internal disk reported 905 MiB available; the external disk still reported about 11 GiB. No simulator or device run was attempted in that state.
