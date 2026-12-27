/**
 * Is this a path on our own site?
 *
 * Kept out of session.ts, which is server-only, so it can be unit tested —
 * and because it is a pure string check with no business being near the
 * Supabase clients.
 *
 * Rejects absolute URLs, protocol-relative ones (//evil.com, which a browser
 * treats as absolute), backslashes (some parsers normalise them to slashes),
 * and a scheme smuggled in after a leading slash.
 */
export function isInternalPath(value: string): boolean {
  if (!value.startsWith('/')) return false;
  if (value.startsWith('//')) return false;
  if (value.includes('\\')) return false;
  if (/^\/[a-z][a-z0-9+.-]*:/i.test(value)) return false;
  return true;
}
