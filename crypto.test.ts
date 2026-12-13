import { describe, expect, it } from "vitest";
import { decryptSecret, encryptSecret } from "../src/crypto";

describe("crypto", () => {
  it("cifra e decifra", () => {
    const blob = encryptSecret("token-123", "sto_a:tiktok");
    expect(blob.includes(Buffer.from("token-123"))).toBe(false);
    expect(decryptSecret(blob, "sto_a:tiktok")).toBe("token-123");
  });
  it("gera blobs diferentes a cada chamada (IV aleatório)", () => {
    expect(encryptSecret("x", "a").equals(encryptSecret("x", "a"))).toBe(false);
  });
  it("rejeita contexto (AAD) de outra loja", () => {
    const blob = encryptSecret("token", "sto_a:tiktok");
    expect(() => decryptSecret(blob, "sto_b:tiktok")).toThrow();
  });
  it("rejeita blob adulterado", () => {
    const blob = encryptSecret("token", "a");
    blob[blob.length - 1] = blob[blob.length - 1]! ^ 1;
    expect(() => decryptSecret(blob, "a")).toThrow();
  });
});
