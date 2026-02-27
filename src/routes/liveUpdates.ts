import { Router, type Request, type Response } from "express";
import { getLiveUpdates } from "../services/liveUpdates.js";
import { requireAuth, requireRole } from "../middleware/auth.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole(["consultant", "senior", "admin"]));

router.get("/", async (req: Request, res: Response) => {
  const limit = Math.min(20, Math.max(5, parseInt(String(req.query.limit ?? 12), 10) || 12));
  const items = await getLiveUpdates(limit);
  res.json({ items });
});

export default router;
