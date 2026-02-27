import { describe, it, expect } from "vitest";

describe("Phase 0: Foundation", () => {
  it("config loads", async () => {
    const { config } = await import("../config.js");
    expect(config.port).toBeGreaterThan(0);
    expect(config.databaseUrl).toContain("postgres");
  });
});
