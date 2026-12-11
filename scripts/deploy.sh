#!/usr/bin/env bash
# Builds the site and copies it to the server.
#
#   ./scripts/deploy.sh
#
# Nothing on the server is built: the bundle is made here and only the
# finished files are sent, so a broken build never reaches display.mk.

set -euo pipefail

SERVER="${DISPLAY_MK_SERVER:-kiko@159.195.5.43}"
REMOTE_DIR="/var/www/display.mk"
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"

cd "$ROOT"

echo "→ Градам..."
CI=false npm run build

if [ ! -f build/index.html ]; then
  echo "✗ build/index.html не постои — градењето не успеа" >&2
  exit 1
fi

echo
echo "→ Качувам на $SERVER:$REMOTE_DIR"
# --delete removes files on the server that no longer exist in the build,
# so old hashed bundles do not pile up forever.
#
# ИСКЛУЧОК: images/tvs/neptun/ не смее да биде во опсегот на --delete. Тие
# слики ги симнува ноќното скрапирање ДИРЕКТНО на серверот (scrapeNeptun.js)
# и НИКОГАШ не стигнуваат до овој локален repo — без ова исклучување, секој
# рачен deploy ги бришеше сите слики додадени од последното симнување.
SSH_OPTS=(-o BatchMode=yes -o ConnectTimeout=15)
RSYNC_OPTS=(--delete --info=stats1 --exclude=images/tvs/neptun/)

if command -v rsync >/dev/null 2>&1; then
  rsync -az "${RSYNC_OPTS[@]}" -e "ssh ${SSH_OPTS[*]}" build/ "$SERVER:$REMOTE_DIR/"
else
  # rsync го нема во Git Bash на Windows. Затоа билдот се праќа како tar во
  # привремена папка на серверот, а rsync (кој постои на серверот) ја прави
  # истата синхронизација таму — со истото --delete и истиот исклучок.
  echo "  (rsync нема локално — праќам преку tar + ssh)"
  STAGE="/tmp/displaymk-build-$$"
  tar -C build -czf - . | ssh "${SSH_OPTS[@]}" "$SERVER" \
    "rm -rf $STAGE && mkdir -p $STAGE && tar -xzf - -C $STAGE \
     && rsync -a ${RSYNC_OPTS[*]} $STAGE/ $REMOTE_DIR/; \
     rc=\$?; rm -rf $STAGE; exit \$rc"
fi

echo
echo "→ Проверувам..."
# Преку Cloudflare, не директно на серверот: портите 80/443 се отворени само
# за Cloudflare (види scripts/cf-firewall.sh), па директната проверка би
# истекла иако сајтот работи.
CODE=$(curl -sS -m 25 -o /dev/null -w "%{http_code}" https://display.mk/ || echo "000")

if [ "$CODE" = "200" ]; then
  echo "✓ Готово — display.mk враќа HTTP 200"
else
  echo "✗ display.mk враќа HTTP $CODE" >&2
  exit 1
fi
