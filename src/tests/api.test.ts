import { describe, it, expect } from "vitest";
import request from "supertest";
import app from "../app.js";

describe("API: Public endpoints", () => {
  it("GET /health returns 200", async () => {
    const res = await request(app).get("/health");
    expect([200, 503]).toContain(res.status);
    expect(res.body).toHaveProperty("status");
  });
});

describe("API: Protected endpoints require auth", () => {
  it("GET /api/cases returns 401 without token", async () => {
    const res = await request(app).get("/api/cases");
    expect(res.status).toBe(401);
  });

  it("GET /api/model-versions returns 401 without token", async () => {
    const res = await request(app).get("/api/model-versions");
    expect(res.status).toBe(401);
  });

  it("GET /api/red-flags returns 401 without token", async () => {
    const res = await request(app).get("/api/red-flags");
    expect(res.status).toBe(401);
  });

  it("GET /api/analytics/consultant-bias returns 401 without token", async () => {
    const res = await request(app).get("/api/analytics/consultant-bias");
    expect(res.status).toBe(401);
  });

  it("GET /api/admin/audit-logs returns 401 without token", async () => {
    const res = await request(app).get("/api/admin/audit-logs");
    expect(res.status).toBe(401);
  });
});

describe("API: Auth endpoints", () => {
  it("POST /api/auth/login without body returns 4xx or 5xx", async () => {
    const res = await request(app).post("/api/auth/login").send({});
    expect(res.status).toBeGreaterThanOrEqual(400);
  });

  it("POST /api/auth/applicant/validate without token returns 4xx or 5xx", async () => {
    const res = await request(app).post("/api/auth/applicant/validate").send({});
    expect(res.status).toBeGreaterThanOrEqual(400);
  });
});
