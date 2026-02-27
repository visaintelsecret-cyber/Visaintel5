#!/bin/bash
# Create visaintel database and user if they don't exist
# Requires: PostgreSQL running, postgres superuser access

set -e
cd "$(dirname "$0")/.."

echo "=== Database Setup ==="

# Try to create user (ignore if exists)
psql postgres -tAc "SELECT 1 FROM pg_roles WHERE rolname='visaintel'" | grep -q 1 || \
  psql postgres -c "CREATE USER visaintel WITH PASSWORD 'visaintel';" 2>/dev/null || true

# Create database (ignore if exists)
psql postgres -tAc "SELECT 1 FROM pg_database WHERE datname='visaintel'" | grep -q 1 || \
  psql postgres -c "CREATE DATABASE visaintel OWNER visaintel;"

echo "✓ Database ready. Run: npm run migrate:up"
