import { Router, type Request, type Response } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { updateClusters } from "../services/similarity.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole(["admin"])); // Admin only: cluster update is part of AI training

router.post("/update-clusters", async (_req: Request, res: Response) => {
  await updateClusters();
  res.json({ success: true, message: "Cluster centroids updated from outcome-logged cases" });
});

export default router;
