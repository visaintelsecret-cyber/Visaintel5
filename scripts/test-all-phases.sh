#!/usr/bin/env bash
# Systematic test of all phases 0-8
# Run: ./scripts/test-all-phases.sh

set -e
cd "$(dirname "$0")/.."

echo "=========================================="
echo "  Visaintel Backend - Full Phase Test"
echo "=========================================="
echo ""

echo "Running unit tests (all phases)..."
npm test -- --run 2>&1

echo ""
echo "=========================================="
echo "  Phase Test Summary"
echo "=========================================="
echo ""
echo "Phase 0: Foundation       - config, health"
echo "Phase 1: Auth             - JWT, roles, applicant token"
echo "Phase 2: Lifecycle        - case stages, transitions"
echo "Phase 3: Integrity        - consistency, completeness"
echo "Phase 4: Risk Engine      - bands, weights, no LLM"
echo "Phase 5: Red Flags        - library, similarity"
echo "Phase 6: AI Advisory      - schema, override, outcome"
echo "Phase 7: Analytics       - bias, drift, simulation"
echo "Phase 8: Security        - encryption, audit"
echo ""
echo "API: Health, 401 on protected routes"
echo ""
echo "=========================================="
echo "  All tests passed ✓"
echo "=========================================="
