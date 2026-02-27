import { Router, type Request, type Response } from "express";
import { query } from "../db/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole(["admin"])); // Admin only: add keys in API Config, then train AI here

router.post("/", async (req: Request, res: Response) => {
  const body = req.body as {
    source_type?: string;
    source_url?: string;
    internal_label?: string;
    country?: string;
    visa_type?: string;
    effective_date?: string;
    source_reliability?: string;
  };
  const sourceType = (body.source_type ?? "url").toLowerCase();
  if (!["url", "pdf", "doc", "api", "text"].includes(sourceType)) {
    throw new AppError(400, "source_type must be url, pdf, doc, api, or text", "BAD_REQUEST");
  }

  const result = await query<{ id: string }>(
    `INSERT INTO training_ingestions (source_type, source_url, internal_label, country, visa_type, effective_date, source_reliability, status)
     VALUES ($1, $2, $3, $4, $5, $6, $7, 'pending')
     RETURNING id`,
    [
      sourceType,
      body.source_url?.trim() || null,
      body.internal_label?.trim() || null,
      body.country?.trim() || null,
      body.visa_type?.trim() || null,
      body.effective_date || null,
      body.source_reliability?.toLowerCase() === "high" ? "high" : body.source_reliability?.toLowerCase() === "low" ? "low" : "medium",
    ]
  );

  res.status(201).json({ id: result.rows[0].id, status: "pending" });
});

router.get("/", async (req: Request, res: Response) => {
  const limit = Math.min(100, parseInt(String(req.query.limit ?? 50), 10) || 50);
  const offset = parseInt(String(req.query.offset ?? 0), 10) || 0;
  const result = await query(
    `SELECT id, source_type, source_url, internal_label, country, visa_type, effective_date, source_reliability, status, created_at
     FROM training_ingestions ORDER BY created_at DESC LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  res.json({ ingestions: result.rows });
});

router.post("/flush-pending", async (req: Request, res: Response) => {
  const result = await query(
    `DELETE FROM training_ingestions WHERE status = 'pending' RETURNING id`
  );
  res.json({ ok: true, deleted: result.rowCount ?? 0 });
});

router.get("/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await query(
    `SELECT id, source_type, source_url, internal_label, country, visa_type, effective_date, source_reliability, status, created_at, completed_at
     FROM training_ingestions WHERE id = $1`,
    [id]
  );
  if (result.rows.length === 0) {
    throw new AppError(404, "Ingestion not found", "NOT_FOUND");
  }
  res.json(result.rows[0]);
});

router.delete("/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await query(
    `DELETE FROM training_ingestions WHERE id = $1 RETURNING id`,
    [id]
  );
  if (result.rows.length === 0) {
    throw new AppError(404, "Ingestion not found", "NOT_FOUND");
  }
  res.json({ ok: true });
});

export default router;
