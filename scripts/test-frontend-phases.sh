#!/usr/bin/env bash
# Phased Frontend → Backend Connectivity Test
# Verifies each frontend page's API endpoints are reachable and working.
# Run: ./scripts/test-frontend-phases.sh
# Prereqs: Backend running (npm run dev), DB migrated, seed data (npm run seed:case)

set -e
API_BASE="${VISAINTEL_API_URL:-http://localhost:3000}"
PASS=0
FAIL=0

red() { echo -e "\033[0;31m$*\033[0m"; }
green() { echo -e "\033[0;32m$*\033[0m"; }
yellow() { echo -e "\033[1;33m$*\033[0m"; }
bold() { echo -e "\033[1m$*\033[0m"; }

check() {
  local name="$1"
  local method="${2:-GET}"
  local url="$3"
  local data="$4"
  local auth="$5"
  local expect="${6:-200}"
  local extra_headers="$7"

  local headers="-H 'Content-Type: application/json'"
  [[ -n "$auth" ]] && headers="$headers -H 'Authorization: Bearer $auth'"
  [[ -n "$extra_headers" ]] && headers="$headers $extra_headers"

  local cmd="curl -s -o /dev/null -w '%{http_code}' -X $method $headers"
  [[ -n "$data" ]] && cmd="$cmd -d '$data'"
  cmd="$cmd '$url'"

  local code
  code=$(eval "$cmd" 2>/dev/null || echo "000")
  if [[ "$code" == "$expect" ]] || [[ "$expect" == *"$code"* ]]; then
    green "  ✓ $name ($code)"
    ((PASS++)) || true
    return 0
  else
    red "  ✗ $name (expected $expect, got $code)"
    ((FAIL++)) || true
    return 1
  fi
}

echo ""
bold "=========================================="
echo "  Visaintel Frontend Phases — API Connectivity"
echo "=========================================="
echo ""
yellow "API Base: $API_BASE"
echo ""

# --- Phase 0: Foundation ---
bold "Phase 0: Foundation (Health)"
check "GET /health" GET "$API_BASE/health" "" "" "200"
echo ""

# --- Phase 1: Auth & Public (no token) ---
bold "Phase 1: Auth & Public — login-access, access-cust, assessment-cust"
check "POST /api/auth/login (bad creds → 401)" POST "$API_BASE/api/auth/login" '{"email":"x@x.com","password":"x"}' "" "401"

# Get staff token first (single login — backend may fail on rapid repeated logins)
STAFF_TOKEN=""
resp=$(curl -s -X POST "$API_BASE/api/auth/login" \
  -H "Content-Type: application/json" \
  -d '{"email":"admin@visaintel.local","password":"admin123"}' 2>/dev/null) || resp="{}"
if command -v node >/dev/null 2>&1; then
  STAFF_TOKEN=$(printf '%s' "$resp" | node -e "try{const d=JSON.parse(require('fs').readFileSync(0,'utf8'));process.stdout.write(d.accessToken||'')}catch(e){}" 2>/dev/null)
fi
[[ -z "$STAFF_TOKEN" ]] && STAFF_TOKEN=$(printf '%s' "$resp" | grep -o '"accessToken":"[^"]*"' | cut -d'"' -f4)
if [[ -n "$STAFF_TOKEN" ]]; then
  green "  ✓ Staff token obtained (login OK)"
  ((PASS++)) || true
else
  yellow "  ⚠ Could not get staff token (run: npm run migrate:up, ensure admin user exists)"
  check "POST /api/auth/login (valid)" POST "$API_BASE/api/auth/login" '{"email":"admin@visaintel.local","password":"admin123"}' "" "200"
fi
echo ""

# access-cust / assessment-cust use applicant/access-link tokens — skip full flow without seed
bold "Phase 1b: Applicant / Access Link validation (public)"
check "POST /api/auth/applicant/validate (invalid → 401)" POST "$API_BASE/api/auth/applicant/validate" '{"token":"invalid"}' "" "401"
check "POST /api/access-links/validate (invalid → 401)" POST "$API_BASE/api/access-links/validate" '{"token":"invalid"}' "" "401"
echo ""

# --- Phase 2: Staff Dashboard & Case List ---
bold "Phase 2: dashboard-staff — Cases API"
[[ -n "$STAFF_TOKEN" ]] && check "GET /api/cases" GET "$API_BASE/api/cases?limit=5" "" "$STAFF_TOKEN" "200" || yellow "  ⚠ Skipped (no token)"
[[ -n "$STAFF_TOKEN" ]] && check "GET /api/cases?withSummary=1" GET "$API_BASE/api/cases?limit=5&withSummary=1" "" "$STAFF_TOKEN" "200" || true
echo ""

# --- Phase 3: Access Control & Submissions ---
bold "Phase 3: access-control, access-submissions"
[[ -n "$STAFF_TOKEN" ]] && check "GET /api/access-links" GET "$API_BASE/api/access-links" "" "$STAFF_TOKEN" "200" || yellow "  ⚠ Skipped (no token)"
[[ -n "$STAFF_TOKEN" ]] && check "GET /api/cases (submittedOnly)" GET "$API_BASE/api/cases?submittedOnly=1&limit=5" "" "$STAFF_TOKEN" "200" || true
echo ""

# --- Phase 4: Report Case & Risk Mitigation (need case ID) ---
bold "Phase 4: report-case, risk-mitigation"
CASE_ID=""
if [[ -n "$STAFF_TOKEN" ]]; then
  cases=$(curl -s -H "Authorization: Bearer $STAFF_TOKEN" "$API_BASE/api/cases?limit=1" 2>/dev/null || echo "[]")
  CASE_ID=$(echo "$cases" | grep -oE '"id":"[a-f0-9-]+"' | head -1 | cut -d'"' -f4)
fi
if [[ -n "$CASE_ID" && -n "$STAFF_TOKEN" ]]; then
  check "GET /api/cases/:id/full" GET "$API_BASE/api/cases/$CASE_ID/full" "" "$STAFF_TOKEN" "200"
  # Score may be 404 if case has no computed score yet
  check "GET /api/cases/:id/score" GET "$API_BASE/api/cases/$CASE_ID/score" "" "$STAFF_TOKEN" "200 404"
  check "GET /api/cases/:id/risk-mitigation-state" GET "$API_BASE/api/cases/$CASE_ID/risk-mitigation-state" "" "$STAFF_TOKEN" "200"
  # Alternatives may 400 if AI config missing
  check "GET /api/cases/:id/alternatives" GET "$API_BASE/api/cases/$CASE_ID/alternatives" "" "$STAFF_TOKEN" "200 400"
else
  yellow "  ⚠ Skipped (no case ID — run: npm run seed:case)"
fi
echo ""

# --- Phase 5: AI Training & API Config ---
bold "Phase 5: ai-training, api-config"
[[ -n "$STAFF_TOKEN" ]] && check "GET /api/model-versions" GET "$API_BASE/api/model-versions" "" "$STAFF_TOKEN" "200" || yellow "  ⚠ Skipped (no token)"
[[ -n "$STAFF_TOKEN" ]] && check "GET /api/training-ingestions" GET "$API_BASE/api/training-ingestions" "" "$STAFF_TOKEN" "200" || true
echo ""

# --- Phase 5b: API Config (admin) ---
bold "Phase 5b: api-config (admin)"
[[ -n "$STAFF_TOKEN" ]] && check "GET /api/admin/api-keys" GET "$API_BASE/api/admin/api-keys" "" "$STAFF_TOKEN" "200" || yellow "  ⚠ Skipped (no token)"
[[ -n "$STAFF_TOKEN" ]] && check "GET /api/admin/config" GET "$API_BASE/api/admin/config" "" "$STAFF_TOKEN" "200" || true
echo ""

# --- Phase 5c: Live Updates (staff ticker) ---
bold "Phase 5c: live-updates (staff ticker)"
[[ -n "$STAFF_TOKEN" ]] && check "GET /api/live-updates" GET "$API_BASE/api/live-updates" "" "$STAFF_TOKEN" "200" || yellow "  ⚠ Skipped (no token)"
echo ""

# --- Phase 6: Intelligence (no backend API) ---
bold "Phase 6: consular-intelligence, passport-intelligence"
yellow "  ℹ No backend API — these pages use external data / static content only"
echo ""

# --- Phase 6: Intake (applicant token) ---
bold "Phase 1c: assessment-cust — Intake submit"
yellow "  ℹ POST /api/intake/submit requires applicant token — test manually with access link"
echo ""

# --- Summary ---
echo ""
bold "=========================================="
echo "  Summary"
echo "=========================================="
green "Passed: $PASS"
[[ $FAIL -gt 0 ]] && red "Failed: $FAIL" || echo "Failed: $FAIL"
echo ""
if [[ $FAIL -gt 0 ]]; then
  echo "Fix failing checks before proceeding. Ensure:"
  echo "  - Backend running: npm run dev"
  echo "  - DB migrated: npm run migrate:up"
  echo "  - Seed data: npm run seed:case (admin@visaintel.local / admin123)"
  exit 1
fi
echo "All API connectivity checks passed. Proceed to manual browser testing."
echo ""
