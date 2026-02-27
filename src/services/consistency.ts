import { query } from "../db/index.js";

export type ConsistencySeverity = "minor" | "material" | "high";

export interface ConsistencyFinding {
  type: string;
  severity: ConsistencySeverity;
  description: string;
  metadata?: Record<string, unknown>;
}

export async function runConsistencyChecks(caseId: string): Promise<ConsistencyFinding[]> {
  const result = await query<{ identity: string; travel: string; financial: string; home_ties: string }>(
    `SELECT identity, travel, financial, home_ties
     FROM intake_processed WHERE case_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [caseId]
  );

  if (result.rows.length === 0) {
    return [];
  }

  const row = result.rows[0];
  const identity = (typeof row.identity === "object" ? row.identity : {}) as Record<string, unknown>;
  const travel = (typeof row.travel === "object" ? row.travel : {}) as Record<string, unknown>;
  const financial = (typeof row.financial === "object" ? row.financial : {}) as Record<string, unknown>;

  const findings: ConsistencyFinding[] = [];

  if (financial.income && financial.bank_inflow) {
    const income = Number(financial.income) || 0;
    const inflow = Number(financial.bank_inflow) || 0;
    const diff = Math.abs(income - inflow);
    if (income > 0 && diff / income > 0.3) {
      findings.push({
        type: "income_vs_inflow_mismatch",
        severity: "material",
        description: "Declared income does not align with bank inflow pattern",
        metadata: { income, inflow, diffPercent: Math.round((diff / income) * 100) },
      });
    }
  }

  if (travel.travel_history && identity.employment_status) {
    const history = travel.travel_history as Array<{ duration_days?: number }>;
    const empStatus = String(identity.employment_status ?? "").toLowerCase();
    if (Array.isArray(history) && history.length > 5 && (empStatus === "unemployed" || empStatus === "student")) {
      findings.push({
        type: "travel_vs_employment_conflict",
        severity: "high",
        description: "Frequent travel history conflicts with employment status",
        metadata: { tripCount: history.length, employmentStatus: empStatus },
      });
    }
  }

  if (financial.sponsor_income && financial.sponsor_declared_support) {
    const sponsorIncome = Number(financial.sponsor_income) || 0;
    const declaredSupport = Number(financial.sponsor_declared_support) || 0;
    if (sponsorIncome > 0 && declaredSupport > sponsorIncome * 0.5) {
      findings.push({
        type: "sponsor_vs_capacity_issue",
        severity: "material",
        description: "Declared sponsor support may exceed sponsor capacity",
        metadata: { sponsorIncome, declaredSupport },
      });
    }
  }

  if (financial.deposit_spike_detected === true) {
    findings.push({
      type: "deposit_spike_pattern",
      severity: "high",
      description: "Sudden unexplained deposit pattern detected",
    });
  }

  if (travel.travel_history && Array.isArray(travel.travel_history)) {
    const history = travel.travel_history as Array<{ departure?: string; return?: string }>;
    for (let i = 1; i < history.length; i++) {
      const prev = history[i - 1];
      const curr = history[i];
      if (prev.return && curr.departure && new Date(curr.departure) < new Date(prev.return)) {
        findings.push({
          type: "timeline_contradiction",
          severity: "high",
          description: "Travel dates overlap or conflict",
          metadata: { index: i },
        });
        break;
      }
    }
  }

  await query(`DELETE FROM consistency_findings WHERE case_id = $1`, [caseId]);

  for (const f of findings) {
    await query(
      `INSERT INTO consistency_findings (case_id, check_type, severity, description, metadata)
       VALUES ($1, $2, $3, $4, $5)`,
      [caseId, f.type, f.severity, f.description, f.metadata ? JSON.stringify(f.metadata) : null]
    );
  }

  return findings;
}

export async function getConsistencyFindings(caseId: string): Promise<{
  findings: Array<{
    id: string;
    checkType: string;
    severity: string;
    description: string | null;
    metadata: unknown;
    resolvedAt: string | null;
    createdAt: string;
  }>;
  unresolvedCount: number;
}> {
  const result = await query(
    `SELECT id, check_type, severity, description, metadata, resolved_at, created_at
     FROM consistency_findings WHERE case_id = $1 ORDER BY created_at DESC`,
    [caseId]
  );

  const findings = result.rows.map((r: Record<string, unknown>) => ({
    id: String(r.id),
    checkType: String(r.check_type),
    severity: String(r.severity),
    description: r.description != null ? String(r.description) : null,
    metadata: r.metadata,
    resolvedAt: r.resolved_at ? new Date(r.resolved_at as string).toISOString() : null,
    createdAt: new Date(r.created_at as string).toISOString(),
  }));

  const unresolvedCount = findings.filter((f) => !f.resolvedAt).length;

  return { findings, unresolvedCount };
}
