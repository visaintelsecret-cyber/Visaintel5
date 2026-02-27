import { query } from "../db/index.js";
import type { CaseStatus } from "../types/case.js";
import { VALID_TRANSITIONS } from "../types/case.js";

export async function getCaseStatus(caseId: string): Promise<CaseStatus | null> {
  const result = await query<{ status: CaseStatus }>(
    `SELECT status FROM cases WHERE id = $1`,
    [caseId]
  );
  return result.rows[0]?.status ?? null;
}

export async function canTransition(
  caseId: string,
  toStatus: CaseStatus
): Promise<{ allowed: boolean; reason?: string }> {
  const current = await getCaseStatus(caseId);
  if (!current) {
    return { allowed: false, reason: "Case not found" };
  }

  const allowed = VALID_TRANSITIONS[current];
  if (!allowed || !allowed.includes(toStatus)) {
    return { allowed: false, reason: `Invalid transition: ${current} → ${toStatus}` };
  }

  if (toStatus === "archived") {
    const outcomeResult = await query(
      `SELECT id FROM outcome_logs WHERE case_id = $1`,
      [caseId]
    );
    if (outcomeResult.rows.length === 0) {
      return { allowed: false, reason: "Cannot archive without outcome log" };
    }
  }

  return { allowed: true };
}

export async function transitionCase(
  caseId: string,
  toStatus: CaseStatus
): Promise<void> {
  const check = await canTransition(caseId, toStatus);
  if (!check.allowed) {
    throw new Error(check.reason ?? "Transition not allowed");
  }

  await query(
    `UPDATE cases SET status = $1, updated_at = now() WHERE id = $2`,
    [toStatus, caseId]
  );
}
