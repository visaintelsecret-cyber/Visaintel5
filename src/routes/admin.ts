import { Router, type Request, type Response } from "express";
import { query } from "../db/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { verifyIntakeHash } from "../services/intake.js";
import { createApiKey, listApiKeys, revokeApiKey } from "../services/apiKey.js";
import { AppError } from "../middleware/errorHandler.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole(["admin"]));

router.get("/audit-logs", async (req: Request, res: Response) => {
  const limit = Math.min(500, parseInt(String(req.query.limit ?? 100), 10) || 100);
  const offset = parseInt(String(req.query.offset ?? 0), 10) || 0;
  const resource = req.query.resource as string | undefined;
  const action = req.query.action as string | undefined;

  let sql = `SELECT id, timestamp, actor_id, role, resource, action, outcome, metadata FROM audit_logs WHERE 1=1`;
  const params: unknown[] = [];
  let paramIndex = 1;

  if (resource) {
    sql += ` AND resource = $${paramIndex++}`;
    params.push(resource);
  }
  if (action) {
    sql += ` AND action = $${paramIndex++}`;
    params.push(action);
  }

  sql += ` ORDER BY timestamp DESC LIMIT $${paramIndex++} OFFSET $${paramIndex++}`;
  params.push(limit, offset);

  const result = await query(sql, params);
  res.json({ logs: result.rows, limit, offset });
});

router.get("/access-logs", async (req: Request, res: Response) => {
  const limit = Math.min(500, parseInt(String(req.query.limit ?? 100), 10) || 100);
  const offset = parseInt(String(req.query.offset ?? 0), 10) || 0;

  const result = await query(
    `SELECT id, timestamp, actor_id, role, resource, action, outcome, metadata FROM access_logs ORDER BY timestamp DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  res.json({ logs: result.rows, limit, offset });
});

router.get("/integrity/:caseId", async (req: Request, res: Response) => {
  const { caseId } = req.params;
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [caseId]);
  if (caseResult.rows.length === 0) {
    throw new AppError(404, "Case not found", "NOT_FOUND");
  }
  const result = await verifyIntakeHash(caseId);
  res.json(result);
});

// API Keys (OpenAI etc.) — admin only
router.get("/api-keys", async (req: Request, res: Response) => {
  const limit = Math.min(100, parseInt(String(req.query.limit ?? 50), 10) || 50);
  const offset = parseInt(String(req.query.offset ?? 0), 10) || 0;
  const keys = await listApiKeys(limit, offset);
  res.json({ keys });
});

router.post("/api-keys", async (req: Request, res: Response) => {
  const { name, provider, key } = req.body as { name?: string; provider?: string; key?: string };
  if (!key?.trim()) {
    throw new AppError(400, "key is required", "BAD_REQUEST");
  }
  const { id, keyPreview } = await createApiKey({
    provider: (provider === "openai" ? "openai" : "openai") as "openai",
    name: (name ?? "OpenAI API Key").trim(),
    key: key.trim(),
    createdBy: req.user?.sub,
  });
  res.status(201).json({ id, keyPreview, message: "API key added. Store it securely; it will not be shown again." });
});

router.delete("/api-keys/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const ok = await revokeApiKey(id);
  if (!ok) {
    throw new AppError(404, "API key not found", "NOT_FOUND");
  }
  res.json({ ok: true });
});

// Config export (keys list + metadata, no secrets)
router.get("/config/export", async (req: Request, res: Response) => {
  const keys = await listApiKeys(100, 0);
  const exportData = {
    exportedAt: new Date().toISOString(),
    apiKeys: (keys || []).map((k) => ({
      id: k.id,
      name: k.name,
      provider: k.provider,
      keyPreview: k.keyPreview,
      createdAt: k.createdAt,
      lastUsedAt: k.lastUsedAt,
    })),
  };
  res.json(exportData);
});

// Config get/save (app_config key-value store)
router.get("/config", async (req: Request, res: Response) => {
  const result = await query(`SELECT key, value FROM app_config`);
  const config: Record<string, unknown> = {};
  result.rows.forEach((r) => {
    const row = r as { key: string; value: unknown };
    config[row.key] = row.value;
  });
  res.json(config);
});

router.post("/config", async (req: Request, res: Response) => {
  const body = req.body as Record<string, unknown>;
  if (!body || typeof body !== "object") {
    throw new AppError(400, "Config object required", "BAD_REQUEST");
  }
  for (const [key, value] of Object.entries(body)) {
    if (key.length > 128) continue;
    await query(
      `INSERT INTO app_config (key, value, updated_at) VALUES ($1, $2, now())
       ON CONFLICT (key) DO UPDATE SET value = $2, updated_at = now()`,
      [key, JSON.stringify(value)]
    );
  }
  res.json({ success: true, message: "Config saved." });
});

// Webhook test — POST test payload to URL
router.post("/webhook/test", async (req: Request, res: Response) => {
  const { url } = req.body as { url?: string };
  const targetUrl = url?.trim();
  if (!targetUrl || !targetUrl.startsWith("http")) {
    throw new AppError(400, "Valid webhook URL required", "BAD_REQUEST");
  }
  const payload = {
    event: "risk.calculated",
    timestamp: new Date().toISOString(),
    test: true,
    data: { caseId: "test", riskScore: 18 },
  };
  try {
    const r = await fetch(targetUrl, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    res.json({ success: true, status: r.status, message: `Test event sent. Response: ${r.status}` });
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Request failed";
    throw new AppError(400, `Webhook test failed: ${msg}`, "WEBHOOK_FAILED");
  }
});

// Webhook rotate secret — generate and store new secret
router.post("/webhook/rotate-secret", async (req: Request, res: Response) => {
  const crypto = await import("node:crypto");
  const secret = crypto.randomBytes(32).toString("hex");
  await query(
    `INSERT INTO app_config (key, value, updated_at) VALUES ('webhook_secret', $1, now())
     ON CONFLICT (key) DO UPDATE SET value = $1, updated_at = now()`,
    [JSON.stringify(secret)]
  );
  res.json({ success: true, secret, message: "Secret rotated. Store it securely; it will not be shown again." });
});

export default router;
