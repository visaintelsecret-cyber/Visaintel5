#!/usr/bin/env bash
# Start PostgreSQL via Docker for local development
cd "$(dirname "$0")/.."
docker compose up -d postgres
echo "Waiting for PostgreSQL..."
sleep 3
docker compose exec postgres pg_isready -U visaintel -d visaintel
