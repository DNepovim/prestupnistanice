#!/bin/bash
set -eu

if [ "$#" -ne 1 ]; then
  echo "Usage: scripts/preview-stop.sh <worktree>" >&2
  exit 2
fi

WORKTREE="$1"
PID_FILE="$WORKTREE/.astro-dev.pid"

if [ ! -f "$PID_FILE" ]; then
  echo "No preview recorded for $WORKTREE"
  exit 0
fi

PID="$(cat "$PID_FILE")"
OWN_CWD="$(cd "$WORKTREE" && pwd -P)"
PID_CWD="$(lsof -a -p "$PID" -d cwd -Fn 2> /dev/null | sed -n 's/^n//p' || true)"
if [ -n "$PID_CWD" ] && [ "$PID_CWD" = "$OWN_CWD" ]; then
  kill "$PID"
  echo "Stopped preview pid $PID"
else
  echo "Preview pid $PID is not a dev server of $WORKTREE, nothing stopped"
fi
rm -f "$PID_FILE"
