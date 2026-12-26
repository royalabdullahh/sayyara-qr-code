/**
 * Saudi mobile numbers.
 *
 * People type them every way imaginable: 0501234567, 501234567,
 * +966 50 123 4567, ٠٥٠١٢٣٤٥٦٧ with Arabic-Indic digits. All of those are
 * the same number and all must reach E.164 (+966501234567), because that
 * is the only form the database and the messaging providers accept.
 */

/** Arabic-Indic (٠-٩) and Eastern Arabic-Indic (۰-۹) to Western digits. */
export function normalizeDigits(input: string): string {
  return input.replace(/[\u0660-\u0669\u06F0-\u06F9]/g, (d) => {
    const code = d.charCodeAt(0);
    const base = code >= 0x06f0 ? 0x06f0 : 0x0660;
    return String(code - base);
  });
}

/**
 * Converts any accepted Saudi mobile form to E.164.
 * Returns null when it is not a valid Saudi mobile.
 *
 * Saudi mobiles are 9 digits starting with 5.
 */
export function toE164Saudi(input: string): string | null {
  if (!input) return null;
  let s = normalizeDigits(input).replace(/[\s\-().]/g, '');

  if (s.startsWith('00966')) s = s.slice(5);
  else if (s.startsWith('+966')) s = s.slice(4);
  else if (s.startsWith('966')) s = s.slice(3);
  else if (s.startsWith('0')) s = s.slice(1);

  if (!/^5\d{8}$/.test(s)) return null;
  return `+966${s}`;
}

export function isValidSaudiMobile(input: string): boolean {
  return toE164Saudi(input) !== null;
}

/** +966501234567 -> "50 123 4567", for display next to a +966 prefix. */
export function formatSaudiMobile(e164: string): string {
  const m = /^\+966(5\d)(\d{3})(\d{4})$/.exec(e164);
  return m ? `${m[1]} ${m[2]} ${m[3]}` : e164;
}

/** Masks all but the last two digits, for a confirmation screen. */
export function maskPhone(e164: string): string {
  if (e164.length < 4) return e164;
  return `${'•'.repeat(Math.max(e164.length - 2, 0))}${e164.slice(-2)}`;
}
