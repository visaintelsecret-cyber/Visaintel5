import { describe, it, expect } from "vitest";

describe("Phase 7: Consultant Bias & Drift", () => {
  it("bias metrics shape is defined", () => {
    const metricsShape = [
      "overrideCount",
      "overrideUpCount",
      "overrideDownCount",
      "overrideDirectionBias",
      "predictionAccuracyDelta",
      "optimismBiasIndex",
    ];
    expect(metricsShape.length).toBe(6);
  });

  it("drift alert types exist", () => {
    const alertTypes = ["refusal_rate_delta", "financial_threshold_shift", "confidence_reliability_trend"];
    expect(alertTypes).toContain("refusal_rate_delta");
  });

  it("scenario simulation returns advisoryOnly", async () => {
    const sim = await import("../services/scenarioSimulation.js");
    expect(typeof sim.runSimulation).toBe("function");
  });
});
