'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Field, Input, Checkbox } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { acceptConsent } from './actions';

const COPY = {
  ar: {
    title: 'أهلًا بك',
    lede: 'بقي خطوة واحدة قبل أن نبدأ.',
    name: 'اسمك',
    nameHint: 'يظهر لك وحدك. لا يراه من يمسح الملصق أبدًا.',
    privacy: 'أوافق على سياسة الخصوصية وشروط الاستخدام',
    privacyLink: 'اقرأ سياسة الخصوصية',
    termsLink: 'اقرأ الشروط',
    marketing: 'أرسلوا لي عروضًا وأخبارًا أحيانًا',
    marketingHint: 'اختياري تمامًا، ويمكنك إيقافه في أي وقت.',
    submit: 'ابدأ',
    required: 'يجب الموافقة على سياسة الخصوصية للمتابعة.',
    error: 'حدث خطأ. حاول مرة أخرى.',
  },
  en: {
    title: 'Welcome',
    lede: 'One step before we start.',
    name: 'Your name',
    nameHint: 'Only you see it. Nobody who scans your tag ever does.',
    privacy: 'I accept the privacy policy and the terms of use',
    privacyLink: 'Read the privacy policy',
    termsLink: 'Read the terms',
    marketing: 'Send me offers and news now and then',
    marketingHint: 'Entirely optional, and you can switch it off at any time.',
    submit: 'Get started',
    required: 'You need to accept the privacy policy to continue.',
    error: 'Something went wrong. Try again.',
  },
};

export function ConsentForm({ locale }: { locale: string }) {
  const t = COPY[locale === 'en' ? 'en' : 'ar'];
  const router = useRouter();
  const [pending, start] = useTransition();
  const [privacy, setPrivacy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!privacy) return setError(t.required);
    const form = new FormData(e.currentTarget);
    setError(null);

    start(async () => {
      const res = await acceptConsent({
        privacy: true,
        marketing: form.get('marketing') === 'on',
        locale: locale === 'en' ? 'en' : 'ar',
        name: String(form.get('name') ?? '').trim() || undefined,
      });
      if (!res.ok) return setError(t.error);
      router.replace(`/${locale}/account`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={onSubmit} className="w-full max-w-[28rem] space-y-6">
      <div className="text-center">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-gold-500 text-navy-900">
          <Icon name="sparkles" className="size-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-navy-900">{t.title}</h1>
        <p className="mt-1.5 text-[15px] text-ink-muted">{t.lede}</p>
      </div>

      <div className="space-y-5 rounded-[22px] border border-line bg-white p-6 shadow-soft">
        {error ? (
          <p
            role="alert"
            className="flex items-start gap-2 rounded-xl bg-danger/10 px-3.5 py-3 text-[14px] font-medium text-danger"
          >
            <Icon name="alert" className="mt-px size-4 shrink-0" />
            {error}
          </p>
        ) : null}

        <Field label={t.name} htmlFor="name" hint={t.nameHint}>
          <Input id="name" name="name" autoComplete="name" maxLength={120} />
        </Field>

        <div className="space-y-3 border-t border-line pt-5">
          <Checkbox
            name="privacy"
            checked={privacy}
            onChange={(e) => {
              setPrivacy(e.currentTarget.checked);
              setError(null);
            }}
            label={
              <>
                {t.privacy}
                <span className="mt-1 block text-[13px]">
                  <a
                    href={`/${locale}/privacy`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-navy-600 underline underline-offset-4"
                  >
                    {t.privacyLink}
                  </a>
                  <span className="mx-2 text-line-strong">·</span>
                  <a
                    href={`/${locale}/terms`}
                    target="_blank"
                    rel="noreferrer"
                    className="font-semibold text-navy-600 underline underline-offset-4"
                  >
                    {t.termsLink}
                  </a>
                </span>
              </>
            }
          />
          <Checkbox name="marketing" label={t.marketing} />
          <p className="ps-8 text-[13px] text-ink-muted">{t.marketingHint}</p>
        </div>

        <Button type="submit" block size="lg" disabled={pending}>
          {pending ? '…' : t.submit}
        </Button>
      </div>
    </form>
  );
}
