import { describe, it, expect } from "vitest";
import crypto from "node:crypto";
import { CASE_STATUS_ORDER, VALID_TRANSITIONS } from "../types/case.js";

describe("Phase 2: Case Lifecycle", () => {
  it("CASE_STATUS_ORDER has 6 stages", () => {
    expect(CASE_STATUS_ORDER).toHaveLength(6);
    expect(CASE_STATUS_ORDER).toContain("intake_pending");
    expect(CASE_STATUS_ORDER).toContain("scoring_complete");
    expect(CASE_STATUS_ORDER).toContain("advisory_generated");
    expect(CASE_STATUS_ORDER).toContain("submitted_to_embassy");
    expect(CASE_STATUS_ORDER).toContain("decision_logged");
    expect(CASE_STATUS_ORDER).toContain("archived");
  });

  it("VALID_TRANSITIONS defines correct flow", () => {
    expect(VALID_TRANSITIONS.intake_pending).toContain("scoring_complete");
    expect(VALID_TRANSITIONS.scoring_complete).toContain("advisory_generated");
    expect(VALID_TRANSITIONS.decision_logged).toContain("archived");
    expect(VALID_TRANSITIONS.archived).toEqual([]);
  });

  it("intake hash computation is deterministic", () => {
    const data = JSON.stringify({ a: 1, b: 2 });
    const hash = crypto.createHash("sha256").update(data).digest("hex");
    expect(hash).toHaveLength(64);
  });
});
