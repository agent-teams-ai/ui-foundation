#!/bin/sh
# usage: matrix.sh <ui-dir> ; runs every web probe of the current candidate in three engines and stops at the first failure.
set -eu
ui=$(cd "$1" && pwd); cd "$(dirname "$0")"
for engine in chromium firefox webkit; do
  for probe in browser pending-browser text-browser states-browser axe-browser cycles-browser two-host-theme i18n-browser responsive-browser dual-root-browser plain-comparison-browser; do
    output=$(ENGINE=$engine ./run.sh "$ui" 1 node "$probe.ts") || { printf '%s\n' "$output"; echo "[$probe $engine] FAIL" >&2; exit 1; }
    printf '%s\n' "$output" | sed "s/^/[$probe $engine] /"
  done
done
