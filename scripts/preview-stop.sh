#!/bin/bash
set -eu

if [ "$#" -ne 1 ]; then
  echo "Usage: scripts/preview-stop.sh <worktree>" >&2
  exit 2
fi

WORKTREE="$1"

if [ ! -d "$WORKTREE" ]; then
  echo "Worktree $WORKTREE does not exist"
  exit 0
fi

cd "$WORKTREE"
pnpm exec astro dev stop
rm -f .astro-dev.pid
