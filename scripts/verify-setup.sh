#!/bin/bash
# Verify Visaintel setup: .env, PostgreSQL, migrations, server

set -e
cd "$(dirname "$0")/.."

echo "=== Visaintel Setup Verification ==="
echo ""

# 1. Check .env
echo "1. Checking .env..."
if [ ! -f .env ]; then
  echo "   ❌ .env not found. Copy from .env.example: cp .env.example .env"
  exit 1
fi
if grep -q "DATABASE_URL=postgres://" .env; then
  echo "   ✓ .env exists with DATABASE_URL"
else
  echo "   ❌ DATABASE_URL not configured in .env"
  exit 1
fi
echo ""

# 2. Check PostgreSQL
echo "2. Checking PostgreSQL..."
if command -v pg_isready &>/dev/null; then
  if pg_isready -h localhost -p 5432 -q 2>/dev/null; then
    echo "   ✓ PostgreSQL is running on port 5432"
  else
    echo "   ❌ PostgreSQL is not running."
    echo "      Start it with: brew services start postgresql@14"
    echo "      Or: pg_ctl -D /usr/local/var/postgresql@14 start"
    exit 1
  fi
else
  echo "   ⚠ pg_isready not found. Ensure PostgreSQL is running."
fi
echo ""

# 3. Run migrations
echo "3. Running migrations..."
if npm run migrate:up 2>/dev/null; then
  echo "   ✓ Migrations complete"
else
  echo "   ❌ Migrations failed. Ensure PostgreSQL is running and DATABASE_URL is correct."
  exit 1
fi
echo ""

# 4. Create database/user if needed (optional)
echo "4. Database check..."
source .env 2>/dev/null || true
if [ -n "$DATABASE_URL" ]; then
  if node -e "
    const { Pool } = require('pg');
    const p = new Pool({ connectionString: process.env.DATABASE_URL });
    p.query('SELECT 1').then(() => { console.log('   ✓ Database connection OK'); process.exit(0); })
      .catch(e => { console.error('   ❌', e.message); process.exit(1); });
  " 2>/dev/null; then
    :
  else
    echo "   ⚠ Could not verify DB. You may need to create the database:"
    echo "      createdb visaintel"
    echo "      createuser -s visaintel  # or: psql -c \"CREATE USER visaintel WITH PASSWORD 'visaintel';\""
  fi
fi
echo ""

echo "=== Setup complete. Start the server with: npm run dev ==="
