'use client';
import { useState, useTransition } from 'react';
import { useTranslations } from 'next-intl';
import { CheckCircle2, Loader2, Send } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Field, Input, PhoneInput, Select, Textarea } from '@/components/ui/input';
import { sendContact } from '../actions';
import { isValidSaudiMobile } from '@/lib/utils/phone';

const TOPICS = [
  { value: 'order', ar: 'استفسار عن طلب', en: 'About an order' },
  { value: 'product', ar: 'سؤال عن المنتج', en: 'Product question' },
  { value: 'technical', ar: 'مشكلة تقنية', en: 'Technical problem' },
  { value: 'privacy', ar: 'الخصوصية والبيانات', en: 'Privacy and data' },
  { value: 'other', ar: 'موضوع آخر', en: 'Something else' },
];

export function ContactForm({ locale }: { locale: 'ar' | 'en' }) {
  const t = useTranslations('checkout');
  const tf = useTranslations('forms');
  const [pending, start] = useTransition();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [sent, setSent] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const [form, setForm] = useState({
    name: '',
    phone: '',
    email: '',
    topic: 'order',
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
    if (form.name.trim().length < 2) next.name = tf('required');
    if (form.message.trim().length < 10) next.message = tf('tooShort');
    // One way to reach them is enough, but we need at least one.
    if (!form.phone && !form.email) next.email = tf('required');
    if (form.phone && !isValidSaudiMobile(form.phone)) next.phone = tf('invalidPhone');
    if (form.email && !/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(form.email)) {
      next.email = tf('invalidEmail');
    }
    setErrors(next);
    if (Object.keys(next).length) {
      document.getElementById(Object.keys(next)[0]!)?.focus();
      return;
    }

    start(async () => {
      const res = await sendContact({
        name: form.name,
        phone: form.phone || undefined,
        email: form.email || undefined,
        topic: form.topic,
        message: form.message,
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
      </div>
    );
  }

  return (
    <form onSubmit={submit} noValidate className="space-y-4">
      <Field label={t('name')} required error={errors.name} htmlFor="name">
        <Input
          id="name"
          autoComplete="name"
          value={form.name}
          onChange={(e) => set('name', e.target.value)}
          error={Boolean(errors.name)}
        />
      </Field>

      <div className="grid gap-4 sm:grid-cols-2">
        <Field label={t('phone')} error={errors.phone} htmlFor="phone">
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
      </div>

      <Field label={locale === 'ar' ? 'الموضوع' : 'Topic'} htmlFor="topic">
        <Select id="topic" value={form.topic} onChange={(e) => set('topic', e.target.value)}>
          {TOPICS.map((o) => (
            <option key={o.value} value={o.value}>
              {locale === 'ar' ? o.ar : o.en}
            </option>
          ))}
        </Select>
      </Field>

      <Field
        label={locale === 'ar' ? 'رسالتك' : 'Your message'}
        required
        error={errors.message}
        htmlFor="message"
      >
        <Textarea
          id="message"
          rows={5}
          maxLength={3000}
          value={form.message}
          onChange={(e) => set('message', e.target.value)}
          error={Boolean(errors.message)}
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
