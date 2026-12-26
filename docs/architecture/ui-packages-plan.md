---
id: architecture.ui-packages-plan
type: architecture
status: active
owner: ui/maintainers
summary: Describe the public API, product duties, stages and open risks of the shared UI packages.
---

# UI packages plan

## Scope and status

One UI library for web, desktop (Electron) and mobile (Expo) in all products.
The first UI release, `0.1.0`, has the theme, `TextField`, `Dialog` and `Button`.
Other components, screens, navigation, business validation, storage and theme
roles other than colors are out of scope.

The decisions are in [ADR-0001](../decisions/0001-tamagui-as-the-single-ui-base.md),
[ADR-0002](../decisions/0002-ui-packages-layers-and-plugin-boundary.md) and
[ADR-0003](../decisions/0003-local-admission-for-0-x-packages.md).

**Done:** `electron-shell` and stages 0 through 5. The
[Agent Teams Frontend study](https://github.com/agent-teams-ai/agent-teams-frontend/blob/main/docs/research/cross-platform-headless-architecture.md)
follows the decisions, and the
[organization Renovate preset](https://github.com/agent-teams-ai/.github/blob/main/renovate-config.json)
updates the UI packages together and Expo, React, React Native and Tamagui together.
All three packages are on npm, and the template installs them from there. In stage 6 only the
dense screen stand is left. The
[adoption record](../../packages/ui-tamagui/README.md#adoption-record) says what was
checked.

## API of `ui-theme`

See the [package README](../../packages/theme/README.md).

## API of `ui-tamagui`

Appearance is changed in this order: the theme, then `size` and `tone`, then
composition through `children`, `icon` and `actions`, then a wrapper in the
product. For layout and plain text a product uses Tamagui directly. The library
does not wrap every primitive.

Optional props are declared as `?: T | undefined`. Internal files are closed
through `exports`.

| Component | Props |
| --- | --- |
| `TextField` | `label`, `value`, `onChange`, `hint`, `error`, `placeholder`, `type`, `autoComplete`, `maxLength`, `disabled`, `readOnly`, `onSubmit`, `onBlur`, `size`, `testID`, `ref.focus()` |
| `Button` | `label`, `onPress`, `icon`, `iconOnly`, `tone`, `size`, `pending`, `disabled`, `testID` |
| `Dialog` | `open`, `onOpenChange`, `trigger` (optional), `title`, `description`, `children`, `actions` |

- **Size:** `sm`, `md` (default) or `lg`. The package sets the height, `lg` is at
  least 48. The host config cannot change it.
- **`TextField`:** a product sets `readOnly` while saving. A native field can
  lose focus when editing is blocked. Restore it after a rejected save. `onSubmit` ignores Enter that confirms IME input or is held down.
  The outline uses `controlBorder`, because `border` is too light to show where a
  field is. `type` is only `text`, `email`, `password` or `tel`, as a sign-in form
  needs.
- **`Button`:** `primary` uses `accent` and `onAccent`; `neutral` uses `border` as
  the fill and `text`; `danger` uses `panel` with `danger` text and outline. Hover
  and press use only checked pairs. `pending` keeps focus and the name, sets
  `aria-busy` and ignores presses. `label` is always required and stays the
  accessible name with `iconOnly`. `ref` and ARIA attributes are passed through.
- **`Dialog`:** the product accepts or refuses closing in `onOpenChange`, which
  also receives Escape, a press outside and Android Back. On the web a dialog without a
  trigger returns focus to the preceding element. A native dialog can recover
  a connected text field. The product owns any other fallback.

| Entry | Purpose |
| --- | --- |
| `/config` | `createUiConfig({ themes, fonts? })` builds the Tamagui config and applies `toTamaguiTheme` to each theme. The provider renders the theme class itself, so HTML from a server or a static export has its colors before JavaScript runs. Product colors are added next to the shared roles and passed through unchanged |
| `/theme` | `toTamaguiTheme(theme)` for special cases, without UI code |
| `/styles` | `installThemeStyles(owner, readCss)` installs theme CSS under a strict content policy. On a server and in native it does nothing and returns `false` |

**Platform files:** the web build does not import `react-native`. Variants are
selected by `exports` conditions: `react-native` for native, `default` for web.
A published package cannot rely on `.native.js` suffixes: Metro does not apply
them to an `exports` entry or to internal imports that end in `.js`.

## `electron-shell`

- Its only peer is `electron`, within the tested major version, now 45.
- `connectSrc` accepts exact `https` and `wss` origins, and `http` and `ws` on
  `127.0.0.1` with a port for a local service. `unsafe-inline` and `unsafe-eval`
  cannot be enabled. WebAssembly, `blob:` images and `https` links in the default
  browser are separate options, off by default. Browser permissions are refused by default, and
  a product lists the needed ones from a short closed list.
- IPC, user permissions, keys, menus, application updates and signing stay in the
  product.
- **Why it is in this repository:** the shell and `installThemeStyles` depend on
  one content policy and are checked by one fixture, and the license, CI and
  release setup are needed here anyway. It is a separate package, so UI consumers
  get no desktop dependency. The alternatives are worse: Engineering Foundation
  must not be used at runtime, Application Primitives is a private trial
  repository without releases, and the others own plugins, updates or composition.

## Product duties

1. One copy of React and Tamagui. The application owns the config and stylesheet.
   Embedded features consume that provider. For server-rendered and static HTML
   use the [same owner ID](../../packages/ui-tamagui/README.md#what-the-product-must-do)
   in the server marker and the client installer.
2. Build the config with `createUiConfig`. Without `toTamaguiTheme` the components
   do not find their colors, and TypeScript does not report it.
3. With a strict content policy: `installThemeStyles`, `disableInjectCSS` and the
   hash of an empty `<style>` in `style-src`.
4. Call `checkContrast` after all color overrides.
5. In Electron, use `electron-shell` instead of a copy of the protocol and policy.
6. Update by version and lock file. If the pnpm minimum release age delays a fresh
   version, add that exact version to `minimumReleaseAgeExclude`.

## Stages

| Stage | Done when |
| --- | --- |
| 0. Decisions | Documents agree with the decisions |
| Parallel: `electron-shell` | Paths outside `root` (also through symbolic links and encoded paths), foreign origins, `unsafe-inline`, `unsafe-eval` and wildcards in `connectSrc` are refused; window security cannot be weakened through options; the template's desktop check passes and it has no copy; a project created from the template builds and starts |
| 1. `ui-theme` | An incomplete theme, an unknown key, a wrong color and each bad contrast pair are rejected; the four template themes keep their values; `fixtures/theme-only` works from the archive without React |
| 2. `ui-tamagui` | One archive passes the [matrix](#stage-2-matrix) in the `compact` and `touch` fixtures |
| Parallel: dense screen | There are numbers and a conclusion for each element, see [below](#dense-screen-measurement) |
| 3. Automatic checks | The [checks](#stage-3-checks) and the web matrix run on each pull request |
| 4. Template on archives | The template installs the archives and its own role list, contrast check, color conversion, `SubmitInput` and `themeStyles` are deleted; its themes are compared again with the current token files; its CI passes, including focus after Enter; a project created from it builds |
| 5. Release `0.1.0` | The packages install from npm in a clean project, and the template's CI passes on the published version |
| 6. Cleanup | `experiments/form-dialog` is deleted. The dense screen stand is deleted after it was repeated on a Mac, with its conclusions kept in the documentation. `experiments/combobox-web` stays as history, and its workflow is started by hand |

`experiments/theme-contract` was planned for deletion in stage 6. It was deleted in
stage 1, because its code moved to `packages/theme`. The check of template themes
there compared a live checkout; `packages/theme` compares a saved copy, so stage 4
repeats the comparison with the current files. `experiments/form-dialog` was deleted
after the release of `0.1.0`. Its code moved to `packages/ui-tamagui`, and its records
stay [in the history](https://github.com/agent-teams-ai/ui-foundation/blob/5ac2089f1eb64ccc4e61e913aed4b6966c5df6b8/experiments/form-dialog/README.md).

### Stage 2 matrix

- **Web** (Chromium, Firefox, WebKit): validation, IME, focus kept inside the
  dialog and returned after it, axe, RTL, zoom of 200% and 400%, no violations of
  a strict content policy.
- **Web focus:** stays in the field with `readOnly` and on the button with `pending`.
- **Size:** `sm`, `md` and `lg` keep their height when the host config changes
  spacing, and `lg` is at least 48.
- **Button:** `iconOnly` keeps the accessible name.
- **Dialog:** works with the shared button as `trigger` and without `trigger`.
- **Config:** both fixtures use `createUiConfig`, their own fonts are applied, and
  theme names and extra colors are visible in the product's types.
- **Electron:** the same scenario inside `electron-shell` from this repository, with
  a separate check of the initial focus.
- **iOS and Android** (simulators): keyboard, Back, double press.
- **Bundling:** Vite without React Native Web takes the web variant, Metro takes
  native for iOS and Android, and Expo web takes web.

### Dense screen measurement

A disposable stand in `experiments/`, in Electron, on Tamagui alone: a list of
thousands of rows with frequent updates, a tree, resizable panels, and an embedded
DOM editor or terminal. The allowed input and scroll delay is written down before
the run, and the same actions are measured on a plain DOM version. The stand
does not delay `0.1.0`. Repeat it on a Mac before the product migration.
An over-budget result identifies a problem to reproduce on the product screen.
The decision below supersedes the original automatic switch to DOM rows.

**Result of 2026-12-25**, on a Linux server with the CPU slowed down 2 times. The
limits, numbers and gaps are in the [stand](../../experiments/dense-screen/README.md).

- **Table rows are over the limit only with the CPU slowed down.** Typing in a filter
  over 5,000 rows takes 75 ms in web and 72 ms in Electron at the 95th percentile.
  The limit is 50, plain DOM needs 26 and 30. Without the slowdown web needs about
  33 ms. Decision: no DOM row now. If the delay shows in the real application, try a
  deferred filter and the compiler of Tamagui first. A DOM web part for the row
  inside this library is the last step (32 and 34 ms on the stand).
- **Opening the whole screen fails in web:** 257 ms, with a limit of 200 and 185 on
  DOM. In Electron it is 303, but DOM is over the limit too. Rows on DOM are not
  enough in web, so the real application has to measure it again.
- **The rest passes:** scrolling, updates, tree, splitter, theme and the embedded editor.
- In a list on Tamagui, place rows with `top`. A `transform` in `style` adds a CSS
  rule for each position.
- Not measured: macOS, Windows, a graphics card, the compiler of Tamagui and a
  deferred filter. Repeat the stand on a Mac before Agent Teams Frontend moves.

### Stage 3 checks

- **Archive:** file list, closed internal imports, all entries.
- **Types:** a separate consumer of the packed packages, as in
  [ADR-0001](../decisions/0001-tamagui-as-the-single-ui-base.md). It checks every
  entry and compiles the documentation examples. Full declaration checking misses
  an `any` in a public type, so wrong prop values that must not compile are
  required for each component. Tamagui does not report a misspelled token such as
  `$surfce`, so token names in the library are typed through `ThemeRole`.
- **Screenshots** cover one gallery of all three components, two brands and
  light and dark modes. The [Chromium test](../../packages/ui-tamagui/tests/visual/gallery.spec.ts)
  compares all four images on Linux. Generate proposals with the
  [reference workflow](../../.github/workflows/ui-visual-references.yml) on
  the reviewed revision. Inspect the four PNGs before checking them in.
  Ordinary CI compares without updating. Retain contrast, focus, layout and
  keyboard checks because a matching image cannot prove accessibility.
- **Trial archives:** CI keeps the packed packages of each pull request. A product
  installs them in its branch, without `npm link` and without trial versions in npm.
- Electron runs on each pull request, on Linux. Simulators run by hand before a
  release if dependencies, `Dialog` or platform code changed.

### Qualification of 0.2.0

The same pair of local archives was installed in the compact web and Expo touch
fixtures and rehearsed in a copy of the Expo and Electron starter. The starter
used React 19.3.1, Tamagui 3.3.3, Expo 58.1.5, React Native 0.88.2 and safe area
context 5.11.1. Its previous 0.1.1 lock was checked separately. The rehearsal
covered single-page, static and server output in three browsers, an unpackaged
macOS Electron host, and iOS and Android Hermes exports. Each export selected
the native styles entry. The registry workflow separately verifies the bytes it
publishes.

Device execution is deferred for this release. Native runtime support remains
unqualified until the [touch fixture](../../fixtures/touch/App.tsx) runs on
both platforms. Repeat the standard form flow and the `native-dialog` view in
[the native scenarios](../../packages/ui-tamagui/tests/native). Check nested
presentation, background traversal, keyboard overlap, read-only transitions
and removal of the trigger. Record what TalkBack and VoiceOver actually read
on hardware. Keep a product on its previously qualified native build until its
own adoption checks pass.

## Release rules

- The UI packages are published after the template has moved to the archives, so
  API problems are found before a version becomes permanent. A version number
  cannot be used again.
- The archive checked in CI is the one released, byte for byte.
- One release workflow, based on the central npm workflow, serves all packages. It
  accepts only `X.Y.Z` versions. The Electron shell uses it first, so the release
  path is proven before the UI.
- That workflow needs an existing package. For the first version of each package
  the owner publishes the archive built and checked in CI and sets up trusted
  publishing, then a manual run confirms the version. Later releases are automatic.
  The steps are in [Package releases](releases.md).
- While versions are `0.x`, a breaking change is a minor release with a changelog
  and a migration guide. Automatic code changes are written only for large
  mechanical replacements.
- Documentation ships inside the package: `README` with a quick start, an example
  that uses all three components and the props of each, and `CHANGELOG`. A separate
  `docs/` is added when the components no longer fit in the `README`. Template instructions link
  to the documentation of the installed version.
- To roll back, restore both exact pins, the lock file and the matching
  application code. Rebuild any affected native binaries.

## Open risks

- Tamagui releases often. Updates go through the full matrix.
- The strict content policy setup depends on Tamagui internals and is checked in CI.
- Table rows on Tamagui can be slow on weak machines, see the
  [measurement](#dense-screen-measurement). Check it in the real application.
- Not checked: physical devices, screen readers beyond the focus of the dialog, a
  real IME, Android 10 and older, a packaged and signed Electron application.
