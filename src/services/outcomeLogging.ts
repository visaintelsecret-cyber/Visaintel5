import { query } from "../db/index.js";
import { updateClusters } from "./similarity.js";

export interface OutcomeInput {
  embassy_decision: string;
  consultant_strategy?: string;
  refusal_code?: string;
  processing_duration_days?: number;
  documentation_strength_grade?: string;
}

export async function logOutcome(
  caseId: string,
  input: OutcomeInput,
  consultantId?: string
): Promise<void> {
  const { embassy_decision, consultant_strategy, refusal_code, processing_duration_days, documentation_strength_grade } = input;

  if (!embassy_decision || typeof embassy_decision !== "string") {
    throw new Error("embassy_decision is required");
  }

  const decision = embassy_decision.toLowerCase();
  if (decision !== "approved" && decision !== "refused") {
    throw new Error("embassy_decision must be 'approved' or 'refused'");
  }

  const caseResult = await query<{ id: string; locked_at: string | null }>(
    `SELECT id, locked_at FROM cases WHERE id = $1`,
    [caseId]
  );
  if (caseResult.rows.length === 0) throw new Error("Case not found");
  if (caseResult.rows[0].locked_at) throw new Error("Case is locked; outcome already logged");

  const scoreResult = await query<{ risk_score: string }>(
    `SELECT risk_score FROM case_scores WHERE case_id = $1`,
    [caseId]
  );
  const predictedScore = scoreResult.rows.length > 0 ? Number(scoreResult.rows[0].risk_score) : null;

  const actualScore = decision === "approved" ? 0 : 100;
  const predictionDelta = predictedScore != null ? Math.abs(predictedScore - actualScore) : null;

  await query(
    `INSERT INTO outcome_logs (case_id, embassy_decision, consultant_strategy, refusal_code, processing_duration_days, documentation_strength_grade, predicted_score, prediction_delta, consultant_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)`,
    [
      caseId,
      embassy_decision,
      consultant_strategy?.trim() || null,
      refusal_code ?? null,
      processing_duration_days ?? null,
      documentation_strength_grade ?? null,
      predictedScore,
      predictionDelta,
      consultantId ?? null,
    ]
  );

  await query(
    `UPDATE cases SET status = 'decision_logged', locked_at = now(), updated_at = now() WHERE id = $1`,
    [caseId]
  );

  await updateClusters();

  // Send email summary to client (non-blocking; failure does not affect outcome)
  try {
    const { getOutcomeEmailData, sendOutcomeSummary } = await import("./email.js");
    const emailData = await getOutcomeEmailData(caseId);
    if (emailData) await sendOutcomeSummary(emailData);
  } catch {
    /* email sent best-effort; log failures in production if needed */
  }
}
