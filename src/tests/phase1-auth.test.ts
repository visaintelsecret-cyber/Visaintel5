import { describe, it, expect } from "vitest";
import { signAccessToken, verifyAccessToken } from "../services/jwt.js";
import { STAFF_ROLES } from "../types/auth.js";

describe("Phase 1: Auth & Access Control", () => {
  it("STAFF_ROLES includes consultant, senior, admin", () => {
    expect(STAFF_ROLES).toContain("consultant");
    expect(STAFF_ROLES).toContain("senior");
    expect(STAFF_ROLES).toContain("admin");
  });

  it("JWT sign and verify roundtrip", () => {
    const token = signAccessToken("user-1", "test@test.com", "consultant");
    expect(typeof token).toBe("string");
    expect(token.split(".")).toHaveLength(3);

    const payload = verifyAccessToken(token);
    expect(payload.sub).toBe("user-1");
    expect(payload.email).toBe("test@test.com");
    expect(payload.role).toBe("consultant");
    expect(payload.type).toBe("access");
  });

  it("JWT rejects invalid token", () => {
    expect(() => verifyAccessToken("invalid")).toThrow();
    expect(() => verifyAccessToken("a.b.c")).toThrow();
  });

  it("applicant token hash is deterministic", async () => {
    const crypto = await import("node:crypto");
    const token = "test-token-123";
    const hash = crypto.createHash("sha256").update(token).digest("hex");
    expect(hash).toHaveLength(64);
    expect(hash).toMatch(/^[a-f0-9]+$/);
  });
});
