import { describe, it, expect } from 'vitest';
import { toSar, toHalalas, formatPrice, vatBreakdown, savingPercent } from './money';
import { toE164Saudi, isValidSaudiMobile, formatSaudiMobile, normalizeDigits, maskPhone } from './phone';
import {
  plateLatinToArabic,
  plateArabicToLatin,
  isValidPlateLetters,
  isValidPlateDigits,
  maskPlateDigits,
} from './plate';
import { formatDate, deliveryWindow } from './date';

describe('money', () => {
  it('converts between halalas and riyals without float drift', () => {
    expect(toSar(4900)).toBe(49);
    expect(toHalalas(49)).toBe(4900);
    expect(toHalalas(0.1) + toHalalas(0.2)).toBe(30); // the float trap
  });

  it('drops decimals on whole riyals and keeps them otherwise', () => {
    expect(formatPrice(4900, 'en')).toBe('SAR 49');
    expect(formatPrice(4950, 'en')).toBe('SAR 49.50');
  });

  it('puts the riyal symbol after the number in Arabic, with Western digits', () => {
    const out = formatPrice(4900, 'ar');
    expect(out).toContain('49');
    expect(out).toContain('ر.س');
    expect(out).not.toMatch(/[\u0660-\u0669]/);
  });

  it('extracts VAT from an inclusive total rather than adding it', () => {
    // 49.00 inclusive of 15% -> 42.61 net + 6.39 VAT
    const { net, vat } = vatBreakdown(4900, 15);
    expect(net + vat).toBe(4900);
    expect(vat).toBe(639);
  });

  it('reports a saving only when there is one', () => {
    expect(savingPercent(4900, 6900)).toBe(29);
    expect(savingPercent(4900, 4900)).toBeNull();
    expect(savingPercent(4900, null)).toBeNull();
  });
});

describe('phone', () => {
  it('accepts every way a Saudi number is written', () => {
    const forms = [
      '0501234567',
      '501234567',
      '+966501234567',
      '00966501234567',
      '966501234567',
      '+966 50 123 4567',
      '050-123-4567',
      '(050) 123 4567',
    ];
    for (const f of forms) expect(toE164Saudi(f)).toBe('+966501234567');
  });

  it('accepts Arabic-Indic digits', () => {
    expect(normalizeDigits('٠٥٠١٢٣٤٥٦٧')).toBe('0501234567');
    expect(toE164Saudi('٠٥٠١٢٣٤٥٦٧')).toBe('+966501234567');
  });

  it('rejects what is not a Saudi mobile', () => {
    expect(toE164Saudi('0401234567')).toBeNull(); // landline prefix
    expect(toE164Saudi('05012345')).toBeNull(); // too short
    expect(toE164Saudi('050123456789')).toBeNull(); // too long
    expect(toE164Saudi('')).toBeNull();
    expect(isValidSaudiMobile('+1 555 123 4567')).toBe(false);
  });

  it('formats and masks for display', () => {
    expect(formatSaudiMobile('+966501234567')).toBe('50 123 4567');
    expect(maskPhone('+966501234567')).toMatch(/67$/);
  });
});

describe('plate', () => {
  it('maps the two alphabets both ways', () => {
    expect(plateLatinToArabic('ABD')).toBe('ابد');
    expect(plateArabicToLatin('ابد')).toBe('ABD');
    expect(plateArabicToLatin(plateLatinToArabic('RSK'))).toBe('RSK');
  });

  it('is case-insensitive on input', () => {
    expect(plateLatinToArabic('abd')).toBe('ابد');
  });

  it('validates letters and digits', () => {
    expect(isValidPlateLetters('ABD')).toBe(true);
    expect(isValidPlateLetters('ABCD')).toBe(false); // 4 letters
    expect(isValidPlateLetters('PQW')).toBe(false); // not plate letters
    expect(isValidPlateDigits('1234')).toBe(true);
    expect(isValidPlateDigits('12345')).toBe(false);
    expect(isValidPlateDigits('12a')).toBe(false);
  });

  it('masks all but the last two digits', () => {
    expect(maskPlateDigits('1234')).toBe('••34');
    expect(maskPlateDigits('12')).toBe('12');
  });
});

describe('date', () => {
  it('formats on Riyadh time in both languages', () => {
    const d = new Date('2026-03-15T09:00:00Z');
    expect(formatDate(d, 'en')).toContain('2026');
    expect(formatDate(d, 'ar')).toContain('2026');
  });

  it('skips the Saudi weekend when estimating delivery', () => {
    const { from, to } = deliveryWindow(1, 3);
    expect(from.getDay()).not.toBe(5);
    expect(from.getDay()).not.toBe(6);
    expect(to.getTime()).toBeGreaterThanOrEqual(from.getTime());
  });
});
