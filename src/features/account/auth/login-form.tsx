'use client';
import { useState, useTransition, useRef, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Field, PhoneInput, Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { sendCode, verifyCode } from './actions';

/**
 * Two screens in one: the number, then the code.
 *
 * Written for someone who has never signed into anything without a password
 * and may be unsure this is going to work. Every state says what is
 * happening and what to do next.
 */

const COPY = {
  ar: {
    title: 'تسجيل الدخول',
    lede: 'أدخل رقم جوالك وسنرسل لك رمزًا.',
    phone: 'رقم الجوال',
    send: 'أرسل الرمز',
    codeTitle: 'أدخل الرمز',
    codeLede: 'أرسلنا رمزًا إلى',
    code: 'الرمز',
    verify: 'تأكيد',
    change: 'تغيير الرقم',
    resend: 'إعادة الإرسال',
    resendIn: (s: number) => `إعادة الإرسال بعد ${s} ثانية`,
    devHint: 'في وضع التطوير: الرمز يظهر في نافذة الطرفية.',
    why: 'بدون كلمة مرور. نرسل رمزًا لمرة واحدة إلى جوالك، وهو نفس الرقم الذي تصلك عليه تنبيهات ملصقاتك.',
    errors: {
      bad_phone: 'أدخل رقم جوال سعودي يبدأ بـ 5.',
      bad_code: 'الرمز غير صحيح. تحقق منه وحاول مرة أخرى.',
      too_soon: 'انتظر دقيقة قبل طلب رمز جديد.',
      too_many_for_number: 'طلبات كثيرة لهذا الرقم. حاول بعد ساعة.',
      too_many_for_ip: 'طلبات كثيرة. حاول بعد ساعة.',
      too_many_attempts: 'محاولات كثيرة. حاول بعد ربع ساعة.',
      turnstile: 'تعذّر التحقق من أنك لست روبوتًا. حدّث الصفحة.',
      send_failed: 'تعذّر إرسال الرمز الآن. حاول بعد قليل.',
      server_error: 'حدث خطأ. حاول مرة أخرى.',
    } as Record<string, string>,
  },
  en: {
    title: 'Sign in',
    lede: 'Enter your mobile number and we will send you a code.',
    phone: 'Mobile number',
    send: 'Send the code',
    codeTitle: 'Enter the code',
    codeLede: 'We sent a code to',
    code: 'Code',
    verify: 'Confirm',
    change: 'Change number',
    resend: 'Send it again',
    resendIn: (s: number) => `Send again in ${s}s`,
    devHint: 'In development the code appears in your terminal window.',
    why: 'No password. We send a one-time code to your mobile — the same number your tag alerts arrive on.',
    errors: {
      bad_phone: 'Enter a Saudi mobile number starting with 5.',
      bad_code: 'That code is not right. Check it and try again.',
      too_soon: 'Wait a minute before asking for another code.',
      too_many_for_number: 'Too many requests for this number. Try in an hour.',
      too_many_for_ip: 'Too many requests. Try in an hour.',
      too_many_attempts: 'Too many attempts. Try again in fifteen minutes.',
      turnstile: 'Could not check that you are not a robot. Refresh the page.',
      send_failed: 'Could not send the code right now. Try shortly.',
      server_error: 'Something went wrong. Try again.',
    } as Record<string, string>,
  },
};

export function LoginForm({
  locale,
  next,
  isDev,
}: {
  locale: string;
  next?: string;
  isDev: boolean;
}) {
  const t = COPY[locale === 'en' ? 'en' : 'ar'];
  const router = useRouter();
  const [pending, start] = useTransition();

  const [phone, setPhone] = useState('');
  const [sentTo, setSentTo] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [cooldown, setCooldown] = useState(0);

  // One interval for the resend countdown, cleared on unmount.
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  useEffect(() => {
    if (cooldown <= 0) return;
    timer.current = setInterval(() => setCooldown((s) => Math.max(0, s - 1)), 1000);
    return () => {
      if (timer.current) clearInterval(timer.current);
    };
  }, [cooldown > 0]); // eslint-disable-line react-hooks/exhaustive-deps

  function show(code: string) {
    setError(t.errors[code] ?? t.errors.server_error!);
  }

  function onSend(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await sendCode({ phone });
      if (!res.ok) return show(res.error);
      setSentTo(res.data.phone);
      setCooldown(60);
    });
  }

  function onVerify(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get('code') ?? '');
    setError(null);
    start(async () => {
      const res = await verifyCode({ phone: sentTo ?? phone, code, next });
      if (!res.ok) return show(res.error);
      router.replace(res.data.next || `/${locale}/account`);
      router.refresh();
    });
  }

  function resend() {
    if (cooldown > 0) return;
    setError(null);
    start(async () => {
      const res = await sendCode({ phone: sentTo ?? phone });
      if (!res.ok) return show(res.error);
      setCooldown(60);
    });
  }

  return (
    <div className="w-full max-w-[25rem]">
      {/* The mark is shown here only on a phone; the art panel carries it
          on a wide screen, and two would be one too many. */}
      <div className="mb-7">
        <span className="mb-5 inline-block text-[17px] font-extrabold tracking-tight text-navy-900 lg:hidden">
          SAYYARA<span className="text-navy-500">QR</span>
        </span>
        <h1 className="text-[28px] font-extrabold leading-tight text-navy-900">
          {sentTo ? t.codeTitle : t.title}
        </h1>
        <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
          {sentTo ? (
            <>
              {t.codeLede}{' '}
              <span dir="ltr" className="numeric font-semibold text-navy-900">
                {sentTo}
              </span>
            </>
          ) : (
            t.lede
          )}
        </p>
      </div>

      <div className="ring-gradient rounded-[24px] border border-line bg-white p-6 shadow-float md:p-8">
        {error ? (
          <p
            role="alert"
            className="mb-5 flex items-start gap-2 rounded-xl bg-danger/10 px-3.5 py-3 text-[14px] font-medium text-danger"
          >
            <Icon name="alert" className="mt-px size-4 shrink-0" />
            {error}
          </p>
        ) : null}

        {!sentTo ? (
          <form onSubmit={onSend} className="space-y-4">
            <Field label={t.phone} htmlFor="phone" required>
              <PhoneInput
                id="phone"
                name="phone"
                value={phone}
                onChange={(e) => setPhone(e.currentTarget.value)}
                required
                autoFocus
              />
            </Field>
            <Button type="submit" block size="lg" disabled={pending || phone.length < 9}>
              {pending ? '…' : t.send}
            </Button>

            <p className="flex items-start gap-2 border-t border-line pt-4 text-[13px] leading-relaxed text-ink-muted">
              <Icon name="shield" className="mt-px size-4 shrink-0 text-navy-500" />
              {t.why}
            </p>
          </form>
        ) : (
          <div className="space-y-5">
            {isDev ? (
              <p className="flex items-start gap-2 rounded-xl bg-gold-100 px-3.5 py-3 text-[13px] font-medium text-navy-800">
                <Icon name="lightbulb" className="mt-px size-4 shrink-0" />
                {t.devHint}
              </p>
            ) : null}

            <form onSubmit={onVerify} className="space-y-4">
              <Field label={t.code} htmlFor="code" required>
                <Input
                  id="code"
                  name="code"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  pattern="\d{4,8}"
                  maxLength={8}
                  required
                  autoFocus
                  dir="ltr"
                  className="numeric text-center text-xl tracking-[0.4em]"
                />
              </Field>
              <Button type="submit" block size="lg" disabled={pending}>
                {pending ? '…' : t.verify}
              </Button>
            </form>

            <div className="flex items-center justify-between gap-3 text-[14px]">
              <button
                type="button"
                onClick={() => {
                  setSentTo(null);
                  setError(null);
                }}
                className="flex h-11 items-center font-semibold text-navy-600 underline-offset-4 hover:underline"
              >
                {t.change}
              </button>
              <button
                type="button"
                onClick={resend}
                disabled={cooldown > 0 || pending}
                className="flex h-11 items-center font-semibold text-navy-600 underline-offset-4 hover:underline disabled:text-ink-muted disabled:no-underline"
              >
                {cooldown > 0 ? t.resendIn(cooldown) : t.resend}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
