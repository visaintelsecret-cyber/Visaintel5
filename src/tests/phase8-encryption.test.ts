import { describe, it, expect } from "vitest";
import { encrypt, decrypt } from "../services/encryption.js";

describe("Phase 8: Encryption (AES-256-GCM)", () => {
  it("encrypts and decrypts string", () => {
    const plain = "sensitive document content";
    const encrypted = encrypt(plain);
    expect(encrypted).toBeInstanceOf(Buffer);
    expect(encrypted.length).toBeGreaterThan(plain.length);
    expect(encrypted.toString()).not.toContain(plain);

    const decrypted = decrypt(encrypted);
    expect(decrypted.toString("utf8")).toBe(plain);
  });

  it("encrypts and decrypts buffer", () => {
    const plain = Buffer.from("binary data \x00\x01\x02");
    const encrypted = encrypt(plain);
    const decrypted = decrypt(encrypted);
    expect(decrypted.equals(plain)).toBe(true);
  });

  it("produces different ciphertext each time (random IV)", () => {
    const plain = "same content";
    const e1 = encrypt(plain);
    const e2 = encrypt(plain);
    expect(e1.equals(e2)).toBe(false);
    expect(decrypt(e1).toString("utf8")).toBe(plain);
    expect(decrypt(e2).toString("utf8")).toBe(plain);
  });
});
