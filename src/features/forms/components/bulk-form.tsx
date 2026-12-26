'use client';
import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, PhoneInput, Select, Textarea } from '@/components/ui/input';
import { sendBulkInquiry } from '../actions';
import { isValidSaudiMobile } from '@/lib/utils/phone';
import type { I18nText } from '@/lib/supabase/types';

export function BulkForm({
  kind,
  locale,
  tagTypes,
}: {
  kind: 'bulk' | 'partner';
  locale: 'ar' | 'en';
  tagTypes: { key: string; name: I18nText }[];
}) {
  const t = useTranslations('checkout');
  const tf = useTranslations('forms');
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    company: '',
    contactName: '',
    phone: '',
    email: '',
    tagType: '',
    quantity: '',
    message: '',
  });

  function set(k: keyof typeof form, v: string) {
    setForm((f) => ({ ...f, [k]: v }));
    setErrors((e) => {
      if (!e[k]) return e;
      const n = { ...e };
      delete n[k];
      return n;
    });
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (pending) return;
    setFormError(null);

    const next: Record<string, string> = {};
    if (form.company.trim().length < 2) next.company = tf('required');
    if (form.contactName.trim().length < 2) next.contactName = tf('required');
    if (!isValidSaudiMobile(form.phone)) next.phone = tf('invalidPhone');
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
      next.email = tf('invalidEmail');
    }
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(Object.keys(next)[0]!)?.focus();
      return;
    }

    start(async () => {
      const res = await sendBulkInquiry({
        kind,
        company: form.company,
        contactName: form.contactName,
        phone: form.phone,
        email: form.email || undefined,
        tagType: form.tagType || undefined,
        quantity: form.quantity ? Number(form.quantity) : undefined,
        message: form.message || undefined,
      });
      if (res.ok) setSent(true);
      else setFormError(tf('error'));
    });
  }

  if (sent) {
    return (
      <div className="rounded-[22px] border border-success/30 bg-success/5 p-8 text-center">
        <CheckCircle2 className="mx-auto size-11 text-[#0f7a3d]" aria-hidden />
        <p className="mt-4 text-[18px] font-bold text-navy-900">{tf('sent')}</p>
        <p className="mt-1.5 text-[15px] text-ink-muted">
          {locale === 'ar'
            ? 'سنتواصل معك خلال يوم عمل واحد.'
            : "We'll be in touch within one working day."}
        </p>
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          label={locale === 'ar' ? 'اسم الشركة' : 'Company name'}
          required
          error={errors.company}
          htmlFor="company"
        >
          <Input
            id="company"
            autoComplete="organization"
            value={form.company}
            onChange={(e) => set('company', e.target.value)}
            error={Boolean(errors.company)}
          />
        </Field>

        <Field label={t('name')} required error={errors.contactName} htmlFor="contactName">
          <Input
            id="contactName"
            autoComplete="name"
            value={form.contactName}
            onChange={(e) => set('contactName', e.target.value)}
            error={Boolean(errors.contactName)}
          />
        </Field>

        <Field label={t('phone')} required error={errors.phone} htmlFor="phone">
          <PhoneInput
            id="phone"
            value={form.phone}
            onChange={(e) => set('phone', e.target.value)}
            error={Boolean(errors.phone)}
          />
        </Field>

        <Field label={t('email')} error={errors.email} htmlFor="email">
          <Input
            id="email"
            type="email"
            dir="ltr"
            autoComplete="email"
            value={form.email}
            onChange={(e) => set('email', e.target.value)}
            error={Boolean(errors.email)}
          />
        </Field>

        {kind === 'bulk' ? (
          <>
            <Field label={locale === 'ar' ? 'نوع الملصق' : 'Tag type'} htmlFor="tagType">
              <Select
                id="tagType"
                value={form.tagType}
                onChange={(e) => set('tagType', e.target.value)}
              >
                <option value="">{locale === 'ar' ? 'غير محدد' : 'Not sure yet'}</option>
                {tagTypes.map((tt) => (
                  <option key={tt.key} value={tt.key}>
                    {tt.name[locale]}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label={locale === 'ar' ? 'الكمية التقريبية' : 'Approximate quantity'} htmlFor="quantity">
              <Input
                id="quantity"
                inputMode="numeric"
                dir="ltr"
                value={form.quantity}
                onChange={(e) => set('quantity', e.target.value.replace(/\D/g, '').slice(0, 6))}
              />
            </Field>
          </>
        ) : null}
      </div>

      <Field
        label={locale === 'ar' ? 'تفاصيل إضافية' : 'Anything else'}
        htmlFor="message"
      >
        <Textarea
          id="message"
          rows={4}
          maxLength={2000}
          value={form.message}
          onChange={(e) => set('message', e.target.value)}
        />
      </Field>

      <Button type="submit" size="lg" disabled={pending}>
        {pending ? (
          <Loader2 className="size-5 animate-spin" aria-hidden />
        ) : (
          <Send className="flip-rtl size-5" aria-hidden />
        )}
        <span>{pending ? tf('sending') : tf('send')}</span>
      </Button>

      {formError ? (
        <p role="alert" className="text-[14px] font-semibold text-danger">
          {formError}
        </p>
      ) : null}
    </form>
  );
}
