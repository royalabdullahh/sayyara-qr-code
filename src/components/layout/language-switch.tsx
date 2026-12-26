'use client';
import { useLocale } from 'next-intl';
import { usePathname } from 'next/navigation';
import { cn } from '@/lib/utils/cn';

/**
 * Switches language and stays on the same page.
 *
 * It rewrites the first segment of the real browser path rather than
 * using next-intl's Link with a locale prop: on a dynamic route that
 * helper resolves to the route pattern ("/shop/[slug]") rather than the
 * actual URL, which sends people back to the wrong page.
 *
 * A plain <a> is used on purpose. Changing language changes the document
 * language and direction, so a full navigation is correct here; a client
 * transition would leave the old lang and dir in place.
 */
export function LanguageSwitch({
  className,
  label,
}: {
  className?: string;
  label: string;
}) {
  const locale = useLocale();
  const pathname = usePathname();
  const other = locale === 'ar' ? 'en' : 'ar';

  // "/ar/shop/car-tag" -> "/en/shop/car-tag". The query string is added at
  // click time from the live URL: reading it with useSearchParams would
  // opt every page that renders the header out of static rendering.
  const segments = pathname.split('/');
  segments[1] = other;
  const href = segments.join('/');

  return (
    <a
      href={href}
      hrefLang={other}
      lang={other}
      className={cn(className)}
      // The cookie is what next-intl reads on the next visit, so it is
      // updated here too; otherwise the choice is forgotten.
      // The query string is carried over at click time; reading it during
      // render with useSearchParams would opt every page that shows the
      // header out of static rendering.
      onClick={(e) => {
        document.cookie = `NEXT_LOCALE=${other}; path=/; max-age=31536000; samesite=lax`;
        const query = window.location.search;
        if (query) e.currentTarget.href = `${href}${query}`;
      }}
    >
      {label}
    </a>
  );
}
