/**
 * Email service — sends outcome summary to client when assessment is complete.
 * SMTP config stored in app_config (admin settings).
 */

import { query } from "../db/index.js";
import { getAdvisory } from "./aiAdvisory.js";
import type nodemailer from "nodemailer";

export interface OutcomeEmailData {
  caseId: string;
  applicantEmail: string;
  applicantName: string;
  determination: "approved" | "refused";
  visaClass?: string;
  embassyLocation?: string;
  assessmentSummary: string;
  strategicRecommendations: string[];
  dateOfIssue: string;
  referenceNumber: string;
}

async function getSmtpConfig(): Promise<{
  host: string;
  port: number;
  secure: boolean;
  user?: string;
  pass?: string;
  from: string;
  fromName: string;
} | null> {
  const result = await query<{ key: string; value: unknown }>(
    `SELECT key, value FROM app_config WHERE key IN ('smtp_host', 'smtp_port', 'smtp_secure', 'smtp_user', 'smtp_pass', 'smtp_from', 'smtp_from_name')`
  );
  const cfg: Record<string, unknown> = {};
  result.rows.forEach((r) => {
    try {
      cfg[r.key] = typeof r.value === "string" ? JSON.parse(r.value) : r.value;
    } catch {
      cfg[r.key] = r.value;
    }
  });
  const host = String(cfg.smtp_host ?? "").trim();
  if (!host) return null;
  const port = Math.max(1, Math.min(65535, parseInt(String(cfg.smtp_port ?? 587), 10) || 587));
  const secure = cfg.smtp_secure === true || cfg.smtp_secure === "true";
  const from = String(cfg.smtp_from ?? "noreply@visaintel.local").trim();
  const fromName = String(cfg.smtp_from_name ?? "Visaintel Risk Intelligence").trim();
  return {
    host,
    port,
    secure,
    user: cfg.smtp_user ? String(cfg.smtp_user).trim() || undefined : undefined,
    pass: cfg.smtp_pass ? String(cfg.smtp_pass).trim() || undefined : undefined,
    from,
    fromName,
  };
}

export function buildEmailHtml(data: OutcomeEmailData): string {
  const determinationClass = data.determination === "approved" ? "approved" : "refused";
  const determinationLabel = data.determination.toUpperCase();
  const recsHtml = data.strategicRecommendations
    .map((r) => `<li>${escapeHtml(r)}</li>`)
    .join("");
  const visaLine = data.visaClass ? `<p class="visa-class">✔ Visa Class: ${escapeHtml(data.visaClass)}</p>` : "";
  const embassyLine = data.embassyLocation ? `<p>Embassy: ${escapeHtml(data.embassyLocation)}</p>` : "";

  return `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Assessment Notification — Visaintel</title>
  <style>
    body { font-family: 'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; margin: 0; padding: 0; background: #f8fafc; color: #0f172a; line-height: 1.6; }
    .container { max-width: 640px; margin: 0 auto; padding: 32px 24px; }
    .header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 24px; padding-bottom: 16px; border-bottom: 1px solid #e2e8f0; }
    .brand { font-size: 0.75rem; font-weight: 600; letter-spacing: 0.05em; color: #64748b; }
    .badge { background: #eab308; color: #0f172a; padding: 4px 12px; border-radius: 999px; font-size: 0.7rem; font-weight: 700; letter-spacing: 0.05em; }
    .date { font-size: 0.75rem; color: #64748b; margin-top: 4px; }
    h1 { font-size: 1.5rem; font-weight: 800; margin: 0 0 8px 0; letter-spacing: -0.02em; }
    .ref { font-size: 0.8rem; color: #64748b; margin-bottom: 20px; }
    .decision-box { background: #0f172a; color: #fff; padding: 24px; border-radius: 8px; margin: 24px 0; }
    .decision-box.approved { background: #0f172a; }
    .decision-box.refused { background: #7f1d1d; }
    .decision-label { font-size: 0.7rem; letter-spacing: 0.1em; opacity: 0.8; margin-bottom: 4px; }
    .decision-value { font-size: 1.5rem; font-weight: 800; }
    .decision-value .accent { color: #eab308; }
    .section { margin: 24px 0; }
    .section-title { font-size: 0.75rem; font-weight: 700; letter-spacing: 0.08em; color: #64748b; margin-bottom: 12px; display: flex; align-items: center; gap: 8px; }
    .section-body { background: #fff; border: 1px solid #e2e8f0; border-radius: 8px; padding: 20px; }
    .section-body p { margin: 0 0 12px 0; font-size: 0.9rem; }
    .section-body p:last-child { margin-bottom: 0; }
    ul { margin: 0; padding-left: 20px; }
    li { margin-bottom: 8px; font-size: 0.9rem; }
    .security { background: #f1f5f9; padding: 16px; border-radius: 8px; font-size: 0.75rem; color: #64748b; margin-top: 32px; }
    .footer { margin-top: 32px; padding-top: 16px; border-top: 1px solid #e2e8f0; font-size: 0.7rem; color: #94a3b8; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <div>
        <div class="brand">VISAINTEL RISK INTELLIGENCE PLATFORM</div>
        <div class="date">DATE OF ISSUE: ${escapeHtml(data.dateOfIssue)}</div>
      </div>
      <span class="badge">OFFICIAL DETERMINATION</span>
    </div>
    <h1>ASSESSMENT NOTIFICATION</h1>
    <p class="ref">Ref: ${escapeHtml(data.referenceNumber)}</p>

    <div class="decision-box ${determinationClass}">
      <div class="decision-label">OFFICIAL DECISION STATUS</div>
      <div class="decision-value">DETERMINATION: <span class="accent">${determinationLabel}</span></div>
      ${visaLine}
      ${embassyLine}
    </div>

    <div class="section">
      <div class="section-title">📊 CONSULAR ASSESSMENT</div>
      <div class="section-body">
        <p>${escapeHtml(data.assessmentSummary)}</p>
      </div>
    </div>

    <div class="section">
      <div class="section-title">⚙️ STRATEGIC RECOMMENDATION</div>
      <div class="section-body">
        <ul>${recsHtml}</ul>
      </div>
    </div>

    <div class="security">
      <strong>SECURITY NOTICE:</strong> This is an official communication from the Visaintel Risk Intelligence Platform. The determination above reflects our analysis of the submitted assessment. Unauthorized duplication or distribution may be subject to applicable policies.
    </div>

    <div class="footer">
      © ${new Date().getFullYear()} Visaintel Risk Intelligence Platform
    </div>
  </div>
</body>
</html>`;
}

function escapeHtml(s: string): string {
  return s
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/**
 * Build demo/sample email data for preview when no outcome is logged.
 * Uses case intake data if available, otherwise sample values.
 * @param determination "approved" | "refused" — which sample to show
 */
export async function getDemoEmailData(
  caseId: string,
  determination: "approved" | "refused" = "approved"
): Promise<OutcomeEmailData> {
  let identity: Record<string, unknown> = {};
  let travel: Record<string, unknown> = {};
  const caseResult = await query<{ raw_json: unknown; identity: unknown; travel: unknown }>(
    `SELECT irs.raw_json, ip.identity, ip.travel
     FROM cases c
     LEFT JOIN LATERAL (SELECT raw_json FROM intake_raw_snapshots WHERE case_id = c.id ORDER BY created_at DESC LIMIT 1) irs ON true
     LEFT JOIN LATERAL (SELECT identity, travel FROM intake_processed WHERE case_id = c.id ORDER BY created_at DESC LIMIT 1) ip ON true
     WHERE c.id = $1`,
    [caseId]
  );
  if (caseResult.rows.length > 0) {
    const row = caseResult.rows[0];
    if (row.raw_json) {
      try {
        const raw = typeof row.raw_json === "string" ? JSON.parse(row.raw_json) : row.raw_json;
        identity = (raw.identity as Record<string, unknown>) || {};
        travel = (raw.travel as Record<string, unknown>) || {};
      } catch {
        /* ignore */
      }
    }
    if (Object.keys(identity).length === 0 && row.identity) {
      identity = typeof row.identity === "string" ? JSON.parse(row.identity) : (row.identity as Record<string, unknown>);
    }
    if (Object.keys(travel).length === 0 && row.travel) {
      travel = typeof row.travel === "string" ? JSON.parse(row.travel) : (row.travel as Record<string, unknown>);
    }
  }
  const givenNames = (identity.givenNames as string) || "Jonathan";
  const surnames = (identity.surnames as string) || "Miller";
  const applicantName = [givenNames, surnames].filter(Boolean).join(" ") || "Applicant";
  const email = (identity.email as string) || "applicant@example.com";
  const visaType = (travel.visaType as string) || "B2";
  const embassyLocation = (travel.embassyLocation as string) || "Abuja";
  const refNum = `VISA-${caseId.slice(0, 8).toUpperCase()}-X`;

  if (determination === "refused") {
    return {
      caseId,
      applicantEmail: email,
      applicantName,
      determination: "refused",
      visaClass: visaType || undefined,
      embassyLocation: embassyLocation || undefined,
      assessmentSummary:
        "Upon comprehensive review of the provided documentation, our assessment has identified factors that may affect the outcome of your application. Common concerns include insufficient proof of ties to your home country, gaps in financial documentation, or inconsistencies in travel history. We recommend addressing these areas before reapplying.",
      strategicRecommendations: [
        "Review the refusal reasons and gather additional supporting documents before reapplying.",
        "Consider consulting an immigration advisor if you need guidance on strengthening your application.",
        "Allow sufficient time before reapplying to address any gaps in your documentation.",
      ],
      dateOfIssue: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
      referenceNumber: refNum,
    };
  }

  return {
    caseId,
    applicantEmail: email,
    applicantName,
    determination: "approved",
    visaClass: visaType || undefined,
    embassyLocation: embassyLocation || undefined,
    assessmentSummary:
      "Upon comprehensive review of the provided documentation, including financial disclosures and corporate structure, our assessment has determined that the applicant meets all requirements for the requested visa classification. The application demonstrates significant alignment with national economic interests and trade compliance standards. No administrative barriers to issuance were identified during the final review process.",
    strategicRecommendations: [
      "Book your visa interview at the embassy or consulate as soon as possible — appointments can fill quickly.",
      "Bring original copies of all supporting documents (bank statements, employment letter, invitation letters) to your appointment.",
      "Ensure your passport is valid for at least 6 months beyond your intended travel dates.",
    ],
    dateOfIssue: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
    referenceNumber: refNum,
  };
}

/**
 * Build outcome email data for a case that has an outcome logged.
 * Returns null if case has no outcome or no applicant email.
 */
export async function getOutcomeEmailData(caseId: string): Promise<OutcomeEmailData | null> {
  const outcomeResult = await query<{ embassy_decision: string }>(
    `SELECT embassy_decision FROM outcome_logs WHERE case_id = $1 ORDER BY id DESC LIMIT 1`,
    [caseId]
  );
  if (outcomeResult.rows.length === 0) return null;
  const decision = outcomeResult.rows[0].embassy_decision.toLowerCase();
  if (decision !== "approved" && decision !== "refused") return null;

  const caseResult = await query<{ raw_json: unknown; identity: unknown; travel: unknown }>(
    `SELECT irs.raw_json, ip.identity, ip.travel
     FROM cases c
     LEFT JOIN LATERAL (SELECT raw_json FROM intake_raw_snapshots WHERE case_id = c.id ORDER BY created_at DESC LIMIT 1) irs ON true
     LEFT JOIN LATERAL (SELECT identity, travel FROM intake_processed WHERE case_id = c.id ORDER BY created_at DESC LIMIT 1) ip ON true
     WHERE c.id = $1`,
    [caseId]
  );
  if (caseResult.rows.length === 0) return null;
  const row = caseResult.rows[0];
  let identity: Record<string, unknown> = {};
  let travel: Record<string, unknown> = {};
  if (row.raw_json) {
    try {
      const raw = typeof row.raw_json === "string" ? JSON.parse(row.raw_json) : row.raw_json;
      identity = (raw.identity as Record<string, unknown>) || {};
      travel = (raw.travel as Record<string, unknown>) || {};
    } catch {
      /* ignore */
    }
  }
  if (Object.keys(identity).length === 0 && row.identity) {
    identity = typeof row.identity === "string" ? JSON.parse(row.identity) : (row.identity as Record<string, unknown>);
  }
  if (Object.keys(travel).length === 0 && row.travel) {
    travel = typeof row.travel === "string" ? JSON.parse(row.travel) : (row.travel as Record<string, unknown>);
  }
  const email = identity.email as string | undefined;
  if (!email || !String(email).includes("@")) return null;
  const givenNames = (identity.givenNames as string) || "";
  const surnames = (identity.surnames as string) || "";
  const applicantName = [givenNames, surnames].filter(Boolean).join(" ") || "Applicant";
  const visaType = (travel.visaType as string) || "";
  const embassyLocation = (travel.embassyLocation as string) || "";
  const advisory = await getAdvisory(caseId);
  const strengths = advisory?.strengths ?? [];
  const weaknesses = advisory?.weaknesses ?? [];
  const recs = advisory?.strategic_recommendations ?? [];
  const determination = decision as "approved" | "refused";
  const assessmentParts: string[] = [];
  if (determination === "approved") {
    assessmentParts.push(
      `Upon comprehensive review of the provided documentation, our assessment has determined that the applicant meets the requirements for the requested visa classification.`
    );
    if (strengths.length > 0) {
      assessmentParts.push(`Key strengths identified: ${strengths.slice(0, 3).join("; ")}.`);
    }
  } else {
    assessmentParts.push(
      `Upon comprehensive review of the provided documentation, our assessment has identified factors that may affect the outcome.`
    );
    if (weaknesses.length > 0) {
      assessmentParts.push(`Areas of concern: ${weaknesses.slice(0, 3).join("; ")}.`);
    }
  }
  if (recs.length === 0) {
    recs.push(
      ...(determination === "approved"
        ? [
            "Book your visa interview at the embassy or consulate as soon as possible — appointments can fill quickly.",
            "Bring original copies of all supporting documents (bank statements, employment letter, invitation letters) to your appointment.",
            "Ensure your passport is valid for at least 6 months beyond your intended travel dates.",
          ]
        : [
            "Review the refusal reasons and gather additional supporting documents before reapplying.",
            "Consider consulting an immigration advisor if you need guidance on strengthening your application.",
            "Allow sufficient time before reapplying to address any gaps in your documentation.",
          ])
    );
  }
  const refNum = `VISA-${caseId.slice(0, 8).toUpperCase()}-X`;
  return {
    caseId,
    applicantEmail: email,
    applicantName,
    determination,
    visaClass: visaType || undefined,
    embassyLocation: embassyLocation || undefined,
    assessmentSummary: assessmentParts.join(" "),
    strategicRecommendations: recs,
    dateOfIssue: new Date().toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric" }),
    referenceNumber: refNum,
  };
}

/**
 * Send outcome summary email to the applicant.
 * Called after outcome is logged. Fails silently if SMTP not configured.
 */
export async function sendOutcomeSummary(data: OutcomeEmailData): Promise<{ sent: boolean; error?: string }> {
  const config = await getSmtpConfig();
  if (!config) {
    return { sent: false, error: "SMTP not configured" };
  }
  if (!data.applicantEmail || !data.applicantEmail.includes("@")) {
    return { sent: false, error: "No valid applicant email" };
  }

  try {
    const nodemailer = await import("nodemailer");
    const transporter = nodemailer.default.createTransport({
      host: config.host,
      port: config.port,
      secure: config.secure,
      auth: config.user && config.pass ? { user: config.user, pass: config.pass } : undefined,
    } as nodemailer.TransportOptions);

    const html = buildEmailHtml(data);
    await transporter.sendMail({
      from: `"${config.fromName}" <${config.from}>`,
      to: data.applicantEmail,
      subject: `Assessment Notification — ${data.determination.toUpperCase()} | Ref: ${data.referenceNumber}`,
      html,
      text: `Assessment Notification\n\nRef: ${data.referenceNumber}\n\nDETERMINATION: ${data.determination.toUpperCase()}\n\n${data.assessmentSummary}\n\nStrategic Recommendations:\n${data.strategicRecommendations.map((r) => `• ${r}`).join("\n")}`,
    });
    return { sent: true };
  } catch (err) {
    const msg = err instanceof Error ? err.message : String(err);
    return { sent: false, error: msg };
  }
}
