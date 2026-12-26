'use client';
import { useState, useEffect } from 'react';
import { useTranslations } from 'next-intl';
import { Link } from '@/i18n/routing';
import { usePathname } from 'next/navigation';
import { LanguageSwitch } from './language-switch';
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

export function Header() {
  const [cartCount, setCartCount] = useState(0);
  const t = useTranslations('nav');
  const tc = useTranslations('common');
  const pathname = usePathname();
  const [openAt, setOpenAt] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);

  // The menu is open only while we are still on the page it was opened
  // from, so navigating closes it without an effect.
  const open = openAt === pathname;
  const setOpen = (next: boolean) => setOpenAt(next ? pathname : null);

  // Only the homepage opens with the dark hero the header floats over.
  const onDarkHero = pathname.split('/').filter(Boolean).length === 1;

  useEffect(() => {
    document.body.style.overflow = open ? 'hidden' : '';
    return () => {
      document.body.style.overflow = '';
    };
  }, [open]);

  // Read once after mount; a stale badge for a moment is better than
  // making every page dynamic for a number most visitors see as zero.
  useEffect(() => {
    let cancelled = false;
    fetch('/api/cart-count')
      .then((r) => (r.ok ? r.json() : { count: 0 }))
      .then((d: { count?: number }) => {
        if (!cancelled) setCartCount(d.count ?? 0);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [pathname]);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  // Transparent with white type over the hero; frosted with navy type
  // once the page scrolls.
  const overDark = onDarkHero && !scrolled && !open;

  return (
    <>
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:start-4 focus:top-4 focus:z-[60] focus:rounded-full focus:bg-navy-900 focus:px-5 focus:py-3 focus:text-sm focus:font-semibold focus:text-white"
      >
        {tc('skipToContent')}
      </a>

      <header
        className={cn(
          'fixed inset-x-0 top-0 z-50 transition-all duration-500 ease-[var(--ease-out-soft)]',
          overDark
            ? 'bg-transparent'
            : 'border-b border-line/60 bg-[color-mix(in_oklab,var(--color-page)_80%,transparent)] backdrop-blur-xl',
        )}
      >
        <div className="container-site flex h-[72px] items-center gap-4 md:h-20">
          <Link href="/" aria-label="SAYYARAQR" className="shrink-0">
            <Logo tone={overDark ? 'white' : 'navy'} />
          </Link>

          <nav aria-label="Main" className="mx-auto hidden items-center gap-0.5 lg:flex">
            {NAV.map((item) => (
              <Link
                key={item.key}
                href={item.href}
                className={cn(
                  'flex h-11 items-center rounded-full px-3.5 text-[15px] font-semibold transition-colors duration-200',
                  overDark
                    ? 'text-white/85 hover:bg-white/10 hover:text-white'
                    : 'text-navy-800 hover:bg-surface hover:text-navy-900',
                )}
              >
                {t(item.key)}
              </Link>
            ))}
          </nav>

          <div className="ms-auto flex items-center gap-2 lg:ms-0">
            <div
              className={cn(
                'hidden items-center overflow-hidden rounded-full border text-sm font-semibold transition-colors sm:flex',
                overDark ? 'border-white/25' : 'border-line',
              )}
            >
              <LanguageSwitch
                label={t('switchTo')}
                className={cn(
                  'flex h-11 items-center px-3.5 transition-colors',
                  overDark ? 'text-white/90 hover:bg-white/10' : 'text-navy-800 hover:bg-surface',
                )}
              />
            </div>

            <Link
              href="/cart"
              aria-label={`${t('cart')}${cartCount ? ` (${cartCount})` : ''}`}
              className={cn(
                'relative grid size-11 place-items-center rounded-full transition-colors',
                overDark ? 'text-white hover:bg-white/10' : 'text-navy-800 hover:bg-surface',
              )}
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
                <span>{t('orderNow')}</span>
                <ArrowRight className="flip-rtl size-4" aria-hidden />
              </Link>
            </Button>

            <button
              type="button"
              onClick={() => setOpen(!open)}
              aria-label={open ? t('close') : t('menu')}
              aria-expanded={open}
              className={cn(
                'grid size-11 place-items-center rounded-full transition-colors lg:hidden',
                overDark ? 'text-white hover:bg-white/10' : 'text-navy-900 hover:bg-surface',
              )}
            >
              {open ? <X className="size-6" aria-hidden /> : <Menu className="size-6" aria-hidden />}
            </button>
          </div>
        </div>
      </header>

      {open ? (
        <div className="fixed inset-x-0 bottom-0 top-[72px] z-40 overflow-y-auto bg-page/95 backdrop-blur-xl lg:hidden">
          <nav aria-label="Mobile" className="container-site flex flex-col gap-1 py-6">
            {NAV.map((item, i) => (
              <Link
                key={item.key}
                href={item.href}
                style={{ animationDelay: `${i * 45}ms` }}
                className="animate-[rise_0.4s_var(--ease-out-soft)_both] rounded-[16px] px-4 py-3.5 text-lg font-semibold text-navy-900 transition-colors hover:bg-surface"
              >
                {t(item.key)}
              </Link>
            ))}

            <div className="my-4 h-px bg-line" />

            <LanguageSwitch
              label={t('switchTo')}
              className="flex h-14 items-center rounded-[16px] px-4 text-lg font-semibold text-navy-900 transition-colors hover:bg-surface"
            />

            <Button asChild size="lg" block className="mt-4">
              <Link href="/shop">
                <span>{t('orderNow')}</span>
                <ArrowRight className="flip-rtl size-5" aria-hidden />
              </Link>
            </Button>
          </nav>
        </div>
      ) : null}
    </>
  );
}
