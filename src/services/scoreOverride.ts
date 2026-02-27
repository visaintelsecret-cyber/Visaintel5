import { query } from "../db/index.js";

export async function overrideScore(
  caseId: string,
  consultantId: string,
  overrideScore: number,
  justification: string
): Promise<void> {
  if (!justification || justification.trim().length < 10) {
    throw new Error("Justification required (minimum 10 characters)");
  }

  if (overrideScore < 0 || overrideScore > 100) {
    throw new Error("Override score must be between 0 and 100");
  }

  const caseResult = await query<{ locked_at: string | null }>(
    `SELECT locked_at FROM cases WHERE id = $1`,
    [caseId]
  );
  if (caseResult.rows.length === 0) throw new Error("Case not found");
  if (caseResult.rows[0].locked_at) throw new Error("Case is locked; cannot override");

  const scoreResult = await query<{ risk_score: string; embassy_multiplier: string }>(
    `SELECT risk_score, embassy_multiplier FROM case_scores WHERE case_id = $1`,
    [caseId]
  );
  if (scoreResult.rows.length === 0) throw new Error("Case has no score to override");
  const originalScore = Number(scoreResult.rows[0].risk_score);
  const embassyMultiplier = Number(scoreResult.rows[0].embassy_multiplier) || 1;
  const embassyAdjusted = Math.max(0, Math.min(100, overrideScore * embassyMultiplier));

  await query(
    `INSERT INTO score_overrides (case_id, consultant_id, original_score, override_score, justification)
     VALUES ($1, $2, $3, $4, $5)`,
    [caseId, consultantId, originalScore, overrideScore, justification.trim()]
  );

  await query(
    `UPDATE case_scores SET risk_score = $1, embassy_adjusted_score = $2 WHERE case_id = $3`,
    [overrideScore, embassyAdjusted, caseId]
  );
}
