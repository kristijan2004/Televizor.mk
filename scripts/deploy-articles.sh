#!/usr/bin/env bash
# Ги качува новите статии на серверот и го објавува сајтот.
#
#   ./scripts/deploy-articles.sh              # качи нови статии + објави
#   ./scripts/deploy-articles.sh --dry-run    # само кажи што би направил
#   ./scripts/deploy-articles.sh --no-deploy  # само серверот, без објавување
#   ./scripts/deploy-articles.sh --force      # презапиши и изменети статии
#
# ЗОШТО ПОСТОИ ОВА
#
# `git push` НЕ ги носи статиите на display.mk, и `deploy.sh` исто не ги носи.
# Причината е што /opt/display-mk се полни со копирање, не со `git checkout`, а
# deploy.sh качува само build/ во /var/www/display.mk — никогаш src/content/.
#
# Значи секоја нова статија треба ДВЕ работи:
#   1. .md фајлот во /opt/display-mk/src/content/  → за админ-панелот и API-то
#   2. нов build во /var/www/display.mk/           → за да ја види посетителот
#
# Ако се направи само второто, статијата нема да се појави кога ќе ѝ дојде
# датумот. Ако само првото, панелот ја гледа но сајтот не. Оваа скрипта ги
# прави и двете, по ред, и проверува дека успеале.
#
# ШТО НАМЕРНО НЕ ПРАВИ
#
# Не презапишува статија што на серверот е РАЗЛИЧНА од локалната. Админ панелот
# ги менува истите .md фајлови директно на серверот (датум, час, а од декември
# 2026 и содржината), па разлика најчесто значи „некој тука нешто смени", не
# „серверот заостанува". Таквите само ги пријавува и ги прескокнува; со --force
# се качуваат, но тогаш серверската верзија се губи.

set -euo pipefail

SERVER="${DISPLAY_MK_SERVER:-root@159.195.5.43}"
REMOTE="/opt/display-mk"
WWW="/var/www/display.mk"
SSH_OPTS=(-o BatchMode=yes -o ConnectTimeout=15)

ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
cd "$ROOT"

DRY_RUN=0
NO_DEPLOY=0
FORCE=0

for arg in "$@"; do
  case "$arg" in
    --dry-run)   DRY_RUN=1 ;;
    --no-deploy) NO_DEPLOY=1 ;;
    --force)     FORCE=1 ;;
    *) echo "Непознат аргумент: $arg" >&2; exit 2 ;;
  esac
done

run_ssh() { ssh "${SSH_OPTS[@]}" "$SERVER" "$@"; }

echo "→ Сервер: $SERVER"
echo

# ---------------------------------------------------------------------------
# 1. Кои статии ги нема на серверот, и кои се различни таму
# ---------------------------------------------------------------------------

# Контролни суми од серверот, во еден повик за двата дела: повеќе ssh повици
# значат повеќе чекање од колку што вреди.
#
# `tr -d \r` пред сумирањето е НУЖНО, не козметика. Git на Windows ги чува
# фајловите со CRLF, серверот со LF — без нормализирање секој фајл изгледа
# изменет, па скриптата би викала „внимавај" на сè и предупредувањето би
# престанало да значи нешто. Споредуваме содржина, не завршетоци на редови.
REMOTE_SUMS="$(run_ssh "cd $REMOTE/src/content 2>/dev/null && for f in novosti/*.md edu/*.md; do
  [ -e \"\$f\" ] || continue
  printf '%s %s\n' \"\$(tr -d '\r' < \"\$f\" | md5sum | cut -d' ' -f1)\" \"\$f\"
done" || true)"

NEW_FILES=()
CHANGED_FILES=()

for section in novosti edu; do
  for path in "src/content/$section"/*.md; do
    [ -e "$path" ] || continue

    file="$(basename "$path")"
    [ "$file" = "README.md" ] && continue
    case "$file" in _*) continue ;; esac   # _слаг.md е нацрт, не се објавува

    key="$section/$file"
    local_sum="$(tr -d '\r' < "$path" | md5sum | cut -d' ' -f1)"
    remote_sum="$(printf '%s\n' "$REMOTE_SUMS" | awk -v k="$key" '$2 == k {print $1}')"

    if [ -z "$remote_sum" ]; then
      NEW_FILES+=("$key")
    elif [ "$local_sum" != "$remote_sum" ]; then
      CHANGED_FILES+=("$key")
    fi
  done
done

if [ ${#NEW_FILES[@]} -eq 0 ]; then
  echo "Нови статии: нема."
else
  echo "Нови статии (${#NEW_FILES[@]}):"
  printf '  + %s\n' "${NEW_FILES[@]}"
fi

if [ ${#CHANGED_FILES[@]} -gt 0 ]; then
  echo
  echo "Различни на серверот (${#CHANGED_FILES[@]}):"
  printf '  ! %s\n' "${CHANGED_FILES[@]}"

  if [ "$FORCE" -eq 1 ]; then
    echo
    echo "  --force: овие ќе се презапишат. Серверската верзија се губи."
  else
    echo
    echo "  Прескокнати. Најверојатно се менувани преку админ-панелот."
    echo "  Види ја разликата пред да одлучиш:"
    echo "    ssh $SERVER 'cat $REMOTE/src/content/<дел>/<фајл>' | diff src/content/<дел>/<фајл> -"
    echo "  Ако локалното е точното: пушти пак со --force."
  fi
fi

UPLOAD=("${NEW_FILES[@]}")
[ "$FORCE" -eq 1 ] && UPLOAD+=("${CHANGED_FILES[@]}")

# ---------------------------------------------------------------------------
# 2. Слики што ги нема на серверот
# ---------------------------------------------------------------------------

REMOTE_IMAGES="$(run_ssh "cd $WWW/images 2>/dev/null && ls novosti edu 2>/dev/null | sort -u" || true)"

NEW_IMAGES=()

for section in novosti edu; do
  for path in "public/images/$section"/*; do
    [ -e "$path" ] || continue
    file="$(basename "$path")"
    printf '%s\n' "$REMOTE_IMAGES" | grep -qxF "$file" || NEW_IMAGES+=("images/$section/$file")
  done
done

echo
if [ ${#NEW_IMAGES[@]} -eq 0 ]; then
  echo "Нови слики: нема."
else
  echo "Нови слики (${#NEW_IMAGES[@]}):"
  printf '  + %s\n' "${NEW_IMAGES[@]}" | head -12
  [ ${#NEW_IMAGES[@]} -gt 12 ] && echo "  ... и уште $(( ${#NEW_IMAGES[@]} - 12 ))"
fi

if [ "$DRY_RUN" -eq 1 ]; then
  echo
  echo "--dry-run: ништо не е променето."
  exit 0
fi

if [ ${#UPLOAD[@]} -eq 0 ] && [ ${#NEW_IMAGES[@]} -eq 0 ] && [ "$NO_DEPLOY" -eq 1 ]; then
  echo
  echo "Нема што да се качи."
  exit 0
fi

# ---------------------------------------------------------------------------
# 3. Качување
#
# tar со изрично наброени фајлови, никогаш rsync --delete: така на серверот се
# додава/заменува само тоа што е наведено, а сè друго останува недопрено. Тоа е
# важно за images/tvs/neptun/, кои ноќното скрапирање ги пишува ДИРЕКТНО на
# серверот и никогаш не стигнуваат во овој repo.
# ---------------------------------------------------------------------------

if [ ${#UPLOAD[@]} -gt 0 ]; then
  echo
  echo "→ Качувам ${#UPLOAD[@]} статии..."
  tar -C src/content -czf - "${UPLOAD[@]}" \
    | run_ssh "tar -xzf - -C $REMOTE/src/content/"
fi

if [ ${#NEW_IMAGES[@]} -gt 0 ]; then
  echo "→ Качувам ${#NEW_IMAGES[@]} слики..."
  tar -C public -czf - "${NEW_IMAGES[@]}" \
    | run_ssh "tar -xzf - -C $WWW/"
fi

# ---------------------------------------------------------------------------
# 4. Регенерирање на серверот, сопственост, рестарт
#
# buildNews.js се пушта ТАМУ, не се качуваат локално генерираните JSON-и: така
# излезот одговара на .md фајловите што навистина лежат на серверот, вклучително
# оние менувани преку админ-панелот.
# ---------------------------------------------------------------------------

echo
echo "→ Регенерирам и рестартирам..."
run_ssh "set -e
  cd $REMOTE
  cp src/Data/news.generated.json src/Data/news.generated.json.bak-\$(date +%Y-%m-%d) 2>/dev/null || true
  cp src/Data/edu.generated.json  src/Data/edu.generated.json.bak-\$(date +%Y-%m-%d)  2>/dev/null || true
  node scripts/buildNews.js 2>&1 | grep '^Wrote' || true
  chown -R displaymk:displaymk src/content src/Data
  systemctl restart display-mk-api"

sleep 4

if ! run_ssh "systemctl is-active --quiet display-mk-api"; then
  echo "✗ API-то не се подигна. Логот:" >&2
  run_ssh "journalctl -u display-mk-api -n 20 --no-pager" >&2
  exit 1
fi

echo "  ✓ API-то работи"

# ---------------------------------------------------------------------------
# 5. Објавување на сајтот
#
# Без ова, новата статија нема да се појави кога ќе ѝ дојде датумот: решетката
# isPublished работи во прелистувачот, врз податоците во JavaScript пакетот, а
# тој пакет се прави тука и се качува со deploy.sh.
# ---------------------------------------------------------------------------

if [ "$NO_DEPLOY" -eq 1 ]; then
  echo
  echo "--no-deploy: сајтот НЕ е објавен."
  echo "Статиите се на серверот и се гледаат во админ-панелот, но нема да"
  echo "излезат на својот датум додека не пуштиш ./scripts/deploy.sh"
  exit 0
fi

echo
echo "→ Објавувам го сајтот..."
DISPLAY_MK_SERVER="$SERVER" bash "$ROOT/scripts/deploy.sh"

# ---------------------------------------------------------------------------
# 6. Проверка
# ---------------------------------------------------------------------------

echo
echo "→ Проверувам..."

fail=0
for path in / /novosti /edu /robots.txt /sitemap.xml; do
  code="$(curl -sS -m 25 -o /dev/null -w '%{http_code}' "https://display.mk$path" || echo 000)"
  printf '  %-14s %s\n' "$path" "$code"
  [ "$code" = "200" ] || fail=1
done

scheduled="$(run_ssh "cd $REMOTE && node -e '
  const e = require(\"./src/Data/edu.generated.json\").articles;
  const n = require(\"./src/Data/news.generated.json\").articles;
  const now = Date.now();
  const when = (a) => new Date((a.publishAt || a.date).replace(\" \", \"T\")).getTime();
  console.log([...e, ...n].filter((a) => when(a) > now).length);
'" 2>/dev/null || echo "?")"

echo
echo "  Закажани статии на серверот: $scheduled"

if [ "$fail" -ne 0 ]; then
  echo
  echo "✗ Нешто не враќа 200 — провери погоре." >&2
  exit 1
fi

echo
echo "✓ Готово."
