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
[ADR-0003](../decisions/0003-local-admission-for-0-x-packages.md). Stages 0 and 1
are done here. `ui-tamagui` does not exist yet, so its API below is a plan.

## API of `ui-theme`

See the [package README](../../packages/theme/README.md).

## API of `ui-tamagui`

Optional props are declared as `?: T | undefined`. Internal files are closed
through `exports`.

| Component | Props |
| --- | --- |
| `TextField` | `label`, `value`, `onChange`, `hint`, `error`, `placeholder`, `disabled`, `readOnly`, `onSubmit`, `size`, `testID`, `ref.focus()` |
| `Button` | `label`, `onPress`, `icon`, `iconOnly`, `tone`, `size`, `pending`, `disabled`, `testID` |
| `Dialog` | `open`, `onOpenChange`, `trigger` (optional), `title`, `description`, `children`, `actions` |

- **Size:** `sm`, `md` (default) or `lg`. The package sets the height, `lg` is at
  least 48. The host config cannot change it.
- **`TextField`:** a product sets `readOnly` while saving, because `disabled`
  loses focus. `onSubmit` ignores Enter that confirms IME input or is held down.
- **`Button`:** `primary` uses `accent` and `onAccent`; `neutral` uses `border` as
  the fill and `text`; `danger` uses `panel` with `danger` text and outline. Hover
  and press use only checked pairs. `pending` keeps focus and the name, sets
  `aria-busy` and ignores presses. `label` is always required and stays the
  accessible name with `iconOnly`. `ref` and ARIA attributes are passed through.
- **`Dialog`:** the product accepts or refuses closing in `onOpenChange`, which
  also receives Escape, a press outside and Android Back. Without `trigger`, focus
  returns to where it was.

| Entry | Purpose |
| --- | --- |
| `/config` | `createUiConfig({ themes, fonts? })` builds the Tamagui config and applies `toTamaguiTheme` to each theme. Product colors are added next to the shared roles and passed through unchanged |
| `/theme` | `toTamaguiTheme(theme)` for special cases, without UI code |
| `/styles` | `installThemeStyles(readCss)` installs theme CSS under a strict content policy. On a server and in native it does nothing and returns `false` |

**Platform files:** the web build does not import `react-native`. Variants are
selected by `exports` conditions: `react-native` for native, `default` for web.
A published package cannot rely on `.native.js` suffixes: Metro does not apply
them to an `exports` entry or to internal imports that end in `.js`.

## Product duties

1. One copy of React and of Tamagui.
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
| Parallel: `electron-shell` | Paths outside `root`, foreign origins and unsafe policies are refused, window security cannot be weakened, the template uses the package and has no copy |
| 1. `ui-theme` | An incomplete theme, an unknown key, a wrong color and each bad contrast pair are rejected; the four template themes keep their values; `fixtures/theme-only` works from the archive without React |
| 2. `ui-tamagui` | One archive passes the web, Electron, iOS and Android scenarios in the `compact` and `touch` fixtures |
| Parallel: dense screen | Limits are written before the run, and a long list, a tree, resizable panels and an embedded editor are measured in Electron against plain DOM |
| 3. Automatic checks | Archive, types, four screenshots and the web matrix run on each pull request, and CI keeps the packed archives |
| 4. Template on archives | The template uses the packages instead of its own copies, and a project created from it builds |
| 5. Release `0.1.0` | The packages install from npm in a clean project |
| 6. Cleanup | The remaining experiments are removed and one implementation is left |

The UI packages are published after the template has moved to the archives, so API
problems are found before a version becomes permanent.

## Open risks

- Tamagui releases often. Updates go through the full matrix.
- Dense desktop screens may be too slow. The measurement above decides.
- Not checked: physical devices, screen readers, a real IME, Android 10 and older,
  a packaged and signed Electron application.
