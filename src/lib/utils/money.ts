/**
 * Money is always an integer of halalas. 100 halalas = 1 SAR.
 * Floats never touch a price: 0.1 + 0.2 problems become real money.
 */

export const HALALAS_PER_SAR = 100;

/** 4900 -> 49, 4950 -> 49.5 */
export function toSar(halalas: number): number {
  return halalas / HALALAS_PER_SAR;
}

/** 49 -> 4900. Rounds, because a caller may pass 49.999 from a form. */
export function toHalalas(sar: number): number {
  return Math.round(sar * HALALAS_PER_SAR);
}

/**
 * Formats a price for display.
 *
 * Arabic reads "49 ر.س" with Western digits, which is what Saudi shops
 * actually print. English reads "SAR 49". Whole riyals drop the decimals,
 * because "49.00" looks like a form field, not a price.
 */
export function formatPrice(halalas: number, locale: 'ar' | 'en'): string {
  const sar = toSar(halalas);
  const whole = halalas % HALALAS_PER_SAR === 0;
  const n = new Intl.NumberFormat(locale === 'ar' ? 'ar-SA-u-nu-latn' : 'en-SA', {
    minimumFractionDigits: whole ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(sar);
  return locale === 'ar' ? `${n} ر.س` : `SAR ${n}`;
}

/**
 * Splits a VAT-inclusive total into net and tax.
 * Saudi prices are shown inclusive, so VAT is extracted, never added.
 */
export function vatBreakdown(
  totalHalalas: number,
  vatPercent: number,
): { net: number; vat: number } {
  const vat = Math.round((totalHalalas * vatPercent) / (100 + vatPercent));
  return { net: totalHalalas - vat, vat };
}

/** Percentage saved, for a "was / now" badge. Returns null when there is no saving. */
export function savingPercent(
  priceHalalas: number,
  compareAtHalalas: number | null | undefined,
): number | null {
  if (!compareAtHalalas || compareAtHalalas <= priceHalalas) return null;
  return Math.round(((compareAtHalalas - priceHalalas) / compareAtHalalas) * 100);
}
