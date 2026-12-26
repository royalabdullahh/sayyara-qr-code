/** Everything the business does happens on Riyadh time, not the browser's. */
export const RIYADH = 'Asia/Riyadh';

export function formatDate(date: Date | string, locale: 'ar' | 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB', {
    timeZone: RIYADH,
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }).format(d);
}

export function formatDateTime(date: Date | string, locale: 'ar' | 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  return new Intl.DateTimeFormat(locale === 'ar' ? 'ar-SA-u-nu-latn-ca-gregory' : 'en-GB', {
    timeZone: RIYADH,
    day: 'numeric',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(d);
}

/** "2 hours ago" / "منذ ساعتين" */
export function relativeTime(date: Date | string, locale: 'ar' | 'en'): string {
  const d = typeof date === 'string' ? new Date(date) : date;
  const diffSec = Math.round((d.getTime() - Date.now()) / 1000);
  const rtf = new Intl.RelativeTimeFormat(locale === 'ar' ? 'ar' : 'en', { numeric: 'auto' });
  const units: [Intl.RelativeTimeFormatUnit, number][] = [
    ['year', 31536000], ['month', 2592000], ['week', 604800],
    ['day', 86400], ['hour', 3600], ['minute', 60],
  ];
  for (const [unit, secs] of units) {
    if (Math.abs(diffSec) >= secs) return rtf.format(Math.round(diffSec / secs), unit);
  }
  return rtf.format(diffSec, 'second');
}

/** Working-day delivery window, skipping Friday and Saturday. */
export function deliveryWindow(minDays: number, maxDays: number): { from: Date; to: Date } {
  return { from: addWorkingDays(new Date(), minDays), to: addWorkingDays(new Date(), maxDays) };
}

function addWorkingDays(start: Date, days: number): Date {
  const d = new Date(start);
  let left = days;
  while (left > 0) {
    d.setDate(d.getDate() + 1);
    const day = d.getDay(); // 5 = Friday, 6 = Saturday in the Saudi weekend
    if (day !== 5 && day !== 6) left -= 1;
  }
  return d;
}
