#!/bin/bash
set -eu

BASE_BRANCH="feat/book-detail-print-design"
MAX_FF_ATTEMPTS=5
FF_PAUSE=5

DRY_RUN=0
if [ "${1:-}" = "--dry-run" ]; then
  DRY_RUN=1
  shift
fi

if [ "$#" -ne 3 ]; then
  echo "Usage: scripts/ship-ticket.sh [--dry-run] <id> <branch> <worktree>" >&2
  exit 2
fi

ID="$1"
BRANCH="$2"
WORKTREE="$3"

MAIN_CHECKOUT="$(git -C "$WORKTREE" worktree list --porcelain | sed -n '1s/^worktree //p')"
LOG_DIR="${TMPDIR:-/tmp}/ship-ticket"
LOG="$LOG_DIR/ticket-$ID.log"
mkdir -p "$LOG_DIR"
: > "$LOG"

step=0
say() {
  echo "$*" | tee -a "$LOG"
}

fail() {
  say "FAILED: $*"
  say "Log: $LOG"
  tail -n 5 "$LOG" >&2
  exit 1
}

run() {
  step=$((step + 1))
  title="$1"
  shift
  if [ "$DRY_RUN" -eq 1 ]; then
    say "[$step] $title (dry-run: $*)"
    return 0
  fi
  say "[$step] $title"
  if ! "$@" >> "$LOG" 2>&1; then
    fail "step $step ($*)"
  fi
}

in_worktree() {
  ( cd "$WORKTREE" && "$@" )
}

free_port() {
  node -e "const s=require('node:net').createServer();s.listen(0,()=>{console.log(s.address().port);s.close()})"
}

rebase_onto_base() {
  if ! git -C "$WORKTREE" rebase "$BASE_BRANCH"; then
    conflicts="$(git -C "$WORKTREE" diff --name-only --diff-filter=U)"
    git -C "$WORKTREE" rebase --abort || true
    [ -n "$conflicts" ] && return 3
    return 1
  fi
}

merge_ff() {
  attempt=1
  while [ "$attempt" -le "$MAX_FF_ATTEMPTS" ]; do
    if git -C "$MAIN_CHECKOUT" merge --ff-only "$BRANCH"; then
      return 0
    fi
    [ "$attempt" -lt "$MAX_FF_ATTEMPTS" ] || return 1
    sleep "$FF_PAUSE"
    rebase_onto_base || return 2
    attempt=$((attempt + 1))
  done
  return 1
}

clean_worktree() {
  git -C "$MAIN_CHECKOUT" worktree remove --force "$WORKTREE"
  git -C "$MAIN_CHECKOUT" branch -D "$BRANCH"
}

if [ "$DRY_RUN" -eq 0 ]; then
  [ -n "$MAIN_CHECKOUT" ] || fail "cannot find the main checkout from $WORKTREE"
  [ -d "$WORKTREE" ] || fail "worktree $WORKTREE does not exist"
  [ "$(git -C "$WORKTREE" rev-parse --abbrev-ref HEAD)" = "$BRANCH" ] || fail "worktree is not on $BRANCH"
  [ -z "$(git -C "$WORKTREE" status --porcelain)" ] || fail "worktree has uncommitted changes"
  [ "$(git -C "$MAIN_CHECKOUT" rev-parse --abbrev-ref HEAD)" = "$BASE_BRANCH" ] || fail "main checkout is not on $BASE_BRANCH"
  [ -z "$(git -C "$MAIN_CHECKOUT" status --porcelain)" ] || fail "main checkout is not clean, ship by hand"
fi

say "Ship ticket $ID: $BRANCH -> $BASE_BRANCH (no push)"
echo "Worktree: $WORKTREE, main checkout: $MAIN_CHECKOUT" >> "$LOG"

step=$((step + 1))
if [ "$DRY_RUN" -eq 1 ]; then
  say "[$step] rebase $BRANCH onto $BASE_BRANCH (dry-run: git -C $WORKTREE rebase $BASE_BRANCH)"
else
  say "[$step] rebase $BRANCH onto $BASE_BRANCH"
  rebase_status=0
  rebase_onto_base >> "$LOG" 2>&1 || rebase_status=$?
  if [ "$rebase_status" -eq 3 ]; then
    say "CONFLICT: rebase onto $BASE_BRANCH was aborted, resolve it with an agent"
    say "Log: $LOG"
    exit 3
  fi
  [ "$rebase_status" -eq 0 ] || fail "rebase onto $BASE_BRANCH failed without a conflict"
fi

run "pnpm install" in_worktree pnpm install --frozen-lockfile
run "astro sync" in_worktree pnpm exec astro sync
run "pnpm check" in_worktree pnpm check
run "pnpm build" in_worktree pnpm build

if [ "$DRY_RUN" -eq 1 ]; then
  E2E_PORT="<free port>"
else
  E2E_PORT="$(free_port)"
fi
export E2E_PORT
run "e2e on port $E2E_PORT" in_worktree pnpm test:e2e --workers=1
run "a11y on port $E2E_PORT" in_worktree pnpm a11y --workers=1

step=$((step + 1))
if [ "$DRY_RUN" -eq 1 ]; then
  say "[$step] merge --ff-only $BRANCH into $BASE_BRANCH (dry-run: up to $MAX_FF_ATTEMPTS attempts)"
else
  say "[$step] merge --ff-only $BRANCH into $BASE_BRANCH"
  merge_status=0
  merge_ff >> "$LOG" 2>&1 || merge_status=$?
  [ "$merge_status" -eq 0 ] || fail "ff merge failed (status $merge_status), nothing was cleaned up"
fi

run "clean up worktree and branch" clean_worktree

if [ "$DRY_RUN" -eq 1 ]; then
  say "Dry run finished, nothing changed."
else
  say "Shipped $BRANCH at $(git -C "$MAIN_CHECKOUT" rev-parse --short HEAD) on $BASE_BRANCH. Log: $LOG"
fi
