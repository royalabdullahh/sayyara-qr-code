import createMiddleware from 'next-intl/middleware';
import { routing } from '@/i18n/routing';

export default createMiddleware(routing);

export const config = {
  /*
   * Everything except API routes, Next internals, files with an extension —
   * and /t, the scan page.
   *
   * The scan URL is printed on stickers that cannot be reissued, so it must
   * stay /t/CODE forever. Letting the locale middleware touch it would
   * redirect every scan to /ar/t/CODE and tie a physical object to a
   * language chosen once at the factory.
   */
  matcher: ['/((?!api|_next|_vercel|t/|t$|.*\\..*).*)'],
};
