import { query } from "../db/index.js";
import type { AccessLogEntry } from "../types/auth.js";

export async function logAccess(entry: AccessLogEntry): Promise<void> {
  await query(
    `INSERT INTO access_logs (actor_id, role, resource, action, ip, user_agent, outcome, metadata)
     VALUES ($1, $2, $3, $4, $5::inet, $6, $7, $8)`,
    [
      entry.actorId ?? null,
      entry.role ?? null,
      entry.resource,
      entry.action,
      entry.ip ?? null,
      entry.userAgent ?? null,
      entry.outcome,
      entry.metadata ? JSON.stringify(entry.metadata) : null,
    ]
  );
}
