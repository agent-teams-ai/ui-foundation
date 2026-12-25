#!/bin/sh
# usage: run.sh <ui-dir> <strict 0|1> <command...> ; serves both built consumers on loopback and runs the command in this directory.
set -eu
ui=$(cd "$1" && pwd); strict=$2; shift 2
cd "$(dirname "$0")"
logs=$(mktemp -d); pids=
cleanup() { [ -z "$pids" ] || kill $pids 2>/dev/null || :; rm -rf "$logs"; }
trap cleanup EXIT
trap 'exit 130' INT
trap 'exit 143' TERM

serve() { # <consumer> <port>
  SPIKE_HASH_SET=empty-style SPIKE_STRICT=$strict SPIKE_MODE=single SPIKE_ROOT=$ui/$1/dist SPIKE_PORT=$2 node static-server.ts >"$logs/$1" &
  pid=$!; pids="$pids $pid"
  # The server prints one line once it listens; a taken port ends the process instead.
  until [ -s "$logs/$1" ]; do
    kill -0 "$pid" 2>/dev/null || { echo "server for $1 did not start on port $2" >&2; exit 1; }
    sleep 0.1
  done
}
serve compact 18900
serve touch 18901
# In the background, so that a signal interrupts the wait and stops the probe as well.
"$@" & probe=$!; pids="$pids $probe"
wait "$probe"
