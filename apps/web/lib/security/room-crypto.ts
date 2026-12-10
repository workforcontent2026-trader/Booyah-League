import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';

/**
 * Encrypts room passwords at rest with AES-256-GCM. Server-only.
 * ROOM_CREDENTIAL_KEY is a long random secret kept in Vercel environment variables.
 * If it is lost, stored room passwords cannot be decrypted and must be re-entered.
 */
function key(): Buffer {
  const secret = process.env.ROOM_CREDENTIAL_KEY;
  if (!secret || secret.length < 32) {
    throw new Error('ROOM_CREDENTIAL_KEY is missing or too short (use at least 32 random characters).');
  }
  return createHash('sha256').update(secret).digest();
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(12);
  const cipher = createCipheriv('aes-256-gcm', key(), iv);
  const body = Buffer.concat([cipher.update(plain, 'utf8'), cipher.final()]);
  const tag = cipher.getAuthTag();
  return Buffer.concat([iv, tag, body]).toString('base64');
}

export function decryptSecret(payload: string): string {
  const buf = Buffer.from(payload, 'base64');
  const iv = buf.subarray(0, 12);
  const tag = buf.subarray(12, 28);
  const body = buf.subarray(28);
  const decipher = createDecipheriv('aes-256-gcm', key(), iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(body), decipher.final()]).toString('utf8');
}
