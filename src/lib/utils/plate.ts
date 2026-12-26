/**
 * Saudi number plates.
 *
 * A plate is up to 4 digits and up to 3 letters, and it is printed twice:
 * once in Arabic and once in Latin. The two alphabets are a fixed mapping
 * of 17 letters — not a transliteration, a lookup table set by the
 * authority. Typing either side must fill the other.
 */

/** The 17 letters used on Saudi plates, Latin to Arabic. */
const LATIN_TO_ARABIC: Record<string, string> = {
  A: 'ا',
  B: 'ب',
  J: 'ح',
  D: 'د',
  R: 'ر',
  S: 'س',
  X: 'ص',
  T: 'ط',
  E: 'ع',
  G: 'ق',
  K: 'ك',
  L: 'ل',
  Z: 'م',
  N: 'ن',
  H: 'ه',
  U: 'و',
  V: 'ى',
};

const ARABIC_TO_LATIN: Record<string, string> = Object.fromEntries(
  Object.entries(LATIN_TO_ARABIC).map(([latin, arabic]) => [arabic, latin]),
);

export const PLATE_LETTERS_LATIN = Object.keys(LATIN_TO_ARABIC);
export const PLATE_LETTERS_ARABIC = Object.values(LATIN_TO_ARABIC);

/** "ABD" -> "ابد". Unknown letters are dropped. */
export function plateLatinToArabic(latin: string): string {
  return latin
    .toUpperCase()
    .split('')
    .map((c) => LATIN_TO_ARABIC[c] ?? '')
    .join('');
}

/** "ابد" -> "ABD". Unknown letters are dropped. */
export function plateArabicToLatin(arabic: string): string {
  return arabic
    .split('')
    .map((c) => ARABIC_TO_LATIN[c] ?? '')
    .join('');
}

export function isValidPlateLetters(latin: string): boolean {
  return /^[A-Z]{1,3}$/.test(latin.toUpperCase()) && plateLatinToArabic(latin).length === latin.length;
}

export function isValidPlateDigits(digits: string): boolean {
  return /^\d{1,4}$/.test(digits);
}

/**
 * Hides all but the last two digits, the way the scan page shows a plate.
 * A stranger should recognise the car without being handed its identity.
 */
export function maskPlateDigits(digits: string): string {
  if (digits.length <= 2) return digits;
  return '•'.repeat(digits.length - 2) + digits.slice(-2);
}
