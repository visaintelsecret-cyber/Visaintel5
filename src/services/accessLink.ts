import crypto from "node:crypto";
import { query } from "../db/index.js";
import { createApplicantToken } from "./applicantToken.js";

const TOKEN_BYTES = 24;
const EXPIRY_HOURS = 24;

function hashToken(token: string): string {
  return crypto.createHash("sha256").update(token).digest("hex");
}

export function generateToken(): string {
  const raw = crypto.randomBytes(TOKEN_BYTES).toString("hex");
  return `auth_lnk_${raw}`;
}

export function getExpiry(hours = EXPIRY_HOURS): Date {
  const expiry = new Date();
  expiry.setHours(expiry.getHours() + hours);
  return expiry;
}

export interface CreateAccessLinkInput {
  recipientName: string;
  accessLevel: string;
  permissions: string[];
  expiresInHours?: number;
  createdBy?: string;
}

export interface AccessLinkRow {
  id: string;
  token_hash: string;
  recipient_name: string;
  access_level: string;
  permissions: string[];
  expires_at: Date;
  revoked_at: Date | null;
  created_at: Date;
}

export async function createAccessLink(input: CreateAccessLinkInput): Promise<{ token: string; id: string }> {
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiresAt = getExpiry(input.expiresInHours ?? EXPIRY_HOURS);

  const result = await query<{ id: string }>(
    `INSERT INTO access_links (token_hash, token_plain, recipient_name, access_level, permissions, expires_at, created_by)
     VALUES ($1, $2, $3, $4, $5, $6, $7)
     RETURNING id`,
    [
      tokenHash,
      token,
      input.recipientName,
      input.accessLevel,
      JSON.stringify(input.permissions),
      expiresAt,
      input.createdBy ?? null,
    ]
  );

  return { token, id: result.rows[0].id };
}

/** Create case + applicant token + access link for assessment flow. Returns applicant token for customer URL. */
export async function createAssessmentLink(input: CreateAccessLinkInput): Promise<{
  applicantToken: string;
  applicantExpiresAt: string;
  token: string;
  id: string;
  caseId: string;
}> {
  const caseRes = await query<{ id: string }>(
    `INSERT INTO cases (status) VALUES ('intake_pending') RETURNING id`
  );
  const caseId = caseRes.rows[0].id;
  const { token: applicantToken, expiresAt: applicantExpiresAt } = await createApplicantToken(caseId);
  const token = generateToken();
  const tokenHash = hashToken(token);
  const expiresAt = getExpiry(input.expiresInHours ?? EXPIRY_HOURS);

  const result = await query<{ id: string }>(
    `INSERT INTO access_links (token_hash, token_plain, recipient_name, access_level, permissions, expires_at, created_by, case_id)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
     RETURNING id`,
    [
      tokenHash,
      token,
      input.recipientName,
      input.accessLevel,
      JSON.stringify(input.permissions),
      expiresAt,
      input.createdBy ?? null,
      caseId,
    ]
  );

  return {
    applicantToken,
    applicantExpiresAt: applicantExpiresAt.toISOString(),
    token,
    id: result.rows[0].id,
    caseId,
  };
}

export interface AccessLinkRowWithToken extends AccessLinkRow {
  token_plain?: string | null;
}

export async function listAccessLinks(limit = 50, offset = 0): Promise<AccessLinkRowWithToken[]> {
  const result = await query<AccessLinkRowWithToken>(
    `SELECT id, token_hash, token_plain, recipient_name, access_level, permissions, expires_at, revoked_at, created_at
     FROM access_links
     ORDER BY created_at DESC
     LIMIT $1 OFFSET $2`,
    [limit, offset]
  );
  return result.rows;
}

export async function revokeAccessLink(id: string): Promise<boolean> {
  const result = await query(
    `UPDATE access_links SET revoked_at = now() WHERE id = $1 AND revoked_at IS NULL RETURNING id`,
    [id]
  );
  return (result.rowCount ?? 0) > 0;
}

export async function countActiveLinks(): Promise<number> {
  const result = await query<{ count: string }>(
    `SELECT COUNT(*)::text as count FROM access_links WHERE revoked_at IS NULL AND expires_at > now()`
  );
  return parseInt(result.rows[0]?.count ?? "0", 10);
}

export async function revokeAllActiveLinks(): Promise<number> {
  const result = await query(
    `UPDATE access_links SET revoked_at = now() WHERE revoked_at IS NULL AND expires_at > now() RETURNING id`
  );
  return result.rowCount ?? 0;
}

export interface ValidateAccessLinkResult {
  valid: boolean;
  linkId?: string;
  expiresAt?: string;
  error?: string;
}

export async function validateAccessLink(token: string): Promise<ValidateAccessLinkResult> {
  if (!token || typeof token !== "string" || !token.trim()) {
    return { valid: false, error: "Token required" };
  }
  const tokenHash = hashToken(token.trim());
  const result = await query<{ id: string; expires_at: Date; revoked_at: Date | null }>(
    `SELECT id, expires_at, revoked_at FROM access_links WHERE token_hash = $1`,
    [tokenHash]
  );
  if (result.rows.length === 0) {
    return { valid: false, error: "Invalid token" };
  }
  const row = result.rows[0];
  if (row.revoked_at) {
    return { valid: false, error: "Link has been revoked" };
  }
  if (new Date(row.expires_at) < new Date()) {
    return { valid: false, error: "Link has expired" };
  }
  return {
    valid: true,
    linkId: row.id,
    expiresAt: row.expires_at.toISOString(),
  };
}
