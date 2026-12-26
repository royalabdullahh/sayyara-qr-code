'use client';
import { useState } from 'react';
import { cn } from '@/lib/utils/cn';
import {
  plateLatinToArabic,
  plateArabicToLatin,
  PLATE_LETTERS_LATIN,
  PLATE_LETTERS_ARABIC,
} from '@/lib/utils/plate';
import { normalizeDigits } from '@/lib/utils/phone';

/**
 * A Saudi number plate, laid out the way the real plate is: Arabic on one
 * side, Latin on the other, digits beside the letters. Typing in either
 * alphabet fills the other, because the mapping is fixed.
 */
export function PlateInput({
  digits,
  letters,
  onChange,
  className,
}: {
  digits: string;
  /** Latin letters; the Arabic side is derived. */
  letters: string;
  onChange: (next: { digits: string; letters: string }) => void;
  className?: string;
}) {
  const [focused, setFocused] = useState(false);
  const arabicLetters = plateLatinToArabic(letters);

  function setDigits(raw: string) {
    const clean = normalizeDigits(raw).replace(/\D/g, '').slice(0, 4);
    onChange({ digits: clean, letters });
  }

  function setLatin(raw: string) {
    const clean = raw
      .toUpperCase()
      .split('')
      .filter((c) => PLATE_LETTERS_LATIN.includes(c))
      .slice(0, 3)
      .join('');
    onChange({ digits, letters: clean });
  }

  function setArabic(raw: string) {
    const clean = raw
      .split('')
      .filter((c) => PLATE_LETTERS_ARABIC.includes(c))
      .slice(0, 3)
      .join('');
    onChange({ digits, letters: plateArabicToLatin(clean) });
  }

  return (
    <div
      dir="ltr"
      className={cn(
        'inline-flex overflow-hidden rounded-[14px] border-2 bg-white shadow-sm',
        focused ? 'border-navy-500 outline-2 outline-offset-2 outline-gold-500' : 'border-navy-900',
        className,
      )}
    >
      {/* The blue KSA strip on the left of every Saudi plate */}
      <div className="flex w-9 flex-col items-center justify-center bg-navy-900 py-2 text-[9px] font-bold leading-tight text-white">
        <span>KSA</span>
        <span className="mt-0.5 text-[11px]">السعودية</span>
      </div>

      <div className="flex items-stretch divide-x divide-line">
        {/* Arabic side */}
        <div className="flex flex-col items-center justify-center px-3 py-2">
          <input
            value={arabicLetters}
            onChange={(e) => setArabic(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            dir="rtl"
            aria-label="حروف اللوحة بالعربية"
            placeholder="أ ب ج"
            className="w-20 bg-transparent text-center text-xl font-bold tracking-[0.2em] text-navy-900 outline-none placeholder:text-line"
          />
          <span className="text-[10px] font-medium text-ink-muted">عربي</span>
        </div>

        {/* Latin side */}
        <div className="flex flex-col items-center justify-center px-3 py-2">
          <input
            value={letters}
            onChange={(e) => setLatin(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            aria-label="Plate letters in Latin"
            placeholder="A B C"
            maxLength={3}
            className="w-20 bg-transparent text-center text-xl font-bold uppercase tracking-[0.2em] text-navy-900 outline-none placeholder:text-line"
          />
          <span className="text-[10px] font-medium text-ink-muted">EN</span>
        </div>

        {/* Digits */}
        <div className="flex flex-col items-center justify-center px-3 py-2">
          <input
            value={digits}
            onChange={(e) => setDigits(e.target.value)}
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
            inputMode="numeric"
            aria-label="Plate numbers"
            placeholder="1234"
            maxLength={4}
            className="w-24 bg-transparent text-center text-xl font-bold tabular-nums tracking-[0.15em] text-navy-900 outline-none placeholder:text-line"
          />
          <span className="text-[10px] font-medium text-ink-muted">1234</span>
        </div>
      </div>
    </div>
  );
}

/** Read-only plate, used on the scan page where digits are partly masked. */
export function PlateDisplay({
  digits,
  lettersLatin,
  lettersArabic,
  className,
}: {
  digits: string;
  lettersLatin?: string;
  lettersArabic?: string;
  className?: string;
}) {
  const ar = lettersArabic ?? (lettersLatin ? plateLatinToArabic(lettersLatin) : '');
  return (
    <div
      dir="ltr"
      className={cn(
        'inline-flex overflow-hidden rounded-[10px] border-2 border-navy-900 bg-white',
        className,
      )}
    >
      <div className="flex w-7 flex-col items-center justify-center bg-navy-900 py-1 text-[7px] font-bold leading-tight text-white">
        <span>KSA</span>
      </div>
      <div className="flex items-center gap-3 px-3 py-1.5">
        {ar ? <span className="text-base font-bold tracking-widest text-navy-900">{ar}</span> : null}
        {lettersLatin ? (
          <span className="text-base font-bold tracking-widest text-navy-900">{lettersLatin}</span>
        ) : null}
        <span className="text-base font-bold tabular-nums tracking-wider text-navy-900">{digits}</span>
      </div>
    </div>
  );
}
