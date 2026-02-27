import { Router, type Request, type Response } from "express";
import {
  createAssessmentLink,
  listAccessLinks,
  revokeAccessLink,
  revokeAllActiveLinks,
  countActiveLinks,
  validateAccessLink,
} from "../services/accessLink.js";
import { logAccess } from "../services/accessLog.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { AppError } from "../middleware/errorHandler.js";

const router = Router();

// Public: validate access link token (no auth required)
router.post("/validate", async (req: Request, res: Response) => {
  const token =
    (req.body as { token?: string })?.token ??
    (req.query as { token?: string })?.token ??
    req.headers["x-access-token"];
  const result = await validateAccessLink(String(token ?? ""));
  if (result.valid) {
    res.json({ valid: true, linkId: result.linkId, expiresAt: result.expiresAt });
  } else {
    res.status(401).json({ valid: false, error: result.error ?? "Invalid token" });
  }
});

router.use(requireAuth);
router.use(requireRole(["consultant", "senior", "admin"]));

router.post("/generate", async (req: Request, res: Response) => {
  const { recipientName, accessLevel, permissions, expiresInHours } = req.body as {
    recipientName?: string;
    accessLevel?: string;
    permissions?: string[];
    expiresInHours?: number;
  };
  const { ip, userAgent } = {
    ip: req.ip ?? req.socket.remoteAddress,
    userAgent: req.headers["user-agent"],
  };

  if (!recipientName?.trim()) {
    throw new AppError(400, "recipientName required", "BAD_REQUEST");
  }

  const { applicantToken, applicantExpiresAt, token, id, caseId } = await createAssessmentLink({
    recipientName: recipientName.trim(),
    accessLevel: accessLevel ?? "Level 4 - Full Institutional",
    permissions: Array.isArray(permissions) ? permissions : [],
    expiresInHours: expiresInHours ?? 24,
    createdBy: req.user?.sub,
  });

  await logAccess({
    actorId: req.user!.sub,
    role: req.user!.role,
    resource: "access_link",
    action: "generate",
    ip,
    userAgent,
    outcome: "success",
    metadata: { linkId: id, caseId, recipientName: recipientName.trim() },
  });

  res.status(201).json({
    token: applicantToken,
    displayToken: token,
    id,
    caseId,
    expiresAt: applicantExpiresAt,
    expiresIn: expiresInHours ?? 24,
    expiresInUnit: "hours",
  });
});

router.get("/", async (req: Request, res: Response) => {
  const limit = Math.min(parseInt(String(req.query.limit ?? 50), 10) || 50, 100);
  const offset = parseInt(String(req.query.offset ?? 0), 10) || 0;

  const [links, activeCount] = await Promise.all([
    listAccessLinks(limit, offset),
    countActiveLinks(),
  ]);

  const rows = links.map((row) => {
    const hash = row.token_hash as string;
    const tokenPreview = `auth_lnk_${hash.slice(0, 4)}...${hash.slice(-4)}`;
    const token = (row as { token_plain?: string }).token_plain ?? null;
    return {
      id: row.id,
      recipientName: row.recipient_name,
      accessLevel: row.access_level,
      tokenPreview,
      token: token,
      expiresAt: row.expires_at.toISOString(),
      revokedAt: row.revoked_at?.toISOString() ?? null,
      createdAt: row.created_at.toISOString(),
      status: row.revoked_at ? "revoked" : new Date(row.expires_at) < new Date() ? "expired" : "active",
    };
  });

  res.json({
    links: rows,
    activeCount,
    total: rows.length,
  });
});

router.post("/:id/revoke", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { ip, userAgent } = {
    ip: req.ip ?? req.socket.remoteAddress,
    userAgent: req.headers["user-agent"],
  };

  const revoked = await revokeAccessLink(id);

  if (!revoked) {
    throw new AppError(404, "Link not found or already revoked", "NOT_FOUND");
  }

  await logAccess({
    actorId: req.user!.sub,
    role: req.user!.role,
    resource: "access_link",
    action: "revoke",
    ip,
    userAgent,
    outcome: "success",
    metadata: { linkId: id },
  });

  res.json({ success: true });
});

router.post("/revoke-all", async (req: Request, res: Response) => {
  const { ip, userAgent } = {
    ip: req.ip ?? req.socket.remoteAddress,
    userAgent: req.headers["user-agent"],
  };

  const revoked = await revokeAllActiveLinks();

  await logAccess({
    actorId: req.user!.sub,
    role: req.user!.role,
    resource: "access_link",
    action: "revoke_all",
    ip,
    userAgent,
    outcome: "success",
    metadata: { count: revoked },
  });

  res.json({ success: true, revoked });
});

export default router;
