import { Router, type Request, type Response } from "express";
import { requireApplicantToken } from "../middleware/applicantAuth.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { submitIntake, verifyIntakeHash } from "../services/intake.js";
import { logAccess } from "../services/accessLog.js";
import { AppError } from "../middleware/errorHandler.js";

const router = Router();

router.post("/submit", requireApplicantToken, async (req: Request, res: Response) => {
  const caseId = req.applicantCaseId!;
  const applicantToken = (req as Request & { applicantToken?: string }).applicantToken!;
  const body = req.body as Record<string, unknown>;

  if (!body || typeof body !== "object") {
    throw new AppError(400, "Intake payload required", "BAD_REQUEST");
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars -- token extracted from body, validated via applicantToken
  const { token: _token, ...payload } = body;
  const { snapshotId } = await submitIntake(caseId, payload, applicantToken);

  await logAccess({
    resource: "intake",
    action: "submit",
    ip: req.ip ?? req.socket.remoteAddress,
    userAgent: req.headers["user-agent"],
    outcome: "success",
    metadata: { caseId, snapshotId },
  });

  res.status(201).json({
    success: true,
    caseId,
    snapshotId,
    message: "Intake submitted. Token has been invalidated.",
  });
});

router.get("/:caseId/verify", requireAuth, requireRole(["consultant", "senior", "admin"]), async (req: Request, res: Response) => {
  const { caseId } = req.params;
  const result = await verifyIntakeHash(caseId);
  res.json(result);
});

export default router;
