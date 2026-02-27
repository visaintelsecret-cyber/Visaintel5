/**
 * AI-generated summary and alternate visa types, countries, and opportunities
 * that match the application profile — aside from the customer's chosen option.
 */

import { query } from "../db/index.js";
import { getFirstDecryptedKey } from "./apiKey.js";

export interface VisaAlternative {
  visaType: string;
  country: string;
  reason: string;
  matchScore?: number;
}

export interface CountryAlternative {
  country: string;
  suggestedVisaType: string;
  reason: string;
  matchScore?: number;
}

export interface OpportunityAlternative {
  name: string;
  type: string;
  reason: string;
}

export interface AIAlternativesOutput {
  summary: string;
  customerChoice: {
    visaType: string;
    country: string;
    embassyLocation?: string;
  };
  alternateVisaTypes: VisaAlternative[];
  alternateCountries: CountryAlternative[];
  opportunities: OpportunityAlternative[];
}

function extractFromIntake(intake: Record<string, unknown>): {
  visaType: string;
  country: string;
  embassyLocation: string;
  nationality: string;
  income: number;
  employmentType: string;
  tripPurpose: string;
} {
  const travel = (intake.travel as Record<string, unknown>) ?? intake;
  const identity = (intake.identity as Record<string, unknown>) ?? intake;
  const financial = (intake.financial as Record<string, unknown>) ?? intake;
  return {
    visaType: (travel.visaType as string) ?? (intake.visaType as string) ?? "—",
    country: (travel.destinationCountry as string) ?? (intake.destinationCountry as string) ?? "—",
    embassyLocation: (travel.embassyLocation as string) ?? (intake.embassyLocation as string) ?? "—",
    nationality: (identity.nationality as string) ?? (intake.nationality as string) ?? "—",
    income: Number((financial.income as number) ?? intake.income ?? 0),
    employmentType: (financial.employmentType as string) ?? (intake.employmentType as string) ?? "—",
    tripPurpose: (travel.tripPurpose as string) ?? (intake.tripPurpose as string) ?? "—",
  };
}

function generateMockAlternatives(profile: ReturnType<typeof extractFromIntake>): AIAlternativesOutput {
  const chosen = profile.visaType + " → " + profile.country;
  const isUS = /united states|usa|us\b/i.test(profile.country);
  const isUK = /united kingdom|uk\b|britain/i.test(profile.country);
  const isCanada = /canada/i.test(profile.country);
  const isSchengen = /germany|france|spain|italy|netherlands|schengen/i.test(profile.country);

  const alternateVisaTypes: VisaAlternative[] = [];
  const alternateCountries: CountryAlternative[] = [];
  const opportunities: OpportunityAlternative[] = [];

  // Alternate visa types (same or different country)
  if (profile.visaType?.toUpperCase().includes("B") || profile.tripPurpose?.toLowerCase().includes("tourism")) {
    alternateVisaTypes.push(
      { visaType: "Schengen C (Tourism)", country: "France/Germany", reason: "Strong travel history and financial profile support short-stay Schengen. Lower refusal rates for established travelers.", matchScore: 88 },
      { visaType: "UK Standard Visitor", country: "United Kingdom", reason: "Profile aligns with UK visitor requirements. Good employment tenure and home ties.", matchScore: 85 }
    );
  }
  if (profile.visaType?.toUpperCase().includes("H") || profile.employmentType?.toLowerCase().includes("employ")) {
    alternateVisaTypes.push(
      { visaType: "UK Skilled Worker", country: "United Kingdom", reason: "Tech/ professional profile may qualify for UK points-based route. Sponsorship required.", matchScore: 82 },
      { visaType: "Canada Express Entry (FSW)", country: "Canada", reason: "Strong financial and employment profile. Age and education factors apply.", matchScore: 78 }
    );
  }
  if (profile.visaType?.toUpperCase().includes("F") || profile.tripPurpose?.toLowerCase().includes("study")) {
    alternateVisaTypes.push(
      { visaType: "UK Student (Tier 4)", country: "United Kingdom", reason: "UK student visa has competitive approval rates for qualified applicants.", matchScore: 80 },
      { visaType: "Australia Student (Subclass 500)", country: "Australia", reason: "Australian student pathway offers post-study work rights.", matchScore: 76 }
    );
  }

  // Alternate countries
  if (!isUK) {
    alternateCountries.push({
      country: "United Kingdom",
      suggestedVisaType: profile.visaType || "Standard Visitor",
      reason: "UK consular posts show stable approval rates. Strong documentation profile supports application.",
      matchScore: 84,
    });
  }
  if (!isCanada) {
    alternateCountries.push({
      country: "Canada",
      suggestedVisaType: "Visitor (TRV) or Study Permit",
      reason: "IRCC processing times improved. Profile demonstrates ties and financial capacity.",
      matchScore: 81,
    });
  }
  if (!isSchengen) {
    alternateCountries.push({
      country: "Germany / Schengen",
      suggestedVisaType: "Schengen C (Short Stay)",
      reason: "Schengen zone offers single application for multiple countries. Good for business or tourism.",
      matchScore: 79,
    });
  }
  if (!isUS) {
    alternateCountries.push({
      country: "United States",
      suggestedVisaType: profile.visaType || "B1/B2",
      reason: "US visa requires strong ties. Consider if profile includes prior US travel or business links.",
      matchScore: 72,
    });
  }

  // Opportunities
  if (profile.income > 200000) {
    opportunities.push({
      name: "Investor/Entrepreneur Pathway",
      type: "Alternative Route",
      reason: "Income level may support investor visa options (e.g. UK Innovator, Canada Start-up) if business plans align.",
    });
  }
  opportunities.push({
    name: "Multi-destination Strategy",
    type: "Tactical",
    reason: "Applying to a secondary destination (e.g. UK if primary is US) can provide backup and demonstrate global mobility.",
  });
  if (profile.employmentType?.toLowerCase().includes("employ")) {
    opportunities.push({
      name: "Employer-sponsored Route",
      type: "Visa Strategy",
      reason: "Current employer may sponsor work visa in target country. L-1, ICT, or equivalent if company has presence.",
    });
  }

  const summary =
    `Applicant profile: ${profile.nationality} national, ${profile.employmentType}, targeting ${chosen}. ` +
    `Financial indicators and home ties support visa eligibility. ` +
    `${alternateVisaTypes.length} alternate visa types and ${alternateCountries.length} alternate countries identified based on profile match.`;

  return {
    summary,
    customerChoice: {
      visaType: profile.visaType || "—",
      country: profile.country || "—",
      embassyLocation: profile.embassyLocation || undefined,
    },
    alternateVisaTypes: alternateVisaTypes.slice(0, 5),
    alternateCountries: alternateCountries.slice(0, 5),
    opportunities: opportunities.slice(0, 4),
  };
}

async function fetchOpenAIAlternatives(
  intake: Record<string, unknown>,
  profile: ReturnType<typeof extractFromIntake>
): Promise<AIAlternativesOutput | null> {
  const apiKey = await getFirstDecryptedKey("openai");
  if (!apiKey?.trim()) return null;

  const prompt = `You are an immigration strategy analyst. Given this applicant's intake summary, provide:
1. A 2-3 sentence AI summary of the application profile.
2. The customer's chosen visa type and country (from intake).
3. Up to 5 alternate visa types (with country and reason) that could match this profile — EXCLUDING the customer's exact choice.
4. Up to 5 alternate countries (with suggested visa type and reason) — EXCLUDING the customer's chosen country.
5. Up to 4 strategic opportunities (name, type, reason) that match the application.

Intake summary: Visa=${profile.visaType}, Country=${profile.country}, Nationality=${profile.nationality}, Employment=${profile.employmentType}, Purpose=${profile.tripPurpose}, Income tier=${profile.income > 500000 ? "High" : profile.income > 150000 ? "Mid" : "Standard"}.

Respond with valid JSON only (no markdown):
{
  "summary": "string",
  "customerChoice": { "visaType": "string", "country": "string", "embassyLocation": "string" },
  "alternateVisaTypes": [{"visaType":"string","country":"string","reason":"string","matchScore":number}],
  "alternateCountries": [{"country":"string","suggestedVisaType":"string","reason":"string","matchScore":number}],
  "opportunities": [{"name":"string","type":"string","reason":"string"}]
}`;

  try {
    const res = await fetch("https://api.openai.com/v1/chat/completions", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Authorization: `Bearer ${apiKey}`,
      },
      body: JSON.stringify({
        model: "gpt-4o",
        messages: [{ role: "user", content: prompt }],
        temperature: 0.3,
        max_tokens: 1200,
      }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { choices?: Array<{ message?: { content?: string } }> };
    const content = data.choices?.[0]?.message?.content;
    if (!content) return null;
    const start = content.indexOf("{");
    const end = content.lastIndexOf("}") + 1;
    if (start < 0 || end <= start) return null;
    const parsed = JSON.parse(content.slice(start, end)) as AIAlternativesOutput;
    if (parsed.summary && parsed.customerChoice && Array.isArray(parsed.alternateVisaTypes)) {
      return parsed;
    }
    return null;
  } catch {
    return null;
  }
}

export async function getAIAlternatives(caseId: string): Promise<AIAlternativesOutput> {
  const result = await query<{ raw_json: string }>(
    `SELECT raw_json FROM intake_raw_snapshots WHERE case_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [caseId]
  );
  if (result.rows.length === 0) {
    throw new Error("No intake data for case");
  }
  const raw = result.rows[0].raw_json;
  const intake = (typeof raw === "string" ? JSON.parse(raw) : raw) as Record<string, unknown>;
  const profile = extractFromIntake(intake);

  const aiResult = await fetchOpenAIAlternatives(intake, profile);
  if (aiResult) return aiResult;

  return generateMockAlternatives(profile);
}
