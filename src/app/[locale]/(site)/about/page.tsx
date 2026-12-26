import type { Metadata } from 'next';
import { setRequestLocale, getTranslations, getLocale } from 'next-intl/server';
import { PageShell, Prose } from '@/components/layout/page-shell';
import { getSettings } from '@/lib/data/catalogue';

export const revalidate = 3600;

export async function generateMetadata({
  params,
}: {
  params: Promise<{ locale: string }>;
}): Promise<Metadata> {
  const { locale } = await params;
  const t = await getTranslations({ locale, namespace: 'footer' });
  return {
    title: t('about'),
    alternates: { canonical: `/${locale}/about`, languages: { ar: '/ar/about', en: '/en/about' } },
  };
}

export default async function AboutPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;
  setRequestLocale(locale);
  const l = (await getLocale()) as 'ar' | 'en';
  const t = await getTranslations('footer');
  const settings = await getSettings();
  const brand = (settings.brand ?? {}) as { name?: string; cr_number?: string | null; vat_number?: string | null };

  return (
    <PageShell
      eyebrow={l === 'ar' ? 'من نحن' : 'About'}
      title={t('about')}
      lede={
        l === 'ar'
          ? 'نبني طريقة بسيطة ليتواصل الناس معك بشأن سيارتك أو أغراضك، دون أن يعرف أحد رقم هاتفك.'
          : 'We build a simple way for people to reach you about your car or your things, without anyone learning your phone number.'
      }
    >
      <Prose>
        {l === 'ar' ? (
          <>
            <h2>لماذا بدأنا</h2>
            <p>
              كل سائق في المملكة يعرف الموقف: سيارة تسد الطريق، ورقة صغيرة خلف الزجاج تحمل رقم
              هاتف، ثم مكالمات من مجهولين لأشهر بعدها. الحل الشائع يحمي أحدًا ويكشف الآخر.
            </p>
            <p>
              أردنا طريقة تحل المشكلة نفسها دون الثمن نفسه: ملصق يمسحه أي شخص بهاتفه، فتصلك
              رسالة فورًا، ويبقى رقمك عندك.
            </p>
            <h2>كيف نفكر في الخصوصية</h2>
            <p>
              لا نعرض رقمك لأحد. لا نحتفظ بعنوان IP لمن يمسح الملصق. أنت تحدد أوقات عدم
              الإزعاج، ويمكنك حظر أي شخص أو إيقاف الملصق في أي لحظة.
            </p>
            <h2>أين نحن</h2>
            <p>
              نعمل من المملكة العربية السعودية، ونوصل إلى جميع مدنها.
              {brand.cr_number ? <> سجلنا التجاري رقم {brand.cr_number}.</> : null}
            </p>
          </>
        ) : (
          <>
            <h2>Why we started</h2>
            <p>
              Every driver in the Kingdom knows the situation: a car blocking the way, a scrap
              of paper behind the glass with a phone number on it, and then calls from
              strangers for months afterwards. The usual fix protects one person by exposing
              another.
            </p>
            <p>
              We wanted something that solves the same problem without that cost: a tag anyone
              can scan with their phone, a message that reaches you at once, and your number
              staying yours.
            </p>
            <h2>How we think about privacy</h2>
            <p>
              We never show your number to anyone. We do not keep the IP address of whoever
              scans the tag. You set your own quiet hours, and you can block anyone or pause a
              tag at any moment.
            </p>
            <h2>Where we are</h2>
            <p>
              We work from Saudi Arabia and deliver everywhere in the Kingdom.
              {brand.cr_number ? <> Our commercial registration is {brand.cr_number}.</> : null}
            </p>
          </>
        )}
      </Prose>
    </PageShell>
  );
}
