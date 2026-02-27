import { query } from "../db/index.js";

const EMBEDDING_DIM = 10;

function buildEmbedding(data: {
  financial: Record<string, unknown>;
  travel: Record<string, unknown>;
  homeTies: Record<string, unknown>;
  documents: Record<string, unknown>;
}): number[] {
  const income = Math.min(100, Math.log10(Number(data.financial.income) || 1 + 1) * 20);
  const balance = Math.min(100, Math.log10(Number(data.financial.balance) || 1 + 1) * 15);
  const travelCount = Math.min(10, Array.isArray(data.travel.travel_history) ? data.travel.travel_history.length : 0);
  const refusalCount = Math.min(5, Number(data.travel.refusal_count) || 0);
  const tenureYears = Math.min(20, Number(data.homeTies.employment_tenure_years) || 0);
  const hasProperty = data.homeTies.property_ownership === true || data.homeTies.property_ownership === "yes" ? 1 : 0;
  const docCount = [data.documents.passport_uploaded, data.documents.bank_statement_uploaded].filter(Boolean).length;
  const depositSpike = data.financial.deposit_spike_detected === true ? 1 : 0;
  const sponsorVerified = data.financial.sponsor_verified === true ? 1 : 0;

  return [
    income,
    balance,
    travelCount * 10,
    refusalCount * 20,
    tenureYears * 5,
    hasProperty * 50,
    docCount * 50,
    depositSpike * 100,
    sponsorVerified * 50,
    (Number(data.financial.bank_statement_months) || 0) / 6 * 50,
  ];
}

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : Math.max(0, Math.min(1, dot / denom));
}

export async function computeCaseEmbedding(caseId: string): Promise<number[]> {
  const result = await query<{ identity: string; travel: string; financial: string; home_ties: string; documents: string }>(
    `SELECT identity, travel, financial, home_ties, documents
     FROM intake_processed WHERE case_id = $1 ORDER BY created_at DESC LIMIT 1`,
    [caseId]
  );

  if (result.rows.length === 0) {
    throw new Error("No intake data for case");
  }

  const row = result.rows[0];
  const financial = (typeof row.financial === "object" && row.financial ? row.financial : {}) as Record<string, unknown>;
  const travel = (typeof row.travel === "object" && row.travel ? row.travel : {}) as Record<string, unknown>;
  const homeTies = (typeof row.home_ties === "object" && row.home_ties ? row.home_ties : {}) as Record<string, unknown>;
  const documents = (typeof row.documents === "object" && row.documents ? row.documents : {}) as Record<string, unknown>;

  const embedding = buildEmbedding({ financial, travel, homeTies, documents });

  const existing = await query(`SELECT id FROM case_embeddings WHERE case_id = $1`, [caseId]);
  if (existing.rows.length > 0) {
    await query(`UPDATE case_embeddings SET embedding = $1 WHERE case_id = $2`, [
      JSON.stringify(embedding),
      caseId,
    ]);
  } else {
    await query(`INSERT INTO case_embeddings (case_id, embedding) VALUES ($1, $2)`, [
      caseId,
      JSON.stringify(embedding),
    ]);
  }

  return embedding;
}

export async function updateClusters(): Promise<void> {
  const outcomes = await query<{ case_id: string; embassy_decision: string }>(
    `SELECT ol.case_id, ol.embassy_decision FROM outcome_logs ol
     JOIN case_embeddings ce ON ol.case_id = ce.case_id`
  );

  const approved = outcomes.rows.filter((r) => r.embassy_decision.toLowerCase() === "approved");
  const refused = outcomes.rows.filter((r) => r.embassy_decision.toLowerCase() === "refused");

  const getEmbeddings = async (caseIds: string[]) => {
    if (caseIds.length === 0) return [];
    const result = await query<{ embedding: string }>(
      `SELECT embedding FROM case_embeddings WHERE case_id = ANY($1)`,
      [caseIds]
    );
    return result.rows.map((r) => JSON.parse(r.embedding) as number[]);
  };

  const approvedEmb = await getEmbeddings(approved.map((r) => r.case_id));
  const refusedEmb = await getEmbeddings(refused.map((r) => r.case_id));

  const centroid = (embeddings: number[][]): number[] => {
    if (embeddings.length === 0) return new Array(EMBEDDING_DIM).fill(0);
    const dim = embeddings[0].length;
    const c = new Array(dim).fill(0);
    for (const e of embeddings) {
      for (let i = 0; i < dim; i++) c[i] += e[i];
    }
    for (let i = 0; i < dim; i++) c[i] /= embeddings.length;
    return c;
  };

  const approvedCentroid = centroid(approvedEmb);
  const refusedCentroid = centroid(refusedEmb);

  await query(
    `INSERT INTO similarity_clusters (cluster_type, centroid, case_count, updated_at)
     VALUES ('approved', $1, $2, now())
     ON CONFLICT (cluster_type) DO UPDATE SET centroid = EXCLUDED.centroid, case_count = EXCLUDED.case_count, updated_at = now()`,
    [JSON.stringify(approvedCentroid), approvedEmb.length]
  );
  await query(
    `INSERT INTO similarity_clusters (cluster_type, centroid, case_count, updated_at)
     VALUES ('refused', $1, $2, now())
     ON CONFLICT (cluster_type) DO UPDATE SET centroid = EXCLUDED.centroid, case_count = EXCLUDED.case_count, updated_at = now()`,
    [JSON.stringify(refusedCentroid), refusedEmb.length]
  );
}

export interface SimilarityResult {
  similarityToApproved: number;
  similarityToRefused: number;
  clusterAlignment: "approved" | "refused" | "neutral";
  patternInsight: string;
  advisoryOnly: true;
}

export async function getSimilarity(caseId: string): Promise<SimilarityResult> {
  await computeCaseEmbedding(caseId);

  const embResult = await query<{ embedding: string }>(
    `SELECT embedding FROM case_embeddings WHERE case_id = $1`,
    [caseId]
  );
  if (embResult.rows.length === 0) {
    return {
      similarityToApproved: 0,
      similarityToRefused: 0,
      clusterAlignment: "neutral",
      patternInsight: "Insufficient data for similarity analysis.",
      advisoryOnly: true,
    };
  }

  const embedding = JSON.parse(embResult.rows[0].embedding) as number[];

  const clusters = await query<{ cluster_type: string; centroid: string; case_count: number }>(
    `SELECT cluster_type, centroid, case_count FROM similarity_clusters`
  );

  let approvedSim = 0;
  let refusedSim = 0;

  for (const c of clusters.rows) {
    const centroid = JSON.parse(c.centroid) as number[];
    const sim = cosineSimilarity(embedding, centroid);
    if (c.cluster_type === "approved") approvedSim = sim;
    else if (c.cluster_type === "refused") refusedSim = sim;
  }

  const diff = approvedSim - refusedSim;
  let clusterAlignment: "approved" | "refused" | "neutral" = "neutral";
  if (diff > 0.1) clusterAlignment = "approved";
  else if (diff < -0.1) clusterAlignment = "refused";

  let patternInsight = "Historical pattern comparison requires outcome-logged cases.";
  if (clusters.rows.length >= 2) {
    const approvedCount = clusters.rows.find((r) => r.cluster_type === "approved")?.case_count ?? 0;
    const refusedCount = clusters.rows.find((r) => r.cluster_type === "refused")?.case_count ?? 0;
    if (approvedCount > 0 || refusedCount > 0) {
      patternInsight = clusterAlignment === "approved"
        ? `Case profile aligns more with historically approved cases (${Math.round(approvedSim * 100)}% similarity).`
        : clusterAlignment === "refused"
          ? `Case profile aligns more with historically refused cases (${Math.round(refusedSim * 100)}% similarity). Consider strengthening application.`
          : "Case profile is neutral between approved and refused clusters.";
    }
  }

  return {
    similarityToApproved: Math.round(approvedSim * 100) / 100,
    similarityToRefused: Math.round(refusedSim * 100) / 100,
    clusterAlignment,
    patternInsight,
    advisoryOnly: true,
  };
}
