import { Router, type Request, type Response } from "express";
import { query } from "../db/index.js";
import { createApplicantToken } from "../services/applicantToken.js";
import { logAccess } from "../services/accessLog.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole(["consultant", "senior", "admin"]));

router.post("/generate", async (req: Request, res: Response) => {
  const { caseId } = req.body as { caseId?: string };
  const { ip, userAgent } = {
    ip: req.ip ?? req.socket.remoteAddress,
    userAgent: req.headers["user-agent"],
  };

  if (!caseId) {
    throw new AppError(400, "caseId required", "BAD_REQUEST");
  }

  const caseResult = await query(
    `SELECT id FROM cases WHERE id = $1 AND status = 'intake_pending'`,
    [caseId]
  );

  if (caseResult.rows.length === 0) {
    throw new AppError(404, "Case not found or not in intake_pending", "NOT_FOUND");
  }

  const { token } = await createApplicantToken(caseId);

  await logAccess({
    actorId: req.user!.sub,
    role: req.user!.role,
    resource: "applicant_token",
    action: "generate",
    ip,
    userAgent,
    outcome: "success",
    metadata: { caseId },
  });

  res.status(201).json({
    token,
    caseId,
    expiresIn: 24,
    expiresInUnit: "hours",
  });
});

export default router;
