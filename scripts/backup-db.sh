#!/usr/bin/env bash
# Daily backup script for Visaintel PostgreSQL
# Run via cron: 0 2 * * * /path/to/visaintel/scripts/backup-db.sh

set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
BACKUP_DIR="${BACKUP_DIR:-$PROJECT_DIR/backups}"
TIMESTAMP=$(date +%Y%m%d_%H%M%S)
BACKUP_FILE="$BACKUP_DIR/visaintel_$TIMESTAMP.sql.gz"

mkdir -p "$BACKUP_DIR"

source "$PROJECT_DIR/.env" 2>/dev/null || true
DB_URL="${DATABASE_URL:-postgres://visaintel:visaintel@localhost:5432/visaintel}"

# Extract connection params for pg_dump
DB_NAME=$(echo "$DB_URL" | sed -n 's/.*\/\([^?]*\).*/\1/p' | sed 's/.*\///')
DB_HOST=$(echo "$DB_URL" | sed -n 's/.*@\([^:\/]*\).*/\1/p')
DB_PORT=$(echo "$DB_URL" | sed -n 's/.*:\([0-9]*\)\/.*/\1/p')
DB_USER=$(echo "$DB_URL" | sed -n 's/.*\/\/\([^:]*\):.*/\1/p')
DB_PASS=$(echo "$DB_URL" | sed -n 's/.*\/\/[^:]*:\([^@]*\)@.*/\1/p')

export PGPASSWORD="$DB_PASS"
pg_dump -h "${DB_HOST:-localhost}" -p "${DB_PORT:-5432}" -U "${DB_USER:-visaintel}" -d "${DB_NAME:-visaintel}" \
  --no-owner --no-acl --clean --if-exists \
  | gzip > "$BACKUP_FILE"

unset PGPASSWORD

echo "Backup created: $BACKUP_FILE"
ls -la "$BACKUP_FILE"
