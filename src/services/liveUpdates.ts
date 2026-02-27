/**
 * Live Updates — aggregates drift alerts, case activity, refusal metrics for the live ticker
 */

import { query } from "../db/index.js";

export interface LiveUpdateItem {
  text: string;
  type?: "alert" | "metric" | "activity" | "embassy";
}

const DEFAULT_UPDATES: LiveUpdateItem[] = [
  { text: "Visaintel Risk Intelligence — System operational", type: "activity" },
  { text: "IRI Risk Engine active", type: "metric" },
  { text: "Live updates connected", type: "activity" },
];

export async function getLiveUpdates(limit: number = 12): Promise<LiveUpdateItem[]> {
  const items: LiveUpdateItem[] = [];

  try {
    // 1. Recent drift alerts (AI/model insights)
    const driftRes = await query<{ description: string; severity: string }>(
      `SELECT description, severity FROM drift_alerts
       ORDER BY created_at DESC LIMIT 5`
    );
    for (const row of driftRes.rows) {
      if (row.description?.trim()) {
        items.push({
          text: row.description,
          type: row.severity === "high" ? "alert" : "metric",
        });
      }
    }

    // 2. Case activity (last 24h)
    const caseRes = await query<{ status: string; count: string }>(
      `SELECT status, COUNT(*)::text as count FROM cases
       WHERE created_at > now() - interval '24 hours'
       GROUP BY status`
    );
    const intakePending = caseRes.rows.find((r) => r.status === "intake_pending");
    const submitted = caseRes.rows.find((r) => r.status === "submitted_to_embassy");
    const totalNew = caseRes.rows.reduce((sum, r) => sum + parseInt(r.count, 10), 0);
    if (totalNew > 0) {
      const parts: string[] = [];
      if ((intakePending?.count ? parseInt(intakePending.count, 10) : 0) > 0) {
        parts.push(`${intakePending!.count} new intake(s)`);
      }
      if ((submitted?.count ? parseInt(submitted.count, 10) : 0) > 0) {
        parts.push(`${submitted!.count} submitted to embassy`);
      }
      if (parts.length > 0) {
        items.push({ text: `Last 24h: ${parts.join(" • ")}`, type: "activity" });
      } else if (totalNew > 0) {
        items.push({ text: `${totalNew} case(s) updated in last 24h`, type: "activity" });
      }
    }

    // 3. Refusal rate from outcome_logs
    const outcomeRes = await query<{ refused: string; total: string }>(
      `SELECT
         COUNT(*) FILTER (WHERE LOWER(embassy_decision) != 'approved')::text as refused,
         COUNT(*)::text as total
       FROM outcome_logs`
    );
    const row = outcomeRes.rows[0];
    if (row && parseInt(row.total, 10) >= 3) {
      const refused = parseInt(row.refused, 10);
      const total = parseInt(row.total, 10);
      const rate = ((refused / total) * 100).toFixed(1);
      items.push({
        text: `Global refusal rate: ${rate}% (${refused}/${total} outcomes)`,
        type: "metric",
      });
    }

    // 4. Embassy/consulate activity from intake (top destinations)
    const embassyRes = await query<{ embassy: string; count: string }>(
      `SELECT irs.raw_json->'travel'->>'embassyLocation' as embassy, COUNT(*)::text as count
       FROM intake_raw_snapshots irs
       JOIN cases c ON c.id = irs.case_id
       WHERE irs.raw_json->'travel'->>'embassyLocation' IS NOT NULL
         AND irs.raw_json->'travel'->>'embassyLocation' != ''
       GROUP BY irs.raw_json->'travel'->>'embassyLocation'
       ORDER BY COUNT(*) DESC LIMIT 3`
    );
    for (const r of embassyRes.rows) {
      if (r.embassy && parseInt(r.count, 10) > 0) {
        items.push({
          text: `${r.embassy}: ${r.count} case(s) in pipeline`,
          type: "embassy",
        });
      }
    }

    // 5. Pending submissions count
    const pendingRes = await query<{ count: string }>(
      `SELECT COUNT(*)::text as count FROM cases WHERE status = 'intake_pending'`
    );
    const pending = parseInt(pendingRes.rows[0]?.count ?? "0", 10);
    if (pending > 0) {
      items.push({
        text: `${pending} submission(s) pending review`,
        type: "activity",
      });
    }
  } catch (_err) {
    // On DB error, return defaults
  }

  // Dedupe and limit, fallback to defaults
  const seen = new Set<string>();
  const unique = items.filter((i) => {
    const key = i.text.slice(0, 80);
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });

  const result = unique.slice(0, limit);
  if (result.length === 0) {
    return DEFAULT_UPDATES;
  }
  return result;
}
