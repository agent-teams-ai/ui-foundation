# Private theme contract experiment

This private experiment defines nine neutral readonly color roles. The canonical role tuple also defines the TypeScript type. A complete valid base and optional bounded overrides produce a fresh frozen flat value. Validation rejects missing or inherited base properties, invalid values, unknown keys and symbol keys. Each color uses opaque six-digit sRGB hex. Consumers own their brand data and component styles. The template owns generation and DTCG handling. Its generated colors serve as examples.

This helper has no renderer, product policy or updater. A host can replace a compatible value. Live replacement, renderer integration and accessibility require separate qualification. Consumers must check final palette contrast, pairing semantics and focus visibility after overrides. A structurally valid override can produce unreadable colors.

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
shasum -a 256 "$PROOF/theme-contract-experiment-0.0.0.tgz"
for name in alpha beta; do
  mkdir -p "$PROOF/$name"
  cp "experiments/theme-contract/consumers/$name/main.ts" experiments/theme-contract/consumers/package.json experiments/theme-contract/consumers/tsconfig.json "$PROOF/$name/"
  (cd "$PROOF/$name" && npm install --offline --no-audit --no-fund --ignore-scripts "$PROOF/theme-contract-experiment-0.0.0.tgz" && "$TSC" -p tsconfig.json && node dist/main.js)
  for file in index.js index.d.ts; do
    cmp "$ROOT/experiments/theme-contract/dist/$file" "$PROOF/$name/node_modules/theme-contract-experiment/dist/$file"
  done
done
shasum -a 256 "$ROOT/experiments/theme-contract/dist/index.js"
```

Each installation is compared byte for byte with the build, including declarations. The strict compiler projects exercise installed declarations and negative type controls. Runtime tests cover independent brands, component styles, immutable values, malformed bases, masked missing and invalid values, unknown and symbol keys. The archive hash identifies a particular run. It does not establish reproducible archive bytes across builds.
