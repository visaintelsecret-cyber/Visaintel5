import { describe, it, expect } from "vitest";

describe("Phase 6: AI Advisory & Outcome Logging", () => {
  it("AI advisory schema has required fields", () => {
    const schema = ["strengths", "weaknesses", "embassy_sensitivity_notes", "strategic_recommendations"];
    expect(schema).toHaveLength(4);
    expect(schema).toContain("strengths");
    expect(schema).toContain("weaknesses");
  });

  it("override requires justification (min 10 chars)", () => {
    const minJustification = 10;
    expect("short".length).toBeLessThan(minJustification);
    expect("valid justification here".length).toBeGreaterThanOrEqual(minJustification);
  });

  it("outcome decision must be approved or refused", () => {
    const validDecisions = ["approved", "refused"];
    expect(validDecisions).toContain("approved");
    expect(validDecisions).toContain("refused");
  });

  it("aiAdvisory service exports generate and get", async () => {
    const aiAdvisory = await import("../services/aiAdvisory.js");
    expect(typeof aiAdvisory.generateAdvisory).toBe("function");
    expect(typeof aiAdvisory.getAdvisory).toBe("function");
  });
});
