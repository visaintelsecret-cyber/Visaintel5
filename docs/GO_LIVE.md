# Visaintel Go-Live Guide

**Admin-only setup → Live usage and analytics**

---

## 1. First-Time Setup (Admin Only)

Only users with the **admin** role can add API keys and train the AI. Consultants and seniors use the platform for live analytics once setup is complete.

### Step 1: Add OpenAI API Key

1. Log in as **admin**
2. Go to **API & Keys** (sidebar → API & Keys)
3. Click **+ Create New Key**
4. Enter your [OpenAI API key](https://platform.openai.com/api-keys)
5. Click **Add Key**

The key is encrypted and stored. It powers:
- AI visa alternatives (access-submissions, report-case)
- AI advisory text generation
- Future document vectorization (when training runs)

### Step 2: Train AI (Optional but Recommended)

1. Go to **AI Training** (sidebar → AI Training)
2. Queue ingestions:
   - **URL**: Embassy policy pages, visa guidance
   - **PDF/DOCX**: Upload documents
   - **Text**: Paste policy excerpts
3. Tag with Country and Visa Type for better relevance
4. Click **Queue Ingestion**
5. Run **Bulk Training** to update similarity clusters from outcome-logged cases

### Step 3: Live Usage Starts

Once the OpenAI key is added:
- **Analytics** (dashboard KPIs, refusal trends, consular map) use live data
- **AI alternatives** and advisory text use OpenAI when available
- **Live Updates** ticker shows drift alerts, case activity, refusal metrics

---

## 2. Role Summary

| Role      | API Keys | AI Training | Analytics | Cases & Submissions |
|-----------|----------|-------------|-----------|---------------------|
| **Admin** | ✅ Add, revoke | ✅ Queue, train | ✅ Full | ✅ Full |
| **Senior** | ❌ | ❌ | ✅ Full | ✅ Full |
| **Consultant** | ❌ | ❌ | ✅ Full | ✅ Full |

- **API Config** and **AI Training** are hidden from non-admin sidebar
- Direct URL access redirects non-admin to dashboard

---

## 3. Production Checklist

Before going live:

- [ ] `NODE_ENV=production`
- [ ] `DATABASE_URL` (PostgreSQL)
- [ ] `JWT_SECRET` (min 16 chars)
- [ ] `ENCRYPTION_KEY` (optional, 32+ chars for key encryption)
- [ ] Run migrations: `npm run migrate:up`
- [ ] Seed admin user: `npm run seed:case` or `npm run seed:sample`
- [ ] Admin adds OpenAI key in API Config
- [ ] (Optional) Admin trains AI with policy documents

---

## 4. After Go-Live

- **Customers**: Use access links → assessment form → submit
- **Staff**: Dashboard, refusal trends, consular intel, submissions, report-case
- **Admin**: Add keys, train AI, audit logs, config

See [PRODUCTION_READINESS_REPORT.md](./PRODUCTION_READINESS_REPORT.md) for full deployment options.
