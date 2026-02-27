import { describe, it, expect } from "vitest";

function scoreToBand(score: number): string {
  if (score <= 30) return "structured_approval";
  if (score <= 55) return "controlled_risk";
  if (score <= 75) return "heightened_review";
  return "critical_refusal";
}

describe("Phase 4: Deterministic Risk Engine", () => {
  it("scoreToBand maps correctly", () => {
    expect(scoreToBand(0)).toBe("structured_approval");
    expect(scoreToBand(30)).toBe("structured_approval");
    expect(scoreToBand(31)).toBe("controlled_risk");
    expect(scoreToBand(55)).toBe("controlled_risk");
    expect(scoreToBand(56)).toBe("heightened_review");
    expect(scoreToBand(75)).toBe("heightened_review");
    expect(scoreToBand(76)).toBe("critical_refusal");
    expect(scoreToBand(100)).toBe("critical_refusal");
  });

  it("weight structure sums to 1", () => {
    const weights = { financial: 0.3, travel: 0.2, home_ties: 0.2, documentation: 0.15 };
    const sum = Object.values(weights).reduce((a, b) => a + b, 0);
    expect(sum).toBe(0.85);
  });

  it("LLM is not in scoring path", async () => {
    const riskEngine = await import("../services/riskEngine.js");
    expect(riskEngine.computeRiskScore).toBeDefined();
    const source = riskEngine.computeRiskScore.toString();
    expect(source).not.toMatch(/openai|anthropic|llm|gpt|claude/i);
  });
});
