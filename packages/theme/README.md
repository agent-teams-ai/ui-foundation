# @agent-teams/ui-theme

Color roles shared by all products, with validation, a contrast check and
conversion from design tokens. Plain TypeScript with no dependencies: no React,
DOM or Node APIs. Each product keeps its own colors.

## Quick start

```ts
import { checkContrast, createTheme, type Theme, type ThemeOverrides } from "@agent-teams/ui-theme";

export const brand = createTheme({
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

/** Returns the current theme when the change makes something unreadable. */
export function customize(current: Theme, overrides: ThemeOverrides): Theme {
  const next = createTheme(current, overrides);
  return checkContrast(next).length === 0 ? next : current;
}
```

From resolved [DTCG](https://www.designtokens.org/TR/2025.10/format/) tokens:

```ts
import { checkContrast } from "@agent-teams/ui-theme";
import { themeFromDtcg } from "@agent-teams/ui-theme/dtcg";

export function buildTheme(tokens: unknown) {
  const theme = themeFromDtcg(tokens);
  const failures = checkContrast(theme);
  if (failures.length > 0) {
    throw new Error(
      failures.map((f) => `${f.foreground}/${f.background}: ${f.ratio} < ${f.minimum}`).join("\n"),
    );
  }
  return theme;
}
```

## API

| Export                               | Purpose                                                                                                                                                                      |
| ------------------------------------ | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `themeRoles`, `ThemeRole`            | The only list of roles                                                                                                                                                       |
| `Theme`, `ThemeOverrides`            | One `#rrggbb` color for every role, or for some of them                                                                                                                      |
| `createTheme(base, overrides?)`      | Returns a frozen copy with lowercase colors. Throws a `TypeError` on a missing role, an unknown key or another color format. An override of `undefined` keeps the base color |
| `checkContrast(theme)`               | Returns a `ContrastFailure` for each pair below its limit. An empty list means the theme is readable                                                                         |
| `themeFromDtcg(tokens)` from `/dtcg` | Converts a flat group of color tokens, one per role, to a `Theme`. Throws a `TypeError` on aliases, references, nested tokens, transparency and color spaces other than sRGB |

| Role                 | Use                                                               |
| -------------------- | ----------------------------------------------------------------- |
| `surface`, `panel`   | Page background, background of a raised area                      |
| `text`, `muted`      | Main text, secondary text                                         |
| `accent`, `onAccent` | Main action and the text on it                                    |
| `border`             | Dividers, the outline of a panel and the fill of a neutral button |
| `controlBorder`      | Outline of a field or another control that is recognized by it    |
| `focus`              | Focus indicator                                                   |
| `danger`             | Errors and destructive actions                                    |

`checkContrast` compares:

- at least 4.5: `text` and `muted` on `surface`, `panel` and `border`; `onAccent`
  on `accent`; `danger` on `surface` and `panel`;
- at least 3: `controlBorder` and `focus` on `surface` and `panel`.

It does not cover outlines drawn with `border`, which must not carry meaning, disabled controls or colors a
product adds.

## What stays in the product

- Brand colors, token files and running the token tool. `themeFromDtcg` accepts
  the token tree of Style Dictionary when no color transform is applied.
- The choice between light and dark.
- Colors outside the shared roles, for example `success`. Keep them next to the
  theme. Run `checkContrast` on the theme before merging them, because it rejects
  unknown roles, and check the product colors separately.
- Checking contrast after all overrides. `createTheme` does not do it.

## Versions

While the version is `0.x`, a breaking change is a minor release with a migration
note in the [changelog](CHANGELOG.md). These changes are breaking: adding,
removing or renaming a role, changing its meaning, adding a contrast pair or
raising a limit, and rejecting input that was accepted before. The package is
released together with `ui-tamagui` under the same version.

## Development

Run from this directory with the Node version from the repository root. The
package has its own lock file.

```sh
pnpm install --frozen-lockfile --ignore-scripts
pnpm sdk:check
pnpm sdk:pack
```

`sdk:check` runs the types and tests, then packs with the same command as
`sdk:pack` and installs the archive in a copy
of [`fixtures/theme-only`](https://github.com/agent-teams-ai/ui-foundation/tree/main/fixtures/theme-only),
where nothing else is installed.

## Adoption record

The package follows the [Universal SDK standard](https://github.com/agent-teams-ai/.github/blob/main/docs/universal-sdk-standard.md),
profile E (embedded library).

- **Public contract:** the root entry and `/dtcg`. ESM with type declarations.
- **Checked:** the packed archive on Node 26, with full declaration checking and
  both `NodeNext` and `Bundler` module resolution.
- **Not checked:** running it in browsers and in Hermes. That belongs to the
  checks of `ui-tamagui`.
- **Status:** published on npm. Not yet used by a product.
