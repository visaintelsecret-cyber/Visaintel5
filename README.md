# AI™ Immigration Risk Intelligence Platform — Backend

Closed-loop, embassy-graded, AI-assisted immigration risk intelligence infrastructure.

## Quick Start

### Option A: Docker (local)

```bash
# 1. Copy environment
cp .env.example .env

# 2. Start PostgreSQL
docker compose up -d postgres

# 3. Run migrations
npm run migrate:up

# 4. Start dev server
npm run dev
```

### Option B: cPanel

1. Create PostgreSQL database + user in cPanel (see [docs/CPANEL_DATABASE_SETUP.md](docs/CPANEL_DATABASE_SETUP.md))
2. Set `DATABASE_URL` in `.env` with your connection string
3. Run `npm run migrate:up`
4. Run `npm run dev`

**Seed data (dev):** After migrations, login with `admin@visaintel.local` / `admin123`.  
Create a test case: `npm run seed:case`

API: `http://localhost:3000`  
Health: `GET /health`  
Metrics: `GET /metrics` (Prometheus format)  
API docs: `GET /api-docs`

## Project Structure

```
src/
├── config.ts          # Environment config
├── index.ts           # Express app entry
├── db/                # Database client
├── middleware/        # Request logging, error handling
├── routes/            # API routes
└── tests/             # Vitest tests
migrations/            # node-pg-migrate
docs/                  # Architecture & implementation plan
```

## Security & Deployment

- **Helmet** — Security headers (CSP in production)
- **express-validator** — Request validation on auth routes
- **Zod** — Environment variable validation at startup (fails fast in production if secrets are missing)
- **Docker** — `Dockerfile` and `docker-compose.yml` (app + postgres)
- **CI/CD** — `.github/workflows/ci.yml` (lint, test, E2E, build)
- **Monitoring** — Winston structured logging, `/metrics` endpoint, [docs/ALERTING.md](docs/ALERTING.md)
- **Runbooks** — [docs/runbooks/](docs/runbooks/) (incident response, deployment)

## Backups

```bash
./scripts/backup-db.sh    # Create backup
./scripts/restore-db.sh backups/visaintel_*.sql.gz  # Restore
```

## Scripts

| Script | Description |
|--------|-------------|
| `npm run dev` | Start with hot reload |
| `npm run build` | Compile TypeScript |
| `npm start` | Run compiled app |
| `npm run migrate:up` | Run migrations |
| `npm run migrate:down` | Rollback last migration |
| `npm test` | Run tests |
| `npm run lint` | ESLint |
| `npm run verify:phase8` | Phase 8 verification |
| `npm run test:all` | Full phase test suite |
| `npm run test:e2e` | Playwright E2E tests |

## API (Phase 1)

| Method | Endpoint | Auth | Description |
|--------|----------|------|-------------|
| POST | `/api/auth/login` | — | Staff login (email, password) |
| POST | `/api/auth/refresh` | — | Refresh access token |
| POST | `/api/auth/applicant/validate` | — | Validate applicant token |
| POST | `/api/auth/applicant/invalidate` | — | Invalidate applicant token |
| POST | `/api/applicant-tokens/generate` | JWT (staff) | Generate 24h applicant token |
| GET | `/api/cases` | JWT (staff) | List cases |
| GET | `/api/cases/:id` | JWT (staff) | Get case |
| POST | `/api/cases` | JWT (staff) | Create case |
| PATCH | `/api/cases/:id/transition` | JWT (staff) | Transition case status |
| POST | `/api/intake/submit` | Applicant token | Submit intake (invalidates token) |
| GET | `/api/intake/:caseId/verify` | JWT (staff) | Verify intake hash |
| GET | `/api/cases/:id/integrity` | JWT (staff) | Get integrity score |
| POST | `/api/cases/:id/consistency-check` | JWT (staff) | Run consistency checks |
| GET | `/api/cases/:id/consistency` | JWT (staff) | Get consistency findings |
| GET | `/api/cases/:id/score` | JWT (staff) | Get risk score |
| POST | `/api/cases/:id/score` | JWT (staff) | Compute risk score (≥95% completeness) |
| GET | `/api/model-versions` | JWT (staff) | List model versions |
| GET | `/api/model-versions/:id` | JWT (staff) | Get model version |
| GET | `/api/red-flags` | JWT (staff) | List red flag library |
| GET | `/api/red-flags/cases/:id` | JWT (staff) | Get triggered flags for case |
| GET | `/api/cases/:id/similarity` | JWT (staff) | Get similarity (advisory only) |
| POST | `/api/similarity/update-clusters` | JWT (Senior+) | Update cluster centroids |
| POST | `/api/cases/:id/generate-advisory` | JWT (staff) | Generate AI advisory |
| GET | `/api/cases/:id/advisory` | JWT (staff) | Get AI advisory |
| POST | `/api/cases/:id/override-score` | JWT (staff) | Override score (justification required) |
| POST | `/api/cases/:id/outcome` | JWT (staff) | Log outcome (locks case) |
| GET | `/api/analytics/consultant-bias` | JWT (Senior+) | Consultant bias metrics |
| GET | `/api/analytics/drift-alerts` | JWT (Senior+) | Drift alerts |
| POST | `/api/analytics/drift-analysis` | JWT (Senior+) | Run drift analysis |
| POST | `/api/analytics/cases/:id/simulate` | JWT (Senior+) | Scenario simulation |
| GET | `/api/admin/audit-logs` | JWT (Admin) | Query audit logs |
| GET | `/api/admin/access-logs` | JWT (Admin) | Query access logs |
| GET | `/api/admin/integrity/:caseId` | JWT (Admin) | Intake hash verification |

## Phases

Implementation follows `docs/BACKEND_IMPLEMENTATION_PLAN.md`:

- **Phase 0** ✓ Foundation
- **Phase 1** ✓ Auth & Access Control
- **Phase 2** ✓ Case Lifecycle & Intake
- **Phase 3** ✓ Data Integrity & Consistency
- **Phase 4** ✓ Deterministic Risk Engine
- **Phase 5** ✓ Red Flag & Similarity
- **Phase 6** ✓ AI Advisory & Outcome Logging
- **Phase 7** ✓ Consultant Bias & Drift
- **Phase 8** ✓ Security Hardening & Governance
- Phase 5: Red Flag & Similarity
- Phase 6: AI Advisory & Outcome Logging
- Phase 7: Consultant Bias & Drift
- Phase 8: Security Hardening
