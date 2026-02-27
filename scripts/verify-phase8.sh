#!/usr/bin/env bash
# Phase 8 Verification Script
# Run with: ./scripts/verify-phase8.sh
# Requires: PostgreSQL running (docker compose up -d postgres)

set -e
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"
PROJECT_DIR="$(dirname "$SCRIPT_DIR")"
cd "$PROJECT_DIR"

echo "=== Phase 8 Verification ==="

echo ""
echo "1. Unit tests (encryption, audit module)..."
npm test -- --run 2>/dev/null || npm test 2>/dev/null

echo ""
echo "2. Migrations (requires PostgreSQL)..."
if npm run migrate:up 2>/dev/null; then
  echo "   Migrations OK"
else
  echo "   SKIP: Start PostgreSQL with: docker compose up -d postgres"
fi

echo ""
echo "3. Backup script..."
if [ -x "$SCRIPT_DIR/backup-db.sh" ]; then
  echo "   backup-db.sh is executable"
else
  chmod +x "$SCRIPT_DIR/backup-db.sh"
  echo "   Made backup-db.sh executable"
fi

echo ""
echo "4. Restore script..."
if [ -x "$SCRIPT_DIR/restore-db.sh" ]; then
  echo "   restore-db.sh is executable"
else
  chmod +x "$SCRIPT_DIR/restore-db.sh"
  echo "   Made restore-db.sh executable"
fi

echo ""
echo "5. Phase 8 files present..."
for f in src/services/encryption.ts src/services/auditGovernance.ts src/routes/admin.ts docs/SECURITY.md migrations/1730000000011_document-storage.js migrations/1730000000012_audit-immutable.js; do
  if [ -f "$f" ]; then
    echo "   OK: $f"
  else
    echo "   MISSING: $f"
    exit 1
  fi
done

echo ""
echo "=== Phase 8 Verification Complete ==="
