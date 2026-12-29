import type { Metadata } from 'next';
import { redirect } from '@/i18n/routing';
import { setRequestLocale, getTranslations } from 'next-intl/server';
import { CheckoutForm } from '@/features/checkout/components/checkout-form';
import { getCart } from '@/features/cart/cart-store';
import { getShippingZones, getSettings } from '@/lib/data/catalogue';
import { availableMethods } from '@/features/payments/methods';

export const dynamic = 'force-dynamic';

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'checkout' });
  return { title: t('title'), robots: { index: false } };
}

/** Saudi cities the courier serves. Derived from the delivery zones. */
const CITY_LABELS: Record<string, { ar: string; en: string }> = {
  riyadh: { ar: 'الرياض', en: 'Riyadh' },
  jeddah: { ar: 'جدة', en: 'Jeddah' },
  dammam: { ar: 'الدمام', en: 'Dammam' },
  mecca: { ar: 'مكة المكرمة', en: 'Mecca' },
  medina: { ar: 'المدينة المنورة', en: 'Medina' },
  khobar: { ar: 'الخبر', en: 'Khobar' },
  dhahran: { ar: 'الظهران', en: 'Dhahran' },
  taif: { ar: 'الطائف', en: 'Taif' },
  buraidah: { ar: 'بريدة', en: 'Buraidah' },
  tabuk: { ar: 'تبوك', en: 'Tabuk' },
  abha: { ar: 'أبها', en: 'Abha' },
  khamis: { ar: 'خميس مشيط', en: 'Khamis Mushait' },
  hail: { ar: 'حائل', en: 'Hail' },
  jubail: { ar: 'الجبيل', en: 'Jubail' },
  najran: { ar: 'نجران', en: 'Najran' },
  yanbu: { ar: 'ينبع', en: 'Yanbu' },
  jazan: { ar: 'جازان', en: 'Jazan' },
  hofuf: { ar: 'الهفوف', en: 'Hofuf' },
};

export default async function CheckoutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = locale as 'ar' | 'en';

  const cart = await getCart();
  // Nothing to buy: send them to the shop rather than show an empty form.
  if (!cart.lines.length) redirect({ href: '/shop', locale });

  const t = await getTranslations('checkout');
  const settings = await getSettings();

  // Switched on by staff, but with no gateway wired up: checkout shows
  // these as "coming soon" rather than hiding the client's own settings.
  const pendingMethods = availableMethods(settings)
    .filter((m) => m.enabled && !m.connected)
    .map((m) => m.method);
  const zones = await getShippingZones();

  // Cities named in a zone first, then the rest of the served list.
  const zoneCities = new Set(zones.flatMap((z) => z.cities));
  const cities = Object.entries(CITY_LABELS)
    .map(([value, label]) => ({ value, label: label[l], priority: zoneCities.has(value) ? 0 : 1 }))
    .sort((a, b) => a.priority - b.priority || a.label.localeCompare(b.label, l))
    .map(({ value, label }) => ({ value, label }));

  const vatPercent = Number(settings.vat_percent ?? 15);

  return (
    <div className="section">
      <div className="container-site">
        <h1 className="mb-8 text-[28px] text-navy-900 md:text-[36px]">{t('title')}</h1>
        <CheckoutForm
          cart={cart}
          cities={cities}
          vatPercent={vatPercent}
          pendingMethods={pendingMethods}
        />
      </div>
    </div>
  );
}
