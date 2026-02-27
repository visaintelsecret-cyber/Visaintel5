import crypto from "node:crypto";
import { query } from "../db/index.js";
import { invalidateApplicantToken } from "./applicantToken.js";
import { transitionCase } from "./caseLifecycle.js";

function computeHash(data: string | object): string {
  const str = typeof data === "string" ? data : JSON.stringify(data);
  return crypto.createHash("sha256").update(str).digest("hex");
}

function normalizeIntake(raw: Record<string, unknown>): {
  identity: Record<string, unknown>;
  travel: Record<string, unknown>;
  financial: Record<string, unknown>;
  home_ties: Record<string, unknown>;
  documents: Record<string, unknown>;
} {
  return {
    identity: (raw.identity as Record<string, unknown>) ?? {},
    travel: (raw.travel as Record<string, unknown>) ?? {},
    financial: (raw.financial as Record<string, unknown>) ?? {},
    home_ties: (raw.home_ties as Record<string, unknown>) ?? {},
    documents: (raw.documents as Record<string, unknown>) ?? {},
  };
}

export async function submitIntake(
  caseId: string,
  rawPayload: Record<string, unknown>,
  applicantToken: string
): Promise<{ snapshotId: string }> {
  const statusResult = await query<{ status: string; locked_at: string | null }>(
    `SELECT status, locked_at FROM cases WHERE id = $1`,
    [caseId]
  );
  if (statusResult.rows.length === 0) throw new Error("Case not found");
  if (statusResult.rows[0].locked_at) throw new Error("Case is locked");
  if (statusResult.rows[0].status !== "intake_pending") {
    throw new Error("Case not in intake_pending status");
  }

  const rawStr = JSON.stringify(rawPayload);
  const hash = computeHash(rawStr);

  const snapshotResult = await query<{ id: string }>(
    `INSERT INTO intake_raw_snapshots (case_id, raw_json, hash)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [caseId, rawStr, hash]
  );

  const snapshotId = snapshotResult.rows[0].id;
  const normalized = normalizeIntake(rawPayload);

  await query(
    `INSERT INTO intake_processed (case_id, raw_snapshot_id, identity, travel, financial, home_ties, documents)
     VALUES ($1, $2, $3, $4, $5, $6, $7)`,
    [
      caseId,
      snapshotId,
      JSON.stringify(normalized.identity),
      JSON.stringify(normalized.travel),
      JSON.stringify(normalized.financial),
      JSON.stringify(normalized.home_ties),
      JSON.stringify(normalized.documents),
    ]
  );

  await invalidateApplicantToken(applicantToken);
  await transitionCase(caseId, "scoring_complete");

  return { snapshotId };
}

export async function verifyIntakeHash(caseId: string): Promise<{
  valid: boolean;
  snapshotId?: string;
  message?: string;
}> {
  const result = await query<{ id: string; raw_json: string; hash: string }>(
    `SELECT id, raw_json, hash FROM intake_raw_snapshots WHERE case_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [caseId]
  );

  if (result.rows.length === 0) {
    return { valid: false, message: "No intake snapshot found" };
  }

  const row = result.rows[0];
  const computed = computeHash(row.raw_json);

  return {
    valid: computed === row.hash,
    snapshotId: row.id,
    message: computed === row.hash ? undefined : "Hash mismatch - possible tampering",
  };
}
