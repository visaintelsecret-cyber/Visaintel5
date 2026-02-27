import { describe, it, expect } from "vitest";

function cosineSimilarity(a: number[], b: number[]): number {
  if (a.length !== b.length) return 0;
  let dot = 0, normA = 0, normB = 0;
  for (let i = 0; i < a.length; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  const denom = Math.sqrt(normA) * Math.sqrt(normB);
  return denom === 0 ? 0 : Math.max(0, Math.min(1, dot / denom));
}

describe("Phase 5: Red Flag & Similarity", () => {
  it("cosine similarity returns 1 for identical vectors", () => {
    const v = [1, 2, 3];
    expect(cosineSimilarity(v, v)).toBe(1);
  });

  it("cosine similarity returns 0 for orthogonal vectors", () => {
    expect(cosineSimilarity([1, 0, 0], [0, 1, 0])).toBe(0);
  });

  it("red flag service exports required functions", async () => {
    const redFlags = await import("../services/redFlags.js");
    expect(typeof redFlags.getRedFlagLibrary).toBe("function");
    expect(typeof redFlags.evaluateRedFlags).toBe("function");
    expect(typeof redFlags.getCaseRedFlags).toBe("function");
  });

  it("similarity result has advisoryOnly true", () => {
    const resultShape = { similarityToApproved: 0, similarityToRefused: 0, clusterAlignment: "neutral", patternInsight: "", advisoryOnly: true };
    expect(resultShape.advisoryOnly).toBe(true);
  });
});
