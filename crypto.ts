import { createCipheriv, createDecipheriv, randomBytes } from "node:crypto";

// Formato: [versão 1B][iv 12B][tag 16B][ciphertext]. A versão permite rotacionar a chave depois.
const VERSION = 1;

function key(): Buffer {
  const raw = process.env.ENCRYPTION_KEY;
  if (!raw) throw new Error("ENCRYPTION_KEY não definido");
  const buf = Buffer.from(raw, "base64");
  if (buf.length !== 32) throw new Error("ENCRYPTION_KEY deve ter 32 bytes em base64");
  return buf;
}

/** `aad` amarra o segredo ao contexto (ex.: `${storeId}:tiktok`), impedindo trocar o blob de loja. */
export function encryptSecret(plain: string, aad: string): Buffer {
  const iv = randomBytes(12);
  const c = createCipheriv("aes-256-gcm", key(), iv);
  c.setAAD(Buffer.from(aad));
  const enc = Buffer.concat([c.update(plain, "utf8"), c.final()]);
  return Buffer.concat([Buffer.from([VERSION]), iv, c.getAuthTag(), enc]);
}

export function decryptSecret(blob: Uint8Array, aad: string): string {
  const b = Buffer.from(blob);
  if (b[0] !== VERSION) throw new Error("Versão de criptografia desconhecida");
  const d = createDecipheriv("aes-256-gcm", key(), b.subarray(1, 13));
  d.setAAD(Buffer.from(aad));
  d.setAuthTag(b.subarray(13, 29));
  return Buffer.concat([d.update(b.subarray(29)), d.final()]).toString("utf8");
}
