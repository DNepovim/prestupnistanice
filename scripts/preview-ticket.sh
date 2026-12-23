#!/bin/bash
set -eu

if [ "$#" -lt 2 ] || [ "$#" -gt 3 ]; then
  echo "Usage: scripts/preview-ticket.sh <id> <worktree> [port]" >&2
  exit 2
fi

ID="$1"
WORKTREE="$2"
START_PORT="${3:-4400}"

MAIN_CHECKOUT="$(git -C "$WORKTREE" worktree list --porcelain | sed -n '1s/^worktree //p')"
LOG_DIR="${TMPDIR:-/tmp}/preview-ticket"
LOG="$LOG_DIR/ticket-$ID.log"
mkdir -p "$LOG_DIR"
: > "$LOG"

fail() {
  echo "FAILED: $*" >&2
  echo "Log: $LOG" >&2
  tail -n 5 "$LOG" >&2
  exit 1
}

[ -d "$WORKTREE" ] || fail "worktree $WORKTREE does not exist"
[ -n "$MAIN_CHECKOUT" ] || fail "cannot find the main checkout"

cd "$WORKTREE"

if [ ! -f .env ] && [ -f "$MAIN_CHECKOUT/.env" ]; then
  cp "$MAIN_CHECKOUT/.env" .env
fi

pnpm install --frozen-lockfile >> "$LOG" 2>&1 || fail "pnpm install"
pnpm exec astro sync >> "$LOG" 2>&1 || fail "astro sync"

PORT="$(node -e "
const net = require('node:net')
const tryPort = (port) => {
  const server = net.createServer()
  server.once('error', () => tryPort(port + 1))
  server.listen(port, () => server.close(() => console.log(port)))
}
tryPort(Number(process.argv[1]))
" "$START_PORT")"

nohup ./node_modules/.bin/astro dev --port "$PORT" --host localhost >> "$LOG" 2>&1 &
LAUNCHER=$!

attempt=0
until [ "$(curl -s -o /dev/null -w '%{http_code}' "http://localhost:$PORT/" || true)" = "200" ]; do
  attempt=$((attempt + 1))
  [ "$attempt" -lt 60 ] || fail "dev server did not return 200 on port $PORT"
  kill -0 "$LAUNCHER" 2> /dev/null || [ -n "$(lsof -tiTCP:"$PORT" -sTCP:LISTEN || true)" ] || fail "dev server exited"
  sleep 1
done

PID="$(lsof -tiTCP:"$PORT" -sTCP:LISTEN | head -n 1 || true)"
[ -n "$PID" ] || fail "cannot find the dev server pid on port $PORT"
echo "$PID" > "$WORKTREE/.astro-dev.pid"

echo "Preview ticket $ID: http://localhost:$PORT/ (pid $PID)"
echo "Stop: scripts/preview-stop.sh $WORKTREE"
