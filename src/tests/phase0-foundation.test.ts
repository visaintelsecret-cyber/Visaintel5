import { describe, it, expect } from "vitest";
import { config } from "../config.js";

describe("Phase 0: Foundation", () => {
  it("config loads with required keys", () => {
    expect(config.port).toBeGreaterThan(0);
    expect(config.databaseUrl).toContain("postgres");
    expect(config.nodeEnv).toBeDefined();
    expect(config.jwt.secret).toBeDefined();
    expect(config.rateLimit.max).toBeGreaterThan(0);
  });

  it("database SSL config exists", () => {
    expect(typeof config.databaseSsl).toBe("boolean");
  });
});
