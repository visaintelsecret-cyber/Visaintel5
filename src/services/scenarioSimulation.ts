import { query } from "../db/index.js";

interface SubScores {
  financial: number;
  travel: number;
  home_ties: number;
  documentation: number;
}

function subScoreFinancial(data: Record<string, unknown>): number {
  const income = Number(data.income) || 0;
  const balance = Number(data.balance) || 0;
  const months = Number(data.bank_statement_months) || 0;
  if (income <= 0 || balance <= 0) return 30;
  const ratio = balance / (income * (months / 6 || 1));
  if (ratio >= 3) return 100;
  if (ratio >= 1) return 70 + (ratio - 1) * 15;
  return Math.max(0, Math.min(100, ratio * 70));
}

function subScoreTravel(data: Record<string, unknown>): number {
  const history = data.travel_history as Array<unknown>;
  const visaHistory = data.visa_history as Array<unknown>;
  const refusals = Number(data.refusal_count) || 0;
  const overstays = Number(data.overstay_count) || 0;
  let score = 70;
  if (Array.isArray(history) && history.length > 0) score += 15;
  if (Array.isArray(visaHistory) && visaHistory.length > 0) score += 15;
  score -= refusals * 20;
  score -= overstays * 30;
  return Math.max(0, Math.min(100, score));
}

function subScoreHomeTies(data: Record<string, unknown>): number {
  const tenureYears = Number(data.employment_tenure_years) || 0;
  const hasProperty = data.property_ownership === true || data.property_ownership === "yes";
  const familyCount = Number(data.dependent_count) || 0;
  let score = 50;
  if (tenureYears >= 5) score += 25;
  else if (tenureYears >= 2) score += 15;
  if (hasProperty) score += 15;
  if (familyCount > 0) score += 10;
  return Math.max(0, Math.min(100, score));
}

function subScoreDocumentation(data: Record<string, unknown>): number {
  const passport = data.passport_uploaded === true || (typeof data.passport_uploaded === "string" && data.passport_uploaded.length > 0);
  const bank = data.bank_statement_uploaded === true || (typeof data.bank_statement_uploaded === "string" && data.bank_statement_uploaded.length > 0);
  let score = 0;
  if (passport) score += 50;
  if (bank) score += 50;
  return score;
}

function scoreToBand(score: number): string {
  if (score <= 30) return "structured_approval";
  if (score <= 55) return "controlled_risk";
  if (score <= 75) return "heightened_review";
  return "critical_refusal";
}

export interface SimulateInput {
  financial?: Partial<Record<string, unknown>>;
  travel?: Partial<Record<string, unknown>>;
  home_ties?: Partial<Record<string, unknown>>;
  documents?: Partial<Record<string, unknown>>;
  embassyMultiplier?: number;
}

export interface SimulateResult {
  currentScore: number;
  projectedScore: number;
  delta: number;
  currentBand: string;
  projectedBand: string;
  embassyMultiplier: number;
  advisoryOnly: true;
}

export async function runSimulation(
  caseId: string,
  input: SimulateInput
): Promise<SimulateResult> {
  const intakeResult = await query<{ identity: string; travel: string; financial: string; home_ties: string; documents: string }>(
    `SELECT identity, travel, financial, home_ties, documents
     FROM intake_processed WHERE case_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [caseId]
  );

  if (intakeResult.rows.length === 0) {
    throw new Error("No intake data for case");
  }

  const row = intakeResult.rows[0];
  const financial = { ...(typeof row.financial === "object" && row.financial ? row.financial : {}), ...input.financial } as Record<string, unknown>;
  const travel = { ...(typeof row.travel === "object" && row.travel ? row.travel : {}), ...input.travel } as Record<string, unknown>;
  const homeTies = { ...(typeof row.home_ties === "object" && row.home_ties ? row.home_ties : {}), ...input.home_ties } as Record<string, unknown>;
  const documents = { ...(typeof row.documents === "object" && row.documents ? row.documents : {}), ...input.documents } as Record<string, unknown>;

  const subScores: SubScores = {
    financial: subScoreFinancial(financial),
    travel: subScoreTravel(travel),
    home_ties: subScoreHomeTies(homeTies),
    documentation: subScoreDocumentation(documents),
  };

  const weights = { financial: 0.3, travel: 0.2, home_ties: 0.2, documentation: 0.15 };
  const baseScore =
    subScores.financial * weights.financial +
    subScores.travel * weights.travel +
    subScores.home_ties * weights.home_ties +
    subScores.documentation * weights.documentation;

  const embassyMultiplier = input.embassyMultiplier ?? 1;
  const projectedScore = Math.max(0, Math.min(100, baseScore * embassyMultiplier));

  const scoreResult = await query<{ risk_score: string; risk_band: string; embassy_multiplier: string }>(
    `SELECT risk_score, risk_band, embassy_multiplier FROM case_scores WHERE case_id = $1`,
    [caseId]
  );

  const currentScore = scoreResult.rows.length > 0
    ? Number(scoreResult.rows[0].risk_score) * Number(scoreResult.rows[0].embassy_multiplier)
    : baseScore;
  const currentBand = scoreResult.rows.length > 0 ? scoreResult.rows[0].risk_band : scoreToBand(baseScore);

  return {
    currentScore: Math.round(currentScore * 100) / 100,
    projectedScore: Math.round(projectedScore * 100) / 100,
    delta: Math.round((projectedScore - currentScore) * 100) / 100,
    currentBand,
    projectedBand: scoreToBand(projectedScore),
    embassyMultiplier,
    advisoryOnly: true,
  };
}
