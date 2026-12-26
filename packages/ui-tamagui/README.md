# @agent-teams/ui-tamagui

`TextField`, `Dialog` and `Button` for web, Electron and Expo, built on
[Tamagui](https://tamagui.dev). One API on all platforms. Each product keeps its
own colors, fonts, texts and icons.

## Quick start

```sh
npm install --save-exact @agent-teams/ui-tamagui@0.2.0 @agent-teams/ui-theme@0.2.0
npm install tamagui@~3.3.3 @tamagui/config@~3.3.3 react@~19.3.0
```

Install the matching pair above. For a newer release, choose the component version
once and install the exact theme version declared in its `peerDependencies`.
The two `latest` tags can temporarily differ during a release. `--save-exact`
records versions after selection and does not make independent tag selection safe.

The tested line uses Tamagui 3.3 and React 19.3. In an Expo 58 application
use React Native 0.88 and add `react-native-safe-area-context@~5.11.1`. These
peers are optional for a web-only installation. Enable strict peer checks in
the product and qualify the whole combination when changing any one package.

`ui.ts` builds the Tamagui config of the product:

```tsx
// ui.ts
import { createUiConfig } from "@agent-teams/ui-tamagui/config";
import { installThemeStyles } from "@agent-teams/ui-tamagui/styles";
import { checkContrast, createTheme } from "@agent-teams/ui-theme";
import { createTamagui } from "tamagui";

const light = createTheme({
  surface: "#f4f8fc",
  panel: "#ffffff",
  text: "#142538",
  muted: "#4b5f75",
  accent: "#0754a5",
  onAccent: "#ffffff",
  border: "#cbd9e7",
  controlBorder: "#788a9e",
  focus: "#0754a5",
  danger: "#ae2537",
});
if (checkContrast(light).length > 0) throw new Error("The theme is not readable");

export const config = createTamagui(
  // `success` belongs to this product. It is passed through unchanged.
  createUiConfig({ themes: { light: { ...light, success: "#17663a" } } }),
);

type Config = typeof config;
declare module "tamagui" {
  interface TamaguiCustomConfig extends Config {}
}

export const stylesInstalled = installThemeStyles("example-product", () => config.getCSS());
```

`Rename.tsx` uses the components:

```tsx
// Rename.tsx
import { Button, Dialog, TextField, type TextFieldHandle } from "@agent-teams/ui-tamagui";
import { useRef, useState } from "react";
import { TamaguiProvider } from "tamagui";
import { config, stylesInstalled } from "./ui";

export function Rename({ save }: { readonly save: (name: string) => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [error, setError] = useState<string>();
  const [pending, setPending] = useState(false);
  const field = useRef<TextFieldHandle>(null);
  const busy = useRef(false); // state is too late for the second of two quick presses

  async function submit() {
    if (busy.current) return;
    if (!name.trim()) {
      setError("Enter a name");
      field.current?.focus();
      return;
    }
    busy.current = true;
    setError(undefined);
    setPending(true);
    try {
      await save(name.trim());
      setOpen(false);
    } catch {
      setError("Could not save. Try again.");
    } finally {
      busy.current = false;
      setPending(false);
    }
  }

  return (
    <TamaguiProvider config={config} defaultTheme="light" disableInjectCSS={stylesInstalled}>
      <Dialog
        open={open}
        // A running save cannot be taken back, so the dialog stays open.
        onOpenChange={(next) => (next || !busy.current) && setOpen(next)}
        trigger={<Button label="Rename" />}
        title="Rename project"
        description="Everyone in the project sees the name."
        actions={
          <>
            <Button label="Cancel" disabled={pending} onPress={() => setOpen(false)} />
            <Button label="Save" tone="primary" pending={pending} onPress={() => void submit()} />
          </>
        }
      >
        <TextField
          ref={field}
          label="Name"
          value={name}
          onChange={setName}
          error={error}
          readOnly={pending}
          onSubmit={() => void submit()}
        />
      </Dialog>
    </TamaguiProvider>
  );
}
```

## Components

All texts come from the product. Styles cannot be passed in: change the look with
the theme, then `size` and `tone`, then composition through `children`, `icon` and
`actions`. For layout and plain text use Tamagui directly.

`size` is `sm` (32), `md` (40, default) or `lg` (48). The spacing of the host
config does not change these heights. Use `lg` on touch screens.

| `Button`                                                              |                                                                                                                                             |
| --------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`                                                               | Required. Visible text and accessible name                                                                                                  |
| `onPress`                                                             | Called without arguments. Optional, because a `Dialog` trigger gets it from the dialog                                                      |
| `icon`, `iconOnly`                                                    | A ready element, hidden from assistive technology. With `iconOnly` the label is only the accessible name                                    |
| `tone`                                                                | `neutral` (default), `primary` or `danger`                                                                                                  |
| `pending`                                                             | Shows progress and ignores presses. Keeps focus and the name, sets `aria-busy` and `aria-disabled`                                          |
| `disabled`                                                            | Loses focus on web. During a save prefer `pending` on the pressed button                                                                    |
| `size`, `testID`, `ref.focus()`                                       |                                                                                                                                             |
| `aria-pressed`                                                        | For a button that stays chosen. In native it is reported as "selected". The look does not change, so choose another `tone` or `icon` for it |
| `aria-haspopup`, `aria-expanded`, `aria-controls`, `aria-describedby` | Passed through. Native has only `aria-expanded`                                                                                             |

| `TextField`                                                |                                                                                                                                                                                 |
| ---------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `label`, `value`, `onChange`                               | Required. `onChange` gets the text                                                                                                                                              |
| `hint`, `error`                                            | Text below the field. The error replaces the hint, marks the field invalid and is announced to a screen reader when it appears or changes                                       |
| `type`                                                     | `text` (default), `email`, `password` or `tel`. Hides a password and chooses the keyboard. The value is not checked                                                             |
| `autoComplete`                                             | `username`, `email`, `current-password`, `new-password`, `one-time-code`, `name`, `tel` or `off`, for password managers and the system. The names are the same on all platforms |
| `maxLength`                                                | Limits typing. A longer `value` is not cut                                                                                                                                      |
| `onBlur`                                                   | Focus left the field. Called without arguments                                                                                                                                  |
| `readOnly`                                                 | Blocks edits while saving. A native field may lose focus. Restore focus after making it editable                                                                                |
| `onSubmit`                                                 | Enter or the submit key of the keyboard. Ignores Enter that confirms IME input or is held down                                                                                  |
| `placeholder`, `disabled`, `size`, `testID`, `ref.focus()` |                                                                                                                                                                                 |

| `Dialog`                                      |                                                                                                                                |
| --------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------ |
| `open`, `onOpenChange`                        | The product owns the state. A close request also comes from Escape, a press outside and Android Back. Keep `open` to refuse it |
| `trigger`                                     | Optional. One element that opens the dialog and gets focus back, see below. Without it, focus returns to where it was          |
| `title`, `description`, `children`, `actions` | Required                                                                                                                       |

A `trigger` is the shared `Button` or a component that passes `ref`, `onPress` and
all `aria-*` props on to its button. A wrapper that drops them does not open the
dialog. TypeScript cannot check this, but a development build warns about a
missing `ref`.

On native platforms, Dialog requests accessibility focus on its title unless
the product has focused a field in the dialog. Closing it requests focus on a
connected trigger or the previously focused text field. If both disappear, the
product must choose a new focus target. Verify these transitions with the
screen reader on each platform you ship.

## Other entries

| Entry     | Purpose                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                                      |
| --------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `/config` | `createUiConfig({ themes, fonts? })` returns the input for `createTamagui`. The components use the fonts `body` and `heading`, made with Tamagui's `createFont`; the system font is the default. A font file loaded in native needs a `face` with a file for weight 600, otherwise labels and titles look regular on Android. The result can be extended before `createTamagui`. The provider renders the theme class itself, not on `<html>`, so a page background from the theme belongs on an element inside the provider |
| `/theme`  | `toTamaguiTheme(theme)` converts one theme. Throws a `TypeError` on a missing or malformed role, and when a product color takes a reserved name such as `background`                                                                                                                                                                                                                                                                                                                                                         |
| `/styles` | `installThemeStyles(owner, readCss)` installs the theme CSS under a strict content policy. On a server and in native it does nothing and returns `false`                                                                                                                                                                                                                                                                                                                                                                     |

## What the product must do

1. Keep one React and Tamagui runtime and one config per application. The host
   owns the document stylesheet. Embedded features use the host provider. A
   separate product with an independent config needs a separate document.
2. Build the config with `createUiConfig`. Without it the components do not find
   their colors, and TypeScript does not report it.
3. Call `checkContrast` after all color overrides.
4. Call `installThemeStyles(owner, readCss)` once before the first render and
   pass its return value as `disableInjectCSS`. Use a stable nonempty product
   ID across reloads. A different owner or incompatible server CSS throws
   before the host replaces any styles. For server and static rendering put
   `<meta name="ui-theme-owner" content="example-product" />` in the HTML,
   matching that ID. This lets the installer retain extra atomic rules after
   checking the config. Without a marker the server stylesheet must match
   the complete config exactly.
   A strict client policy must allow the hash of an empty style element,
   `style-src 'self' 'sha256-47DEQpj8HBSa+/TImW+5JCeuQeRkm5NMpJWZG3hSuFU='`.
   Server-rendered inline styles need their own policy and verification.
5. Own validation, the operation and its errors. Return focus to an invalid field
   with `ref.focus()`, and guard against a second submit of the same operation.
6. In React Native, wrap the application in its own safe area. The dialog keeps
   itself above the keyboard. Put fields of a page in a `ScrollView`, on iOS with
   `automaticallyAdjustKeyboardInsets`. A field with an error then scrolls so that
   the keyboard does not cover the error.
7. The native dialog presents a React Native Modal with its own safe area.
   Close it before changing routes or opening another dialog. The host owns
   those transitions. Remove portal hosts introduced solely for Dialog.

Bundlers choose the platform by the `react-native` condition of `exports`. Metro
sets it for iOS and Android. A web build does not import `react-native`. The
development server of Vite needs `define: { "process.env": {} }`, because Tamagui
reads other variables than `NODE_ENV`.

`skipLibCheck: true` is needed where `/config` is imported, because the
declarations of Tamagui do not pass a full check. The other entries do.

## Development

Run from this directory with the Node version from the repository root. The
package and each fixture have their own lock file.

```sh
(cd ../theme && pnpm install --frozen-lockfile --ignore-scripts && pnpm build)
pnpm install --frozen-lockfile --ignore-scripts
pnpm exec playwright install chromium firefox webkit
pnpm sdk:check
```

`sdk:check` packs both UI packages, installs the archives in
[`fixtures/compact`](https://github.com/agent-teams-ai/ui-foundation/tree/main/fixtures/compact)
(Vite) and
[`fixtures/touch`](https://github.com/agent-teams-ai/ui-foundation/tree/main/fixtures/touch)
(Expo), then checks the archive, types, bundles and the browser scenarios.
`ENGINES=chromium` limits the browsers. After it, `pnpm test:electron` runs the
dialog scenario in the Electron shell of this repository; install the packages of
`../electron-shell` first. The simulator scenarios in `tests/native` are started by
hand before a release. With
`CHECKED_ARCHIVE_DIR` set, the checked archives are kept for the
[release](https://github.com/agent-teams-ai/ui-foundation/blob/main/docs/architecture/releases.md#ui-packages).

Renovate does not update the two fixtures, because their packages come from the
archives. When the tested line changes, edit the versions in both
`fixtures/*/package.json` and run `UPDATE_LOCK=1 node tests/install-fixtures.ts`.

## Adoption record

The package follows the [Universal SDK standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md),
profile E (embedded library), and is admitted by
[ADR-0003](https://github.com/agent-teams-ai/ui-foundation/blob/main/docs/decisions/0003-local-admission-for-0-x-packages.md).

- **Public contract:** the root entry, `/config`, `/theme` and `/styles`. ESM with
  type declarations. Only `/config` exposes Tamagui types.
- **Checked in CI on every change:** one archive installed in both fixtures; its
  file list, imports and closed internals; full declaration checking of every entry
  except `/config`, with wrong props that must not compile; the examples above;
  server rendering; which variant Vite and Metro take for web, iOS and Android. In
  Chromium, Firefox and WebKit: validation, synthetic IME events, focus, axe, right
  to left text, window sizes that match zoom of 200% and 400%, control heights
  under a changed host config, and a strict content policy without violations.
  Also the dialog scenario in `@agent-teams/electron-shell` with Electron 45.8.2 on
  Linux. On macOS it was run by hand.
- **Historical checks for 0.1.x on 2026-12-25 on macOS:** in Expo Go 58 on an Android 16
  emulator and an iOS 26.3 simulator. The dialog scenario: keyboard, rejected save,
  double press, theme switch, a press outside, and Back on Android. The keyboard,
  hidden password, `maxLength` and `onBlur` of the fields for signing in, and the
  offer of saved passwords on iOS. The error of a focused field stays above the
  keyboard on a page, also on a page behind the bottom bar, and on iOS in the dialog.
  `ref.focus()` works in the update that ends `readOnly`. Labels and titles are bold on Android with
  the system font and with `serif`. With TalkBack and VoiceOver: moving to the title
  or to a focused field when the dialog opens and back to the trigger, the
  announcement of an error, and the selected state of a button (on iOS read from the
  accessibility tree, not heard).
- **Not checked:** in native, `type="tel"`, filling from a password manager and
  `autoComplete` on Android; physical devices, screen readers beyond these steps,
  a real IME, a native build without Expo Go, older Android and iOS,
  landscape and large system text in native, a packaged Electron application,
  Windows and Linux desktops.
- **Native changes in 0.2.0:** the modal window replaces a portal that let
  screen readers reach background controls. Read-only inputs now refuse native
  edits even while focused. Repeat forward and reverse traversal, field
  editing with an IME, dismissal and focus return on real devices. The earlier
  observations above do not qualify this version. With the keyboard open, a
  tall dialog can require scrolling. Open only one dialog at a time.
- **Status:** published 0.x line. Production adoption remains pending.
