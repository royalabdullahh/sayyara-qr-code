import 'server-only';
import crypto from 'node:crypto';

/**
 * Server-side cryptography. Never import this into a client component:
 * the "server-only" marker above turns that into a build error.
 */

/** Hash a cart or session token before it is stored. The raw token lives only in the cookie. */
export function sha256(value: string): string {
  return crypto.createHash('sha256').update(value, 'utf8').digest('hex');
}

/** A URL-safe random token, for guest carts and scan sessions. */
export function randomToken(bytes = 32): string {
  return crypto.randomBytes(bytes).toString('base64url');
}

/**
 * HMAC of a tag PIN with the server pepper. The pepper is not in the
 * database, so a dump of the tags table cannot be brute-forced offline.
 */
export function hmacPin(code: string, pin: string, pepper: string): string {
  return crypto.createHmac('sha256', pepper).update(`${code.toUpperCase()}:${pin}`).digest('hex');
}

/** Constant-time compare, so a timing difference never leaks a secret. */
export function safeEqual(a: string, b: string): boolean {
  const ab = Buffer.from(a);
  const bb = Buffer.from(b);
  if (ab.length !== bb.length) return false;
  return crypto.timingSafeEqual(ab, bb);
}

export type Sealed = { ciphertext: Buffer; iv: Buffer; authTag: Buffer };

/** AES-256-GCM. Used for a scanner's phone number and medical notes. */
export function seal(plaintext: string, keyB64: string): Sealed {
  const key = normalizeKey(keyB64);
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()]);
  return { ciphertext, iv, authTag: cipher.getAuthTag() };
}

export function unseal(sealed: Sealed, keyB64: string): string {
  const key = normalizeKey(keyB64);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, sealed.iv);
  decipher.setAuthTag(sealed.authTag);
  return Buffer.concat([decipher.update(sealed.ciphertext), decipher.final()]).toString('utf8');
}

function normalizeKey(keyB64: string): Buffer {
  // Accept base64 or raw text; always end up with exactly 32 bytes.
  const raw = Buffer.from(keyB64, 'base64');
  const source = raw.length >= 32 ? raw : Buffer.from(keyB64, 'utf8');
  return crypto.createHash('sha256').update(source).digest();
}

/**
 * A daily-rotating pseudonym for a scanner, so repeat scans can be rate
 * limited and blocked without ever storing an IP address.
 */
export function visitorHash(ip: string, userAgent: string, salt: string): string {
  const day = new Date().toISOString().slice(0, 10);
  return crypto.createHash('sha256').update(`${day}:${salt}:${ip}:${userAgent}`).digest('hex').slice(0, 32);
}
