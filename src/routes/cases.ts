import { Router, type Request, type Response } from "express";
import { query } from "../db/index.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { transitionCase, canTransition } from "../services/caseLifecycle.js";
import { computeIntegrity } from "../services/integrity.js";
import { runConsistencyChecks, getConsistencyFindings } from "../services/consistency.js";
import { computeRiskScore } from "../services/riskEngine.js";
import { getSimilarity } from "../services/similarity.js";
import { generateAdvisory, getAdvisory } from "../services/aiAdvisory.js";
import { getAIAlternatives } from "../services/aiAlternatives.js";
import { logOutcome } from "../services/outcomeLogging.js";
import { getOutcomeEmailData, getDemoEmailData, buildEmailHtml } from "../services/email.js";
import { overrideScore } from "../services/scoreOverride.js";
import { logAccess } from "../services/accessLog.js";
import { logAudit } from "../services/auditGovernance.js";
import { AppError } from "../middleware/errorHandler.js";
import type { CaseStatus } from "../types/case.js";

const router = Router();

router.use(requireAuth);
router.use(requireRole(["consultant", "senior", "admin"]));

function getClientInfo(req: Request) {
  return {
    ip: req.ip ?? req.socket.remoteAddress,
    userAgent: req.headers["user-agent"],
  };
}

router.get("/", async (req: Request, res: Response) => {
  const { status, withSummary } = req.query;
  let sql: string;
  const params: unknown[] = [];
  let paramIndex = 1;

  const withSummaryFlag = withSummary === "true" || withSummary === "1";
  if (withSummaryFlag) {
    sql = `SELECT c.id, c.status, c.created_at, c.updated_at, irs.raw_json
           FROM cases c
           LEFT JOIN LATERAL (
             SELECT raw_json FROM intake_raw_snapshots
             WHERE case_id = c.id ORDER BY created_at DESC LIMIT 1
           ) irs ON true
           WHERE 1=1`;
  } else {
    sql = `SELECT id, status, created_at, updated_at FROM cases WHERE 1=1`;
  }

  if (status && typeof status === "string") {
    sql += withSummaryFlag ? ` AND c.status = $${paramIndex++}` : ` AND status = $${paramIndex++}`;
    params.push(status);
  }

  const search = typeof req.query.search === "string" ? req.query.search.trim() : "";
  const visaType = typeof req.query.visaType === "string" ? req.query.visaType.trim() : "";
  const country = typeof req.query.country === "string" ? req.query.country.trim() : "";
  const submittedOnly = req.query.submittedOnly === "true" || req.query.submittedOnly === "1";

  if (withSummaryFlag && (submittedOnly || search || visaType || country)) {
    sql += ` AND irs.raw_json IS NOT NULL`;
  }
  if (search && withSummaryFlag) {
    sql += ` AND irs.raw_json::text ILIKE $${paramIndex++}`;
    params.push(`%${search}%`);
  }
  if (visaType && withSummaryFlag) {
    sql += ` AND irs.raw_json::text ILIKE $${paramIndex++}`;
    params.push(`%${visaType}%`);
  }
  if (country && withSummaryFlag) {
    sql += ` AND irs.raw_json::text ILIKE $${paramIndex++}`;
    params.push(`%${country}%`);
  }

  if (withSummaryFlag) {
    sql += ` ORDER BY c.created_at DESC LIMIT 100`;
  } else {
    sql += ` ORDER BY created_at DESC`;
  }

  const result = await query(sql, params);

  const cases = result.rows.map((row: Record<string, unknown>) => {
    const out: Record<string, unknown> = {
      id: row.id,
      status: row.status,
      created_at: row.created_at,
      updated_at: row.updated_at,
    };
    if (withSummaryFlag && row.raw_json) {
      try {
        const raw = typeof row.raw_json === "string" ? JSON.parse(row.raw_json) : row.raw_json;
        const identity = (raw.identity as Record<string, unknown>) ?? raw;
        const travel = (raw.travel as Record<string, unknown>) ?? raw;
        const surnames = (identity.surnames as string) ?? (raw.surnames as string) ?? "";
        const givenNames = (identity.givenNames as string) ?? (raw.givenNames as string) ?? "";
        const fullName = (identity.full_name as string) ?? ([surnames, givenNames].filter(Boolean).join(" ") || "—");
        out.applicantName = fullName || "—";
        out.destinationCountry = (travel.destinationCountry as string) ?? (raw.destinationCountry as string) ?? "—";
        out.visaType = (travel.visaType as string) ?? (raw.visaType as string) ?? "—";
        out.embassyLocation = (travel.embassyLocation as string) ?? (raw.embassyLocation as string) ?? "—";
      } catch {
        out.applicantName = "—";
        out.destinationCountry = "—";
        out.visaType = "—";
        out.embassyLocation = "—";
      }
    }
    return out;
  });

  res.json({ cases });
});

router.get("/:id", async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await query(
    `SELECT id, status, created_at, updated_at FROM cases WHERE id = $1`,
    [id]
  );

  if (result.rows.length === 0) {
    throw new AppError(404, "Case not found", "NOT_FOUND");
  }

  res.json(result.rows[0]);
});

router.get("/:id/full", async (req: Request, res: Response) => {
  const { id } = req.params;
  const caseResult = await query(
    `SELECT c.id, c.status, c.created_at, c.updated_at,
            irs.raw_json, irs.created_at as snapshot_at,
            ip.identity, ip.travel, ip.financial, ip.home_ties, ip.documents
     FROM cases c
     LEFT JOIN LATERAL (
       SELECT raw_json, created_at FROM intake_raw_snapshots
       WHERE case_id = c.id ORDER BY created_at DESC LIMIT 1
     ) irs ON true
     LEFT JOIN LATERAL (
       SELECT identity, travel, financial, home_ties, documents
       FROM intake_processed WHERE case_id = c.id ORDER BY created_at DESC LIMIT 1
     ) ip ON true
     WHERE c.id = $1`,
    [id]
  );
  if (caseResult.rows.length === 0) {
    throw new AppError(404, "Case not found", "NOT_FOUND");
  }
  const row = caseResult.rows[0] as Record<string, unknown>;
  const rawJson = row.raw_json;
  let intakeData: Record<string, unknown> = {};
  if (rawJson) {
    try {
      intakeData = typeof rawJson === "string" ? JSON.parse(rawJson) : (rawJson as Record<string, unknown>);
    } catch {
      intakeData = {};
    }
  }
  if (Object.keys(intakeData).length === 0 && (row.identity || row.travel || row.financial)) {
    intakeData = {
      identity: typeof row.identity === "string" ? JSON.parse(row.identity) : row.identity,
      travel: typeof row.travel === "string" ? JSON.parse(row.travel) : row.travel,
      financial: typeof row.financial === "string" ? JSON.parse(row.financial) : row.financial,
      home_ties: typeof row.home_ties === "string" ? JSON.parse(row.home_ties) : row.home_ties,
      documents: typeof row.documents === "string" ? JSON.parse(row.documents) : row.documents,
    };
  }
  let score: Record<string, unknown> | null = null;
  try {
    const scoreRes = await query(
      `SELECT cs.risk_score, cs.risk_band, cs.sub_scores, cs.confidence_index,
              cs.embassy_multiplier, cs.embassy_adjusted_score, mv.version_id
       FROM case_scores cs
       JOIN model_versions mv ON cs.model_version_id = mv.id
       WHERE cs.case_id = $1`,
      [id]
    );
    if (scoreRes.rows.length > 0) {
      const s = scoreRes.rows[0] as Record<string, unknown>;
      score = {
        riskScore: Number(s.risk_score),
        riskBand: s.risk_band,
        subScores: typeof s.sub_scores === "string" ? JSON.parse(s.sub_scores as string) : s.sub_scores,
        confidenceIndex: s.confidence_index,
        embassyMultiplier: Number(s.embassy_multiplier),
        embassyAdjustedScore: Number(s.embassy_adjusted_score),
        modelVersionId: s.version_id,
      };
    }
  } catch {
    /* score optional */
  }
  let advisory: Record<string, unknown> | null = null;
  try {
    const adv = await getAdvisory(id);
    if (adv) advisory = adv as unknown as Record<string, unknown>;
  } catch {
    /* advisory optional */
  }
  let integrity: Record<string, unknown> | null = null;
  try {
    integrity = (await computeIntegrity(id)) as unknown as Record<string, unknown>;
  } catch {
    /* integrity optional */
  }
  let consistency: { findings: unknown[] } | null = null;
  try {
    const result = await getConsistencyFindings(id);
    consistency = { findings: result.findings as unknown[] };
  } catch {
    /* consistency optional */
  }
  let documents: { document_type: string; file_name: string }[] = [];
  try {
    const docRes = await query(
      `SELECT document_type, file_name FROM documents WHERE case_id = $1`,
      [id]
    );
    documents = docRes.rows as { document_type: string; file_name: string }[];
  } catch {
    /* documents optional */
  }
  let redFlags: { flag_id: string }[] = [];
  try {
    const rfRes = await query(`SELECT flag_id FROM case_red_flags WHERE case_id = $1`, [id]);
    redFlags = rfRes.rows as { flag_id: string }[];
  } catch {
    /* red flags optional */
  }
  res.json({
    id: row.id,
    status: row.status,
    created_at: row.created_at,
    updated_at: row.updated_at,
    snapshot_at: row.snapshot_at,
    intake: intakeData,
    score,
    advisory,
    integrity,
    consistency,
    documents,
    redFlags: redFlags.map((r) => r.flag_id),
  });
});

router.get("/:id/integrity", async (req: Request, res: Response) => {
  const { id } = req.params;
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) {
    throw new AppError(404, "Case not found", "NOT_FOUND");
  }
  const result = await computeIntegrity(id);
  res.json(result);
});

router.post("/:id/consistency-check", async (req: Request, res: Response) => {
  const { id } = req.params;
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) {
    throw new AppError(404, "Case not found", "NOT_FOUND");
  }
  const findings = await runConsistencyChecks(id);
  res.status(201).json({ findings, count: findings.length });
});

router.get("/:id/similarity", async (req: Request, res: Response) => {
  const { id } = req.params;
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) {
    throw new AppError(404, "Case not found", "NOT_FOUND");
  }
  const result = await getSimilarity(id);
  res.json(result);
});

router.get("/:id/score", async (req: Request, res: Response) => {
  const { id } = req.params;
  const result = await query(
    `SELECT cs.*, mv.version_id FROM case_scores cs
     JOIN model_versions mv ON cs.model_version_id = mv.id
     WHERE cs.case_id = $1`,
    [id]
  );
  if (result.rows.length === 0) {
    throw new AppError(404, "Score not found for case", "NOT_FOUND");
  }
  const row = result.rows[0];
  res.json({
    riskScore: Number(row.risk_score),
    riskBand: row.risk_band,
    subScores: row.sub_scores,
    confidenceIndex: row.confidence_index,
    embassyMultiplier: Number(row.embassy_multiplier),
    embassyAdjustedScore: Number(row.embassy_adjusted_score),
    modelVersionId: row.version_id,
  });
});

router.post("/:id/generate-advisory", async (req: Request, res: Response) => {
  const { id } = req.params;
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) throw new AppError(404, "Case not found", "NOT_FOUND");
  try {
    const advisory = await generateAdvisory(id);
    res.status(201).json(advisory);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Advisory generation failed";
    throw new AppError(400, message, "ADVISORY_FAILED");
  }
});

router.get("/:id/advisory", async (req: Request, res: Response) => {
  const { id } = req.params;
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) throw new AppError(404, "Case not found", "NOT_FOUND");
  const advisory = await getAdvisory(id);
  if (!advisory) throw new AppError(404, "No advisory for case", "NOT_FOUND");
  res.json(advisory);
});

router.get("/:id/alternatives", async (req: Request, res: Response) => {
  const { id } = req.params;
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) throw new AppError(404, "Case not found", "NOT_FOUND");
  try {
    const alternatives = await getAIAlternatives(id);
    res.json(alternatives);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to get alternatives";
    throw new AppError(400, message, "ALTERNATIVES_FAILED");
  }
});

router.post("/:id/override-score", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { overrideScore: overrideScoreVal, justification } = req.body as { overrideScore?: number; justification?: string };
  if (overrideScoreVal == null || justification == null) {
    throw new AppError(400, "overrideScore and justification required", "BAD_REQUEST");
  }
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) throw new AppError(404, "Case not found", "NOT_FOUND");
  try {
    await overrideScore(id, req.user!.sub, overrideScoreVal, justification);
    await logAccess({
      actorId: req.user!.sub,
      role: req.user!.role,
      resource: "case",
      action: "override_score",
      ...getClientInfo(req),
      outcome: "success",
      metadata: { caseId: id, overrideScore: overrideScoreVal },
    });
    await logAudit({
      actorId: req.user!.sub,
      role: req.user!.role,
      resource: "score_override",
      action: "override",
      metadata: { caseId: id, overrideScore: overrideScoreVal, justificationLength: justification.length },
    });
    const scoreResult = await query(`SELECT risk_score, risk_band FROM case_scores WHERE case_id = $1`, [id]);
    res.json({ success: true, score: scoreResult.rows[0] });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Override failed";
    throw new AppError(400, message, "OVERRIDE_FAILED");
  }
});

router.post("/:id/outcome", async (req: Request, res: Response) => {
  const { id } = req.params;
  const body = req.body as {
    embassy_decision?: string;
    consultant_strategy?: string;
    refusal_code?: string;
    processing_duration_days?: number;
    documentation_strength_grade?: string;
  };
  if (!body.embassy_decision) throw new AppError(400, "embassy_decision required", "BAD_REQUEST");
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) throw new AppError(404, "Case not found", "NOT_FOUND");
  try {
    await logOutcome(id, { ...body, embassy_decision: body.embassy_decision }, req.user!.sub);
    await logAccess({
      actorId: req.user!.sub,
      role: req.user!.role,
      resource: "case",
      action: "log_outcome",
      ...getClientInfo(req),
      outcome: "success",
      metadata: { caseId: id, decision: body.embassy_decision },
    });
    await logAudit({
      actorId: req.user!.sub,
      role: req.user!.role,
      resource: "outcome_log",
      action: "log",
      metadata: { caseId: id, decision: body.embassy_decision },
    });
    res.status(201).json({ success: true, message: "Outcome logged. Case locked." });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Outcome logging failed";
    throw new AppError(400, message, "OUTCOME_FAILED");
  }
});

router.get("/:id/email-preview", async (req: Request, res: Response) => {
  const { id } = req.params;
  const demo = req.query.demo === "1" || req.query.demo === "true";
  const determination = (req.query.determination as string)?.toLowerCase();
  const demoDetermination =
    determination === "refused" ? "refused" : "approved";
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) throw new AppError(404, "Case not found", "NOT_FOUND");
  let emailData = await getOutcomeEmailData(id);
  if (!emailData) {
    if (demo) {
      emailData = await getDemoEmailData(id, demoDetermination);
    } else {
      throw new AppError(404, "No outcome logged for this case", "NOT_FOUND");
    }
  }
  const html = buildEmailHtml(emailData);
  res.setHeader("Content-Type", "text/html");
  res.send(html);
});

router.get("/:id/risk-mitigation-state", async (req: Request, res: Response) => {
  const { id } = req.params;
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) throw new AppError(404, "Case not found", "NOT_FOUND");
  const row = await query(
    `SELECT checklist_state FROM risk_mitigation_state WHERE case_id = $1`,
    [id]
  );
  const state = row.rows.length > 0 ? row.rows[0].checklist_state : [];
  res.json({ checklistState: Array.isArray(state) ? state : [] });
});

router.post("/:id/risk-mitigation-state", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { checklistState } = req.body as { checklistState?: Array<{ id?: string; checked?: boolean }> };
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) throw new AppError(404, "Case not found", "NOT_FOUND");
  const state = Array.isArray(checklistState) ? checklistState : [];
  await query(
    `INSERT INTO risk_mitigation_state (case_id, checklist_state, updated_at, updated_by)
     VALUES ($1, $2, now(), $3)
     ON CONFLICT (case_id) DO UPDATE SET checklist_state = $2, updated_at = now(), updated_by = $3`,
    [id, JSON.stringify(state), req.user!.sub]
  );
  res.status(201).json({ success: true, message: "Progress saved." });
});

router.post("/:id/score", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { embassy } = req.body as { embassy?: string };
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) {
    throw new AppError(404, "Case not found", "NOT_FOUND");
  }
  try {
    const result = await computeRiskScore(id, embassy ?? "default");
    res.status(201).json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Scoring failed";
    const status = message.includes("95%") ? 412 : 400;
    throw new AppError(status, message, "SCORING_FAILED");
  }
});

router.get("/:id/consistency", async (req: Request, res: Response) => {
  const { id } = req.params;
  const caseResult = await query(`SELECT id FROM cases WHERE id = $1`, [id]);
  if (caseResult.rows.length === 0) {
    throw new AppError(404, "Case not found", "NOT_FOUND");
  }
  const result = await getConsistencyFindings(id);
  res.json(result);
});

router.post("/", async (req: Request, res: Response) => {
  const result = await query(
    `INSERT INTO cases (status) VALUES ('intake_pending') RETURNING id, status, created_at, updated_at`
  );
  const caseRow = result.rows[0];

  await logAccess({
    actorId: req.user!.sub,
    role: req.user!.role,
    resource: "case",
    action: "create",
    ...getClientInfo(req),
    outcome: "success",
    metadata: { caseId: caseRow.id },
  });

  res.status(201).json(caseRow);
});

router.patch("/:id/transition", async (req: Request, res: Response) => {
  const { id } = req.params;
  const { status: toStatus } = req.body as { status?: string };

  if (!toStatus || typeof toStatus !== "string") {
    throw new AppError(400, "status required", "BAD_REQUEST");
  }

  const check = await canTransition(id, toStatus as CaseStatus);
  if (!check.allowed) {
    await logAccess({
      actorId: req.user!.sub,
      role: req.user!.role,
      resource: "case",
      action: "transition",
      ...getClientInfo(req),
      outcome: "failure",
      metadata: { caseId: id, toStatus, reason: check.reason },
    });
    throw new AppError(400, check.reason ?? "Transition not allowed", "BAD_REQUEST");
  }

  await transitionCase(id, toStatus as CaseStatus);

  await logAccess({
    actorId: req.user!.sub,
    role: req.user!.role,
    resource: "case",
    action: "transition",
    ...getClientInfo(req),
    outcome: "success",
    metadata: { caseId: id, toStatus },
  });

  const result = await query(
    `SELECT id, status, created_at, updated_at FROM cases WHERE id = $1`,
    [id]
  );
  res.json(result.rows[0]);
});

export default router;
