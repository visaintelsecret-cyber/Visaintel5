import { Router, type Request, type Response } from "express";
import { query } from "../db/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole(["consultant", "senior", "admin"]));

router.get("/", async (_req: Request, res: Response) => {
  const result = await query(
    `SELECT id, version_id, weight_structure, multiplier_set, release_date, accuracy_snapshot
     FROM model_versions ORDER BY release_date DESC`
  );
  res.json({ versions: result.rows });
});

router.get("/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await query(
    `SELECT id, version_id, weight_structure, multiplier_set, release_date, accuracy_snapshot
     FROM model_versions WHERE id = $1 OR version_id = $1`,
    [id]
  );
  if (result.rows.length === 0) {
    throw new AppError(404, "Model version not found", "NOT_FOUND");
  }
  res.json(result.rows[0]);
});

export default router;
