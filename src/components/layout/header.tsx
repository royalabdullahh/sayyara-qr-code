'use client';
import { useState, useEffect } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { usePathname as useIntlPathname, Link } from '@/i18n/routing';
import { usePathname } from 'next/navigation';
import { Menu, X, ShoppingBag, ArrowRight } from 'lucide-react';
import { Logo } from '@/components/brand/logo';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils/cn';

const NAV = [
  { key: 'products', href: '/shop' },
  { key: 'howItWorks', href: '/how-it-works' },
  { key: 'whyUs', href: '/#why' },
  { key: 'reviews', href: '/#reviews' },
  { key: 'faq', href: '/faq' },
  { key: 'blog', href: '/blog' },
] as const;

export function Header({ cartCount = 0 }: { cartCount?: number }) {
  const t = useTranslations('nav');
  const locale = useLocale();
  const pathname = usePathname();
  const intlPathname = useIntlPathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  // The menu is open only while we are still on the page it was opened
  // from, so navigating closes it without an effect.
  const open = openAt === pathname;
  const setOpen = (next: boolean) => setOpenAt(next ? pathname : null);

  // Lock scrolling behind the open menu.
  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const other = locale === 'ar' ? 'en' : 'ar';

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-navy-900 focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        {useTranslations('common')('skipToContent')}
      </a>

      <header
        className={cn(
          'sticky top-0 z-50 w-full border-b transition-all duration-220',
          scrolled
            ? 'border-line bg-white/90 backdrop-blur-md'
            : 'border-transparent bg-white',
        )}
      >
        <div className="container-site flex h-16 items-center gap-4 md:h-[72px]">
          <Link href="/" aria-label="SAYYARAQR" className="shrink-0">
            <Logo />
          </Link>

          <nav aria-label="Main" className="mx-auto hidden items-center gap-1 lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className="rounded-full px-3.5 py-2 text-[15px] font-semibold text-navy-800 transition-colors hover:bg-surface hover:text-navy-900"
              >
                {t(item.key)}
              </Link>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-2 lg:ms-0">
            {/* Language switch keeps the current page, which is why it uses
                the locale-aware pathname rather than a hard-coded "/". */}
            <div className="hidden items-center overflow-hidden rounded-full border border-line text-sm font-semibold sm:flex">
              <Link
                href={intlPathname}
                locale={other}
                className="px-3.5 py-2 text-navy-800 transition-colors hover:bg-surface"
                hrefLang={other}
              >
                {t('switchTo')}
              </Link>
            </div>

            <Link
              href="/cart"
              aria-label={`${t('cart')}${cartCount ? ` (${cartCount})` : ''}`}
              className="relative grid size-11 place-items-center rounded-full text-navy-800 transition-colors hover:bg-surface"
            >
              <ShoppingBag className="size-5" aria-hidden />
              {cartCount > 0 ? (
                <span className="absolute -end-0.5 -top-0.5 grid min-w-5 place-items-center rounded-full bg-gold-500 px-1 text-[11px] font-bold text-navy-900">
                  {cartCount}
                </span>
              ) : null}
            </Link>

            <Button asChild size="sm" className="hidden md:inline-flex">
              <Link href="/shop">
                {t('orderNow')}
                <ArrowRight className="flip-rtl size-4" aria-hidden />
              </Link>
            </Button>

            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-label={open ? t('close') : t('menu')}
              aria-expanded={open}
              className="grid size-11 place-items-center rounded-full text-navy-900 transition-colors hover:bg-surface lg:hidden"
            >
              {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
            </button>
          </div>
        </div>
      </header>

      {/* Mobile menu */}
      {open ? (
        <div className="fixed inset-x-0 bottom-0 top-16 z-40 overflow-y-auto bg-white lg:hidden">
          <nav aria-label="Mobile" className="container-site flex flex-col gap-1 py-6">
            {NAV.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className="rounded-[14px] px-4 py-3.5 text-lg font-semibold text-navy-900 transition-colors hover:bg-surface"
              >
                {t(item.key)}
              </Link>
            ))}

            <div className="my-4 h-px bg-line" />

            <Link
              href={intlPathname}
              locale={other}
              hrefLang={other}
              className="rounded-[14px] px-4 py-3.5 text-lg font-semibold text-navy-900 transition-colors hover:bg-surface"
            >
              {t('switchTo')}
            </Link>

            <Button asChild size="lg" block className="mt-4">
              <Link href="/shop">
                {t('orderNow')}
                <ArrowRight className="flip-rtl size-5" aria-hidden />
              </Link>
            </Button>
          </nav>
        </div>
      ) : null}
    </>
  );
}
