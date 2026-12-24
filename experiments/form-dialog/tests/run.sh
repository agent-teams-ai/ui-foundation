#!/bin/sh
# usage: run.sh <ui-dir> <strict 0|1> <command...> ; serves both built consumers on loopback.
set -u
ui=$1; strict=$2; shift 2
SPIKE_HASH_SET=empty-style SPIKE_STRICT=$strict SPIKE_MODE=single SPIKE_ROOT=$ui/compact/dist SPIKE_PORT=18900 node static-server.ts >/dev/null & a=$!
SPIKE_HASH_SET=empty-style SPIKE_STRICT=$strict SPIKE_MODE=single SPIKE_ROOT=$ui/touch/dist SPIKE_PORT=18901 node static-server.ts >/dev/null & b=$!
sleep 1.5
"$@"; code=$?
kill $a $b; wait $a $b 2>/dev/null
exit $code
