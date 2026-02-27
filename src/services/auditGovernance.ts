import { query } from "../db/index.js";

export async function logAudit(entry: {
  actorId?: string;
  role?: string;
  resource: string;
  action: string;
  outcome?: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  await query(
    `INSERT INTO audit_logs (actor_id, role, resource, action, outcome, metadata)
     VALUES ($1, $2, $3, $4, $5, $6)`,
    [
      entry.actorId ?? null,
      entry.role ?? null,
      entry.resource,
      entry.action,
      entry.outcome ?? "success",
      entry.metadata ? JSON.stringify(entry.metadata) : null,
    ]
  );
}
