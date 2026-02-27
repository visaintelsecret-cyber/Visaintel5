#!/usr/bin/env node
/**
 * Seed a complete sample assessment for testing all pages:
 * - Dashboard (Real-Time Application Queues)
 * - Executive Risk Report
 * - Access Control / Access Cust / Assessment Cust
 *
 * Usage: node scripts/seed-sample-assessment.js
 */

require("dotenv").config();
const crypto = require("crypto");
const { Pool } = require("pg");

const pool = new Pool({ connectionString: process.env.DATABASE_URL });

function hashToken(token) {
  return crypto.createHash("sha256").update(token).digest("hex");
}

const SAMPLE_INTAKE = {
  identity: {
    surnames: "Miller",
    givenNames: "Jonathan",
    fullNameAlt: "",
    telecodeName: "",
    alias: "",
    sex: "Male",
    dob: "1985-03-15",
    placeOfBirth: "Lagos",
    countryOfBirth: "Nigeria",
    nationality: "Nigerian",
    secondaryCitizenship: "",
    nationalId: "",
    maritalStatus: "Married",
    homeAddress: "12 Victoria Island, Lagos, Nigeria",
    phonePrimary: "+234 801 234 5678",
    phoneSecondary: "",
    phoneWork: "+234 802 345 6789",
    email: "jonathan.miller@example.com",
    passportType: "Regular",
    docNumber: "A12345678",
    passportBookNumber: "",
    issuingCountry: "Nigeria",
    passportIssuePlace: "Lagos",
    dateOfIssue: "2020-01-10",
    expiryDate: "2030-01-09",
  },
  travel: {
    destinationCountry: "United States",
    visaType: "B2",
    embassyLocation: "Abuja",
    residenceState: "Lagos",
    tripPurpose: "Tourism",
    specificPlans: "Family visit and sightseeing",
    arrivalDate: "2025-06-15",
    lengthOfStay: 14,
    stayAddress: "Hilton Hotel, New York",
    tripPayer: "Self",
    contactName: "Jane Miller",
    contactOrg: "Family",
    contactRelationship: "Spouse",
    contactPhone: "+1 555 123 4567",
    contactAddress: "123 Main St, New York, NY",
    travelHistory: [
      { country: "UK", year: "2022", purpose: "Business" },
      { country: "UAE", year: "2023", purpose: "Tourism" },
    ],
    visaRefusal: "no",
    refusalExplanation: "",
  },
  financial: {
    employmentType: "Employed",
    employerName: "Tech Solutions Ltd",
    income: 450000,
    balance: 2800000,
    bank_statement_months: 6,
    employment_tenure_years: 6.5,
    property_ownership: true,
    dependent_count: 2,
  },
  home_ties: {
    spouseName: "Jane Miller",
    spouseDob: "1987-07-22",
    spouseCitizenship: "Nigerian",
    parent1Name: "Robert Miller",
    parent2Name: "Mary Miller",
    immediateRelatives: "None",
    tiesStatement: "Strong family ties. Own residential property. 6+ years with current employer.",
    tieResidential: true,
    tieEmployment: true,
    tieSpouseChildren: true,
  },
  documents: {
    proofOfFunds: true,
    employmentLetter: true,
    birthCertificate: false,
    marriageCertificate: true,
    consentLetter: false,
    parentalConsent: false,
    businessCAC: false,
    propertyAssets: true,
  },
};

const TEST_ACCESS_TOKEN = "auth_lnk_test_sample_1234567890ab";

async function main() {
  const client = await pool.connect();

  try {
    // 1. Create case
    const caseRes = await client.query(
      `INSERT INTO cases (status) VALUES ('intake_pending') RETURNING id`
    );
    const caseId = caseRes.rows[0].id;
    console.log("Created case:", caseId);

    // 2. Insert intake_raw_snapshots
    const rawStr = JSON.stringify(SAMPLE_INTAKE);
    const hash = crypto.createHash("sha256").update(rawStr).digest("hex");
    const snapRes = await client.query(
      `INSERT INTO intake_raw_snapshots (case_id, raw_json, hash)
       VALUES ($1, $2, $3)
       RETURNING id`,
      [caseId, rawStr, hash]
    );
    const snapshotId = snapRes.rows[0].id;

    // 3. Insert intake_processed
    const identity = SAMPLE_INTAKE.identity || {};
    const travel = SAMPLE_INTAKE.travel || {};
    const financial = SAMPLE_INTAKE.financial || {};
    const homeTies = SAMPLE_INTAKE.home_ties || {};
    const documents = SAMPLE_INTAKE.documents || {};

    await client.query(
      `INSERT INTO intake_processed (case_id, raw_snapshot_id, identity, travel, financial, home_ties, documents)
       VALUES ($1, $2, $3, $4, $5, $6, $7)`,
      [
        caseId,
        snapshotId,
        JSON.stringify(identity),
        JSON.stringify(travel),
        JSON.stringify(financial),
        JSON.stringify(homeTies),
        JSON.stringify(documents),
      ]
    );

    // 4. Update case to scoring_complete
    await client.query(
      `UPDATE cases SET status = 'scoring_complete', updated_at = now() WHERE id = $1`,
      [caseId]
    );

    // 5. Get model_version id
    const mvRes = await client.query(
      `SELECT id FROM model_versions WHERE version_id = 'v1.0' LIMIT 1`
    );
    const modelVersionId = mvRes.rows[0]?.id;
    if (!modelVersionId) {
      throw new Error("Model version v1.0 not found. Run migrations first.");
    }

    // 6. Insert case_scores
    const riskScore = 18; // 82% approval likelihood
    const subScores = {
      financial: 85,
      travel: 90,
      home_ties: 88,
      documentation: 75,
    };
    await client.query(
      `INSERT INTO case_scores (case_id, model_version_id, risk_score, risk_band, sub_scores, confidence_index, embassy_multiplier, embassy_adjusted_score, red_flag_deductions)
       VALUES ($1, $2, $3, 'structured_approval', $4, 'high', 1.0, $3, 0)
       ON CONFLICT (case_id) DO UPDATE SET risk_score = $3, sub_scores = $4`,
      [caseId, modelVersionId, riskScore, JSON.stringify(subScores)]
    );

    // 7. Insert case_ai_advisory
    const advisory = {
      strengths: [
        "Strong financial profile with consistent income and balance.",
        "Positive travel compliance history.",
        "Demonstrated home-country ties.",
      ],
      weaknesses: ["Ensure all required documents are uploaded and legible."],
      embassy_sensitivity_notes: ["Advisory is probabilistic. Final decision rests with embassy."],
      strategic_recommendations: [
        "Include 12-month trailing statement to demonstrate annual average stability.",
        "Proceed with standard submission.",
      ],
    };
    await client.query(
      `INSERT INTO case_ai_advisory (case_id, strengths, weaknesses, embassy_sensitivity_notes, strategic_recommendations, model_version)
       VALUES ($1, $2, $3, $4, $5, 'v1.0')
       ON CONFLICT (case_id) DO UPDATE SET strengths = $2, weaknesses = $3, embassy_sensitivity_notes = $4, strategic_recommendations = $5`,
      [
        caseId,
        JSON.stringify(advisory.strengths),
        JSON.stringify(advisory.weaknesses),
        JSON.stringify(advisory.embassy_sensitivity_notes),
        JSON.stringify(advisory.strategic_recommendations),
      ]
    );

    // 8. Insert sample red flag (optional - low impact)
    const rfCheck = await client.query(
      `SELECT id FROM red_flag_library WHERE flag_id = 'weak_travel_progression' LIMIT 1`
    );
    if (rfCheck.rows.length > 0) {
      await client.query(
        `INSERT INTO case_red_flags (case_id, flag_id, severity_weight, deduction_applied)
         VALUES ($1, 'weak_travel_progression', 10, 5)
         ON CONFLICT (case_id, flag_id) DO NOTHING`,
        [caseId]
      );
    }

    // 9. Insert sample documents metadata
    await client.query(
      `INSERT INTO documents (case_id, document_type, file_name, mime_type)
       VALUES ($1, 'proofOfFunds', 'bank_statement_6months.pdf', 'application/pdf'),
              ($1, 'employmentLetter', 'employment_letter.pdf', 'application/pdf'),
              ($1, 'marriageCertificate', 'marriage_cert.pdf', 'application/pdf')`,
      [caseId]
    );

    // 10. Create test access link for assessment flow
    const expiresAt = new Date();
    expiresAt.setHours(expiresAt.getHours() + 72);
    const tokenHash = hashToken(TEST_ACCESS_TOKEN);

    const linkCheck = await client.query(
      `SELECT id FROM access_links WHERE token_hash = $1`,
      [tokenHash]
    );
    if (linkCheck.rows.length === 0) {
      await client.query(
        `INSERT INTO access_links (token_hash, token_plain, recipient_name, access_level, permissions, expires_at)
         VALUES ($1, $2, 'Sample Test Applicant', 'Level 4 - Full Institutional', '[]', $3)`,
        [tokenHash, TEST_ACCESS_TOKEN, expiresAt]
      );
    }

    // 11. Create second intake_pending case for testing submission flow
    const case2Res = await client.query(
      `INSERT INTO cases (status) VALUES ('intake_pending') RETURNING id`
    );
    const case2Id = case2Res.rows[0].id;

    console.log("\n=== Sample assessment seeded successfully ===\n");
    console.log("Case ID (submitted, full report):", caseId);
    console.log("Case ID (intake_pending, for new submission):", case2Id);
    console.log("\nTest URLs:");
    console.log("  Dashboard:     http://localhost:3000/dashboard-staff/");
    console.log("  Full Report:   http://localhost:3000/report-case/?id=" + caseId);
    console.log("  Access Cust:   http://localhost:3000/access-cust/?token=" + TEST_ACCESS_TOKEN);
    console.log("  Assessment:    http://localhost:3000/assessment-cust/ (after validating token)");
    console.log("\nTest access token:", TEST_ACCESS_TOKEN);
    console.log("(Use this token at Access Cust to reach the assessment form)");
    console.log("\nAdmin login: admin@visaintel.local / admin123");
  } finally {
    client.release();
    await pool.end();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
