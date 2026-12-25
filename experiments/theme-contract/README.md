# Private theme contract experiment

This private experiment defines nine neutral readonly color roles. The canonical role tuple also defines the TypeScript type. A complete valid base and optional bounded overrides produce a fresh frozen flat value. Validation rejects missing or inherited base properties, invalid values, unknown keys and symbol keys. Each color uses opaque six-digit sRGB hex. Consumers own their brand data, component styles and DTCG generation. The fixtures supply the example colors.

This helper has no renderer, product policy or updater. A host can replace a compatible value. Live replacement, renderer integration and accessibility require separate qualification. A structurally valid override can produce unreadable colors, so a host calls `contrastFailures` on the final theme and keeps the previous one when the list is not empty:

```ts
const next = createTheme(brand, overrides); // throws on malformed input
if (contrastFailures(next).length === 0) current = next;
```

It covers six text pairs at 4.5:1: text and muted on surface and panel, onAccent on accent, danger on panel. Borders, the focus indicator and hover, pressed and disabled states depend on the control that draws them; the neighboring form and dialog experiment checks those as rendered.

`themeRoles` is the public list of roles. Until a token generator imports it, `tests/template-drift.ts` in this directory compares it with the generator and the generated themes of a frontend template checkout and fails on a missing, extra or renamed role in either place.

## Scope and critique

| Candidate | Confidence / reliability / complexity (10 hardest) | Estimated handwritten LOC | Boundary |
| --- | --- | --- | --- |
| Flat value contract with bounded overrides | 7 / 7 / 2 | 30–60 | Fits nine flat roles and needs consumer contrast checks |
| Consumer-owned full objects | 8 / 7 / 1 | 10–30 per consumer | Requires repeated shape and runtime checks |
| General DTCG resolver here | 3 / 4 / 8 | 300+ | Duplicates generator responsibility |

The first critique identified untyped inputs and unwanted properties. Runtime validation checks the complete base and each override before copying the exact roles. The second critique identified shared mutation. The function creates and freezes an independent flat result. Separate installation roots and distinct fixtures provide bounded same-artifact evidence. Release compatibility and application E2E remain open.

## Reproduce

Run from the repository root with Node 26.12.1 and TypeScript 7.1.2 on PATH or set `TSC` to the absolute compiler path. Use a new disposable directory outside the checkout. The shell stops when compilation or any consumer check fails. Offline npm installs the same local archive in both roots without lifecycle scripts.

```sh
set -eu
export ROOT="$PWD"
TSC="${TSC:-$(command -v tsc)}"
test "$("$TSC" --version)" = "Version 7.1.2"
export PROOF="$(mktemp -d)"
export TMPDIR="$PROOF" npm_config_cache="$PROOF/cache"
"$TSC" --version
"$TSC" -p experiments/theme-contract/tsconfig.json
npm pack ./experiments/theme-contract --pack-destination "$PROOF" --ignore-scripts --json > "$PROOF/pack.json"
shasum -a 256 "$PROOF/theme-contract-experiment-0.0.2.tgz"
for name in alpha beta; do
  mkdir -p "$PROOF/$name"
  cp "experiments/theme-contract/consumers/$name/main.ts" experiments/theme-contract/consumers/package.json experiments/theme-contract/consumers/tsconfig.json "$PROOF/$name/"
  (cd "$PROOF/$name" && npm install --offline --no-audit --no-fund --ignore-scripts "$PROOF/theme-contract-experiment-0.0.2.tgz" && "$TSC" -p tsconfig.json && node dist/main.js)
  for file in index.js index.d.ts contrast.js contrast.d.ts theme.js theme.d.ts; do
    cmp "$ROOT/experiments/theme-contract/dist/$file" "$PROOF/$name/node_modules/theme-contract-experiment/dist/$file"
  done
done
shasum -a 256 "$ROOT/experiments/theme-contract/dist/index.js"
# Drift against the token generator. TEMPLATE is a typescript-frontend-template checkout; it needs no install.
if [ -n "${TEMPLATE:-}" ]; then node experiments/theme-contract/tests/template-drift.ts "$TEMPLATE"; fi
```

Each installation is compared byte for byte with the build, including declarations. The strict compiler projects exercise installed declarations and negative type controls. Runtime tests cover independent brands, component styles, immutable values, malformed bases, masked missing and invalid values, unknown and symbol keys, and an unreadable override that leaves the previous theme in place. The archive hash identifies a particular run. It does not establish reproducible archive bytes across builds.
