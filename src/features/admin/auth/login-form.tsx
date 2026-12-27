'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { signIn, verifyMfa, startEnrol } from './actions';

type Step = 'password' | 'mfa' | 'enrol';

const COPY = {
  ar: {
    title: 'لوحة التحكم',
    subtitle: 'الدخول لفريق العمل فقط',
    email: 'البريد الإلكتروني',
    password: 'كلمة المرور',
    submit: 'تسجيل الدخول',
    mfaTitle: 'رمز التحقق',
    mfaHint: 'افتح تطبيق المصادقة وأدخل الرقم المكوّن من ستة أرقام.',
    code: 'الرمز',
    verify: 'تأكيد',
    enrolTitle: 'فعّل المصادقة الثنائية',
    enrolHint:
      'امسح هذا الرمز بتطبيق مصادقة مثل Google Authenticator أو 1Password، ثم أدخل الرقم الذي يظهر.',
    manual: 'أو أدخل هذا المفتاح يدويًا',
    back: 'رجوع',
    errors: {
      bad_credentials: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
      not_staff: 'هذا الحساب ليس حساب موظف.',
      too_many_attempts: 'محاولات كثيرة. انتظر عشر دقائق.',
      bad_code: 'الرمز غير صحيح أو انتهت صلاحيته.',
      no_factor: 'لا يوجد تطبيق مصادقة مسجّل.',
      challenge_failed: 'تعذّر بدء التحقق. حاول مرة أخرى.',
      enrol_failed: 'تعذّر إنشاء الرمز. حاول مرة أخرى.',
      not_signed_in: 'انتهت الجلسة. سجّل الدخول من جديد.',
      server_error: 'حدث خطأ. حاول مرة أخرى.',
    } as Record<string, string>,
  },
  en: {
    title: 'Admin',
    subtitle: 'Staff sign-in only',
    email: 'Email',
    password: 'Password',
    submit: 'Sign in',
    mfaTitle: 'Verification code',
    mfaHint: 'Open your authenticator app and enter the six-digit number.',
    code: 'Code',
    verify: 'Verify',
    enrolTitle: 'Set up two-factor',
    enrolHint:
      'Scan this with an authenticator app such as Google Authenticator or 1Password, then enter the number it shows.',
    manual: 'Or enter this key by hand',
    back: 'Back',
    errors: {
      bad_credentials: 'That email or password is not right.',
      not_staff: 'This account is not a staff account.',
      too_many_attempts: 'Too many attempts. Wait ten minutes.',
      bad_code: 'That code is wrong or has expired.',
      no_factor: 'No authenticator app is registered.',
      challenge_failed: 'Could not start the check. Try again.',
      enrol_failed: 'Could not make the code. Try again.',
      not_signed_in: 'The session ended. Sign in again.',
      server_error: 'Something went wrong. Try again.',
    } as Record<string, string>,
  },
};

export function LoginForm({ locale, initialStep }: { locale: string; initialStep?: string }) {
  const t = COPY[locale === 'en' ? 'en' : 'ar'];
  const router = useRouter();
  const [pending, start] = useTransition();

  const [step, setStep] = useState<Step>(initialStep === 'mfa' ? 'mfa' : 'password');
  const [error, setError] = useState<string | null>(null);
  const [enrol, setEnrol] = useState<{ factorId: string; qr: string; secret: string } | null>(
    null,
  );

  function show(code: string) {
    setError(t.errors[code] ?? t.errors.server_error!);
  }

  function onPassword(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const form = new FormData(e.currentTarget);
    setError(null);
    start(async () => {
      const res = await signIn({
        email: String(form.get('email') ?? ''),
        password: String(form.get('password') ?? ''),
      });
      if (!res.ok) return show(res.error);

      if (res.data.next === 'done') {
        router.replace(`/${locale}/admin`);
        router.refresh();
      } else if (res.data.next === 'mfa') {
        setStep('mfa');
      } else {
        const made = await startEnrol();
        if (!made.ok) return show(made.error);
        setEnrol(made.data);
        setStep('enrol');
      }
    });
  }

  function onCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const code = String(new FormData(e.currentTarget).get('code') ?? '');
    setError(null);
    start(async () => {
      const res = await verifyMfa({ code, factorId: enrol?.factorId });
      if (!res.ok) return show(res.error);
      router.replace(`/${locale}/admin`);
      router.refresh();
    });
  }

  return (
    <div className="w-full max-w-[26rem]">
      <div className="mb-8 text-center">
        <div className="mx-auto mb-4 flex size-14 items-center justify-center rounded-2xl bg-gold-500 text-navy-900">
          <Icon name="qr" className="size-7" />
        </div>
        <h1 className="text-2xl font-extrabold text-white">{t.title}</h1>
        <p className="mt-1 text-sm text-white/60">{t.subtitle}</p>
      </div>

      <div className="glass-dark rounded-[22px] p-6 md:p-7">
        {error ? (
          <p
            role="alert"
            className="mb-5 flex items-start gap-2 rounded-xl bg-danger/15 px-3.5 py-3 text-[14px] font-medium text-[#ffb4b4]"
          >
            <Icon name="alert" className="mt-px size-4 shrink-0" />
            {error}
          </p>
        ) : null}

        {step === 'password' ? (
          <form onSubmit={onPassword} className="space-y-4">
            <Field label={t.email} htmlFor="email" required>
              <Input
                id="email"
                name="email"
                type="email"
                autoComplete="username"
                required
                dir="ltr"
                autoFocus
              />
            </Field>
            <Field label={t.password} htmlFor="password" required>
              <Input
                id="password"
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </Field>
            <Button type="submit" block size="lg" disabled={pending}>
              {pending ? '…' : t.submit}
            </Button>
          </form>
        ) : null}

        {step === 'enrol' && enrol ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-white">{t.enrolTitle}</h2>
              <p className="mt-1 text-[14px] leading-relaxed text-white/70">{t.enrolHint}</p>
            </div>
            {/* Supabase returns the QR as an SVG data URL. */}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={enrol.qr}
              alt=""
              width={200}
              height={200}
              className="mx-auto rounded-xl bg-white p-3"
            />
            <details className="text-[13px] text-white/60">
              <summary className="cursor-pointer select-none">{t.manual}</summary>
              <code dir="ltr" className="mt-2 block break-all rounded-lg bg-black/30 p-3 text-white/85">
                {enrol.secret}
              </code>
            </details>
            <CodeForm t={t} onSubmit={onCode} pending={pending} />
          </div>
        ) : null}

        {step === 'mfa' ? (
          <div className="space-y-5">
            <div>
              <h2 className="text-lg font-bold text-white">{t.mfaTitle}</h2>
              <p className="mt-1 text-[14px] leading-relaxed text-white/70">{t.mfaHint}</p>
            </div>
            <CodeForm t={t} onSubmit={onCode} pending={pending} />
          </div>
        ) : null}
      </div>
    </div>
  );
}

function CodeForm({
  t,
  onSubmit,
  pending,
}: {
  t: (typeof COPY)['ar'];
  onSubmit: (e: React.FormEvent<HTMLFormElement>) => void;
  pending: boolean;
}) {
  return (
    <form onSubmit={onSubmit} className="space-y-4">
      <Field label={t.code} htmlFor="code" required>
        <Input
          id="code"
          name="code"
          inputMode="numeric"
          autoComplete="one-time-code"
          pattern="\d{6}"
          maxLength={6}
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
  );
}
