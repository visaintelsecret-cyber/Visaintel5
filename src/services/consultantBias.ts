import { query } from "../db/index.js";

export interface ConsultantBiasMetrics {
  consultantId: string;
  consultantEmail: string;
  overrideCount: number;
  overrideUpCount: number;
  overrideDownCount: number;
  overrideDirectionBias: "up" | "down" | "neutral";
  casesWithOutcome: number;
  predictionDeltaSum: number;
  predictionAccuracyDelta: number;
  optimismBiasIndex: number;
}

export async function getConsultantBiasMetrics(): Promise<ConsultantBiasMetrics[]> {
  const consultants = await query<{ id: string; email: string }>(
    `SELECT id, email FROM users WHERE role IN ('consultant', 'senior', 'admin')`
  );

  const results: ConsultantBiasMetrics[] = [];

  for (const c of consultants.rows) {
    const overrides = await query<{ original_score: string; override_score: string }>(
      `SELECT original_score, override_score FROM score_overrides WHERE consultant_id = $1`,
      [c.id]
    );

    const overrideCount = overrides.rows.length;
    let overrideUpCount = 0;
    let overrideDownCount = 0;
    for (const o of overrides.rows) {
      const orig = Number(o.original_score);
      const over = Number(o.override_score);
      if (over > orig) overrideUpCount++;
      else if (over < orig) overrideDownCount++;
    }

    let overrideDirectionBias: "up" | "down" | "neutral" = "neutral";
    if (overrideUpCount > overrideDownCount + 2) overrideDirectionBias = "up";
    else if (overrideDownCount > overrideUpCount + 2) overrideDirectionBias = "down";

    const outcomes = await query<{ prediction_delta: string }>(
      `SELECT prediction_delta FROM outcome_logs WHERE consultant_id = $1 AND prediction_delta IS NOT NULL`,
      [c.id]
    );

    const casesWithOutcome = outcomes.rows.length;
    const predictionDeltaSum = outcomes.rows.reduce(
      (sum, r) => sum + Number(r.prediction_delta ?? 0),
      0
    );
    const predictionAccuracyDelta =
      casesWithOutcome > 0 ? predictionDeltaSum / casesWithOutcome : 0;

    const optimismBiasIndex =
      overrideCount > 0
        ? (overrideUpCount - overrideDownCount) / overrideCount
        : 0;

    results.push({
      consultantId: c.id,
      consultantEmail: c.email,
      overrideCount,
      overrideUpCount,
      overrideDownCount,
      overrideDirectionBias,
      casesWithOutcome,
      predictionDeltaSum,
      predictionAccuracyDelta,
      optimismBiasIndex,
    });
  }

  return results;
}
