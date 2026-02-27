import { Router, type Request, type Response } from "express";
import { query } from "../db/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { getRedFlagLibrary, getCaseRedFlags } from "../services/redFlags.js";
import { AppError } from "../middleware/errorHandler.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole(["consultant", "senior", "admin"]));

router.get("/", async (_req: Request, res: Response) => {
  const library = await getRedFlagLibrary();
  res.json({ flags: library });
});

router.get("/cases/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) {
    throw new AppError(404, "Case not found", "NOT_FOUND");
  }
  const flagIds = await getCaseRedFlags(id);
  const result = await query(
    `SELECT crf.flag_id, crf.severity_weight, crf.deduction_applied, crf.triggered_at, rfl.description
     FROM case_red_flags crf
     LEFT JOIN red_flag_library rfl ON crf.flag_id = rfl.flag_id
     WHERE crf.case_id = $1`,
    [id]
  );
  const totalDeduction = result.rows.reduce(
    (sum, r) => sum + Number((r as { deduction_applied: string }).deduction_applied),
    0
  );
  res.json({ triggered: result.rows, flagIds, totalDeduction });
});

export default router;
