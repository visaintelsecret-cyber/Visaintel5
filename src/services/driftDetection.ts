import { query } from "../db/index.js";

export interface DriftAlert {
  id: string;
  alertType: string;
  severity: string;
  description: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export async function runDriftAnalysis(): Promise<number> {
  let alertCount = 0;

  const outcomes = await query<{ embassy_decision: string; predicted_score: string; confidence_index: string }>(
    `SELECT ol.embassy_decision, ol.predicted_score, cs.confidence_index
     FROM outcome_logs ol
     JOIN case_scores cs ON ol.case_id = cs.case_id`
  );

  if (outcomes.rows.length < 5) {
    return 0;
  }

  const approved = outcomes.rows.filter(
    (r) => r.embassy_decision?.toLowerCase() === "approved"
  ).length;
  const refused = outcomes.rows.length - approved;
  const refusalRate = outcomes.rows.length > 0 ? refused / outcomes.rows.length : 0;

  const baselineRefusalRate = 0.3;
  const refusalDelta = Math.abs(refusalRate - baselineRefusalRate);
  if (refusalDelta > 0.2) {
    await query(
      `INSERT INTO drift_alerts (alert_type, severity, description, metadata)
       VALUES ($1, $2, $3, $4)`,
      [
        "refusal_rate_delta",
        refusalDelta > 0.3 ? "high" : "medium",
        `Refusal rate (${(refusalRate * 100).toFixed(1)}%) deviates from baseline (${(baselineRefusalRate * 100).toFixed(0)}%) by ${(refusalDelta * 100).toFixed(1)}%`,
        JSON.stringify({ refusalRate, baselineRefusalRate, delta: refusalDelta, sampleSize: outcomes.rows.length }),
      ]
    );
    alertCount++;
  }

  const highConfidenceOutcomes = outcomes.rows.filter(
    (r) => r.confidence_index === "high"
  );
  const highConfCorrect = highConfidenceOutcomes.filter((r) => {
    const pred = Number(r.predicted_score);
    const actual = r.embassy_decision?.toLowerCase() === "approved" ? 0 : 100;
    return Math.abs(pred - actual) < 25;
  }).length;
  const highConfAccuracy =
    highConfidenceOutcomes.length > 0
      ? highConfCorrect / highConfidenceOutcomes.length
      : 1;

  if (highConfidenceOutcomes.length >= 3 && highConfAccuracy < 0.6) {
    await query(
      `INSERT INTO drift_alerts (alert_type, severity, description, metadata)
       VALUES ($1, $2, $3, $4)`,
      [
        "confidence_reliability_trend",
        "medium",
        `High-confidence predictions underperforming: ${(highConfAccuracy * 100).toFixed(0)}% accuracy`,
        JSON.stringify({
          highConfidenceCount: highConfidenceOutcomes.length,
          accuracy: highConfAccuracy,
        }),
      ]
    );
    alertCount++;
  }

  const avgPredicted = outcomes.rows.reduce(
    (sum, r) => sum + Number(r.predicted_score ?? 50),
    0
  ) / outcomes.rows.length;
  const approvalThreshold = 40;
  if (avgPredicted > approvalThreshold + 15 && refusalRate > 0.5) {
    await query(
      `INSERT INTO drift_alerts (alert_type, severity, description, metadata)
       VALUES ($1, $2, $3, $4)`,
      [
        "financial_threshold_shift",
        "low",
        `Average predicted score (${avgPredicted.toFixed(0)}) may indicate shifting approval thresholds`,
        JSON.stringify({ avgPredicted, refusalRate }),
      ]
    );
    alertCount++;
  }

  return alertCount;
}

export async function getDriftAlerts(limit: number = 50): Promise<DriftAlert[]> {
  const result = await query(
    `SELECT id, alert_type, severity, description, metadata, created_at
     FROM drift_alerts ORDER BY created_at DESC LIMIT $1`,
    [limit]
  );

  return result.rows.map((r: Record<string, unknown>) => ({
    id: String(r.id),
    alertType: String(r.alert_type),
    severity: String(r.severity),
    description: String(r.description ?? ""),
    metadata: (r.metadata as Record<string, unknown>) ?? {},
    createdAt: new Date(r.created_at as string).toISOString(),
  }));
}
