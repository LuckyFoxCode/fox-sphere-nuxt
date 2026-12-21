#!/usr/bin/env bash
# Consistent SQLite backup via VACUUM INTO (WAL-safe while bot/web are running).
# Stores copies next to the database with the same naming pattern as Admin -> Settings -> Backups:
#   <name>.backup-<UTC timestamp>[-label].db
# Optional env vars (can also be placed in .env.production):
#   DATABASE_URL      file:./data/prod.db (default if unset)
#   BACKUP_KEEP_DAYS  delete backups older than N days (default: 14)
#   BACKUP_MIN_KEEP   never delete below N newest backups (default: 7)
#   BACKUP_REMOTE     rclone destination, e.g. r2:fox-sphere-backups (optional)
set -euo pipefail

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
APP_DIR="$(cd "$SCRIPT_DIR/.." && pwd)"
cd "$APP_DIR"

LABEL=""
DB_ARG=""

while [[ $# -gt 0 ]]; do
  case "$1" in
    --label)
      LABEL="${2:-}"
      if [[ -z "$LABEL" || ! "$LABEL" =~ ^[a-zA-Z0-9_-]+$ ]]; then
        echo "backup-db: invalid --label value (use letters, digits, '-' or '_')" >&2
        exit 1
      fi
      shift 2
      ;;
    -h|--help)
      echo "Usage: bash scripts/backup-db.sh [--label pre-deploy] [path/to/prod.db]"
      exit 0
      ;;
    *)
      if [[ -n "$DB_ARG" ]]; then
        echo "backup-db: unexpected argument: $1" >&2
        exit 1
      fi
      DB_ARG="$1"
      shift
      ;;
  esac
done

# Resolve database file path
if [[ -n "$DB_ARG" ]]; then
  DB_FILE="$DB_ARG"
elif [[ "${DATABASE_URL:-}" == file:* ]]; then
  DB_FILE="${DATABASE_URL#file:}"
else
  DB_FILE="data/prod.db"
fi

if [[ "$DB_FILE" != /* ]]; then
  DB_FILE="$APP_DIR/$DB_FILE"
fi

if [[ ! -f "$DB_FILE" ]]; then
  echo "backup-db: database file not found: $DB_FILE" >&2
  exit 1
fi

if ! command -v sqlite3 >/dev/null 2>&1; then
  echo "backup-db: sqlite3 is not installed" >&2
  exit 1
fi

KEEP_DAYS="${BACKUP_KEEP_DAYS:-14}"
MIN_KEEP="${BACKUP_MIN_KEEP:-7}"
if [[ ! "$KEEP_DAYS" =~ ^[0-9]+$ || ! "$MIN_KEEP" =~ ^[0-9]+$ ]]; then
  echo "backup-db: BACKUP_KEEP_DAYS and BACKUP_MIN_KEEP must be non-negative integers" >&2
  exit 1
fi

DB_DIR="$(dirname "$DB_FILE")"
DB_BASE="$(basename "$DB_FILE" .db)"
PREFIX="${DB_BASE}.backup-"
STAMP="$(date -u +"%Y-%m-%dT%H-%M-%SZ")"
if [[ -n "$LABEL" ]]; then
  TARGET="${DB_DIR}/${PREFIX}${STAMP}-${LABEL}.db"
else
  TARGET="${DB_DIR}/${PREFIX}${STAMP}.db"
fi

if [[ -e "$TARGET" ]]; then
  echo "backup-db: backup target already exists: $TARGET" >&2
  exit 1
fi

# Remove incomplete target if the script exits with an error
CREATED=0
cleanup() {
  if [[ "$CREATED" -eq 1 && -f "$TARGET" ]]; then
    rm -f "$TARGET"
  fi
}
trap cleanup EXIT

ESCAPED_TARGET="${TARGET//\'/\'\'}"
CREATED=1
sqlite3 "$DB_FILE" <<SQL
.timeout 5000
VACUUM INTO '${ESCAPED_TARGET}';
SQL
chmod 600 "$TARGET"

CHECK="$(sqlite3 "$TARGET" "PRAGMA integrity_check;" | head -n 1)"
if [[ "$CHECK" != "ok" ]]; then
  echo "backup-db: integrity check failed for $TARGET: $CHECK" >&2
  exit 1
fi

CREATED=0
echo "backup-db: created $TARGET"

# Rotate old backups while always keeping at least MIN_KEEP newest files
mapfile -t BACKUPS < <(
  find "$DB_DIR" -maxdepth 1 -type f -name "${PREFIX}*.db" -printf '%T@ %p\n' \
    | sort -rn \
    | cut -d' ' -f2-
)

TOTAL="${#BACKUPS[@]}"
if [[ "$TOTAL" -gt "$MIN_KEEP" && "$KEEP_DAYS" -gt 0 ]]; then
  NOW_EPOCH="$(date -u +%s)"
  CUTOFF_EPOCH="$(( NOW_EPOCH - KEEP_DAYS * 86400 ))"
  DELETED=0
  for (( i = MIN_KEEP; i < TOTAL; i++ )); do
    FILE="${BACKUPS[$i]}"
    MTIME="$(stat -c %Y "$FILE" 2>/dev/null || echo "$NOW_EPOCH")"
    if [[ "$MTIME" -lt "$CUTOFF_EPOCH" ]]; then
      rm -f "$FILE"
      DELETED=$((DELETED + 1))
    fi
  done
  if [[ "$DELETED" -gt 0 ]]; then
    echo "backup-db: rotated $DELETED old backup(s) (keep ${KEEP_DAYS}d, min ${MIN_KEEP})"
  fi
fi

# Optional off-VM copy via rclone
REMOTE="${BACKUP_REMOTE:-}"
if [[ -n "$REMOTE" ]]; then
  if command -v rclone >/dev/null 2>&1; then
    rclone copy "$TARGET" "$REMOTE"
    echo "backup-db: uploaded to $REMOTE"
  else
    echo "backup-db: BACKUP_REMOTE is set, but rclone is not installed" >&2
    exit 1
  fi
fi
