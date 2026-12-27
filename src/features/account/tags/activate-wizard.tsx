'use client';
import { useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Field, Input } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { PlateInput } from '@/components/ui/plate-input';
import { cn } from '@/lib/utils/cn';
import { lookupTag, createAsset, activateTag } from './actions';
import type { TagType } from './types';

/**
 * Activation, in three screens: the code, the thing it goes on, the PIN.
 *
 * The order matters and is not a preference: activate_tag will only accept
 * an asset that already exists, belongs to the caller and matches the tag's
 * type. Asking for the PIN first would fail every time.
 */

type Step = 'code' | 'asset' | 'pin' | 'done';

const COPY = {
  ar: {
    steps: ['الرمز', 'السيارة', 'التأكيد'],
    codeTitle: 'أدخل رمز الملصق',
    codeLede: 'الرمز مطبوع على بطاقة الملصق، من عشرة أحرف وأرقام.',
    code: 'رمز الملصق',
    next: 'التالي',
    back: 'رجوع',
    assetTitle: (n: string) => `أخبرنا عن ${n}`,
    assetLede: 'هذه المعلومات تساعد من يجد ملصقك. أنت تختار ما يظهر لاحقًا.',
    nickname: 'اسم مختصر',
    nicknameHint: 'لك وحدك، مثل «سيارة العمل».',
    make: 'الماركة',
    model: 'الموديل',
    colour: 'اللون',
    details: 'تفاصيل',
    plate: 'رقم اللوحة',
    pinTitle: 'أدخل رقم التعريف',
    pinLede: 'الرقم السري مطبوع على بطاقة منفصلة داخل العلبة. لا تضعه على الملصق.',
    pin: 'رقم التعريف',
    activate: 'تفعيل الملصق',
    doneTitle: 'تم التفعيل',
    doneLede: 'ملصقك يعمل الآن. جرّبه بإرسال تنبيه لنفسك.',
    testAlert: 'أرسل لي تنبيهًا تجريبيًا',
    goHome: 'الذهاب إلى ملصقاتي',
    attemptsLeft: (n: number) =>
      n === 1 ? 'بقيت محاولة واحدة قبل القفل لمدة ساعة.' : `بقيت ${n} محاولات.`,
    errors: {
      bad_code: 'تحقق من الرمز: عشرة أحرف وأرقام بدون مسافات.',
      not_found: 'لا يوجد ملصق بهذا الرمز. تحقق من البطاقة.',
      already_activated: 'هذا الملصق مُفعّل بالفعل. إن لم تكن أنت، تواصل معنا.',
      bad_pin: 'رقم التعريف أرقام فقط.',
      wrong_pin: 'رقم التعريف غير صحيح.',
      locked: 'تم قفل الملصق مؤقتًا بعد محاولات كثيرة. حاول بعد ساعة.',
      asset_mismatch: 'هذا الملصق لنوع مختلف. اختر العنصر المناسب.',
      nickname_required: 'أدخل اسمًا مختصرًا.',
      too_many_attempts: 'محاولات كثيرة. انتظر قليلًا.',
      not_signed_in: 'انتهت الجلسة. سجّل الدخول من جديد.',
      server_error: 'حدث خطأ. حاول مرة أخرى.',
    } as Record<string, string>,
  },
  en: {
    steps: ['Code', 'Vehicle', 'Confirm'],
    codeTitle: 'Enter the tag code',
    codeLede: 'It is printed on the tag card: ten letters and numbers.',
    code: 'Tag code',
    next: 'Next',
    back: 'Back',
    assetTitle: (n: string) => `Tell us about the ${n.toLowerCase()}`,
    assetLede:
      'This helps whoever finds your tag. You choose what is shown later.',
    nickname: 'Short name',
    nicknameHint: 'For you only, such as "work car".',
    make: 'Make',
    model: 'Model',
    colour: 'Colour',
    details: 'Details',
    plate: 'Plate number',
    pinTitle: 'Enter the PIN',
    pinLede:
      'The PIN is on a separate card inside the box. Never put it on the sticker.',
    pin: 'PIN',
    activate: 'Activate the tag',
    doneTitle: 'Activated',
    doneLede: 'Your tag is working. Try it by sending yourself an alert.',
    testAlert: 'Send me a test alert',
    goHome: 'Go to my tags',
    attemptsLeft: (n: number) =>
      n === 1 ? 'One try left before it locks for an hour.' : `${n} tries left.`,
    errors: {
      bad_code: 'Check the code: ten letters and numbers, no spaces.',
      not_found: 'No tag has that code. Check the card.',
      already_activated: 'This tag is already active. If that was not you, contact us.',
      bad_pin: 'The PIN is digits only.',
      wrong_pin: 'That PIN is not right.',
      locked: 'The tag is locked for a while after too many tries. Try in an hour.',
      asset_mismatch: 'This tag is for a different kind of thing. Pick the right one.',
      nickname_required: 'Give it a short name.',
      too_many_attempts: 'Too many attempts. Wait a little.',
      not_signed_in: 'The session ended. Sign in again.',
      server_error: 'Something went wrong. Try again.',
    } as Record<string, string>,
  },
};

type Found = { code: string; type: string; typeName: { ar: string; en: string } };

export function ActivateWizard({
  locale,
  types,
  initialCode,
}: {
  locale: string;
  types: TagType[];
  initialCode?: string;
}) {
  const ar = locale !== 'en';
  const t = COPY[ar ? 'ar' : 'en'];
  const router = useRouter();
  const [pending, start] = useTransition();

  const [step, setStep] = useState<Step>('code');
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);

  const [code, setCode] = useState(initialCode ?? '');
  const [found, setFound] = useState<Found | null>(null);
  const [assetId, setAssetId] = useState<string | null>(null);

  const tagType = found ? types.find((x) => x.key === found.type) : undefined;
  const fields = tagType?.fields ?? ['nickname'];

  function show(code: string) {
    setError(t.errors[code] ?? t.errors.server_error!);
  }

  function onCode(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    start(async () => {
      const res = await lookupTag({ code });
      if (!res.ok) return show(res.error);
      setFound(res.data);
      setStep('asset');
    });
  }

  function onAsset(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!found) return;
    const form = new FormData(e.currentTarget);
    setError(null);

    start(async () => {
      const res = await createAsset({
        type: found.type,
        nickname: String(form.get('nickname') ?? ''),
        make: String(form.get('make') ?? '') || undefined,
        model: String(form.get('model') ?? '') || undefined,
        colour: String(form.get('colour') ?? '') || undefined,
        details: String(form.get('details') ?? '') || undefined,
        plateDigits: plate.digits || undefined,
        plateLettersEn: plate.letters || undefined,
      });
      if (!res.ok) return show(res.error);
      setAssetId(res.data.id);
      setStep('pin');
    });
  }

  function onPin(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!found || !assetId) return;
    const pin = String(new FormData(e.currentTarget).get('pin') ?? '');
    setError(null);
    setNote(null);

    start(async () => {
      const res = await activateTag({ code: found.code, pin, assetId });
      if (!res.ok) {
        show(res.error);
        const left = (res as { attemptsLeft?: number }).attemptsLeft;
        if (typeof left === 'number' && left > 0) setNote(t.attemptsLeft(left));
        return;
      }
      setStep('done');
      router.refresh();
    });
  }

  const [plate, setPlate] = useState({ digits: '', letters: '' });
  const stepIndex = step === 'code' ? 0 : step === 'asset' ? 1 : 2;

  return (
    <div className="mx-auto w-full max-w-[32rem]">
      {step !== 'done' ? <Steps labels={t.steps} current={stepIndex} /> : null}

      <div className="mt-6 rounded-[22px] border border-line bg-white p-6 shadow-soft md:p-7">
        {error ? (
          <p
            role="alert"
            className="mb-5 flex items-start gap-2 rounded-xl bg-danger/10 px-3.5 py-3 text-[14px] font-medium text-danger"
          >
            <Icon name="alert" className="mt-px size-4 shrink-0" />
            <span>
              {error}
              {note ? <span className="mt-1 block font-normal">{note}</span> : null}
            </span>
          </p>
        ) : null}

        {step === 'code' ? (
          <form onSubmit={onCode} className="space-y-5">
            <Header title={t.codeTitle} lede={t.codeLede} icon="qr" />
            <Field label={t.code} htmlFor="code" required>
              <Input
                id="code"
                name="code"
                value={code}
                onChange={(e) => setCode(e.currentTarget.value.toUpperCase())}
                required
                autoFocus
                dir="ltr"
                autoCapitalize="characters"
                autoComplete="off"
                spellCheck={false}
                maxLength={16}
                className="numeric text-center text-lg tracking-[0.25em]"
              />
            </Field>
            <Button type="submit" block size="lg" disabled={pending || code.length < 6}>
              {pending ? '…' : t.next}
            </Button>
          </form>
        ) : null}

        {step === 'asset' && found ? (
          <form onSubmit={onAsset} className="space-y-5">
            <Header
              title={t.assetTitle(ar ? found.typeName.ar : found.typeName.en)}
              lede={t.assetLede}
              icon={tagType?.icon ?? 'tag'}
            />

            <Field label={t.nickname} htmlFor="nickname" hint={t.nicknameHint} required>
              <Input id="nickname" name="nickname" required autoFocus maxLength={60} />
            </Field>

            {fields.includes('make') ? (
              <div className="grid gap-4 sm:grid-cols-2">
                <Field label={t.make} htmlFor="make">
                  <Input id="make" name="make" maxLength={60} />
                </Field>
                <Field label={t.model} htmlFor="model">
                  <Input id="model" name="model" maxLength={60} />
                </Field>
              </div>
            ) : null}

            {fields.includes('colour') ? (
              <Field label={t.colour} htmlFor="colour">
                <Input id="colour" name="colour" maxLength={30} />
              </Field>
            ) : null}

            {fields.includes('plate') ? (
              <Field label={t.plate}>
                <div className="pt-1">
                  <PlateInput
                    digits={plate.digits}
                    letters={plate.letters}
                    onChange={setPlate}
                  />
                </div>
              </Field>
            ) : null}

            {fields.includes('details') ? (
              <Field label={t.details} htmlFor="details">
                <Input id="details" name="details" maxLength={200} />
              </Field>
            ) : null}

            <div className="flex gap-3">
              <Button
                type="button"
                variant="outline"
                size="lg"
                onClick={() => {
                  setStep('code');
                  setError(null);
                }}
              >
                {t.back}
              </Button>
              <Button type="submit" size="lg" className="flex-1" disabled={pending}>
                {pending ? '…' : t.next}
              </Button>
            </div>
          </form>
        ) : null}

        {step === 'pin' ? (
          <form onSubmit={onPin} className="space-y-5">
            <Header title={t.pinTitle} lede={t.pinLede} icon="key" />
            <Field label={t.pin} htmlFor="pin" required>
              <Input
                id="pin"
                name="pin"
                inputMode="numeric"
                pattern="\d{4,8}"
                maxLength={8}
                required
                autoFocus
                dir="ltr"
                autoComplete="off"
                className="numeric text-center text-xl tracking-[0.4em]"
              />
            </Field>
            <Button type="submit" block size="lg" disabled={pending}>
              {pending ? '…' : t.activate}
            </Button>
          </form>
        ) : null}

        {step === 'done' ? (
          <div className="space-y-5 text-center">
            <div className="mx-auto flex size-16 items-center justify-center rounded-full bg-success/15 text-success">
              <Icon name="check" className="size-9" />
            </div>
            <div>
              <h2 className="text-xl font-extrabold text-navy-900">{t.doneTitle}</h2>
              <p className="mt-1.5 text-[15px] leading-relaxed text-ink-muted">{t.doneLede}</p>
            </div>
            <div className="space-y-3">
              <Button asChild block size="lg">
                <a href={`/t/${found?.code ?? ''}`} target="_blank" rel="noreferrer">
                  {t.testAlert}
                </a>
              </Button>
              <Button asChild variant="outline" block size="lg">
                <a href={`/${locale}/account/tags`}>{t.goHome}</a>
              </Button>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}

function Header({ title, lede, icon }: { title: string; lede: string; icon: string }) {
  return (
    <div className="flex gap-3.5">
      <span className="flex size-11 shrink-0 items-center justify-center rounded-[14px] bg-navy-900 text-gold-500">
        <Icon name={icon} className="size-5" />
      </span>
      <div>
        <h2 className="text-lg font-extrabold text-navy-900">{title}</h2>
        <p className="mt-0.5 text-[14px] leading-relaxed text-ink-muted">{lede}</p>
      </div>
    </div>
  );
}

function Steps({ labels, current }: { labels: string[]; current: number }) {
  return (
    <ol className="flex items-center gap-2" aria-label="Progress">
      {labels.map((label, i) => (
        <li key={label} className="flex flex-1 items-center gap-2">
          <span
            className={cn(
              'flex size-7 shrink-0 items-center justify-center rounded-full text-[13px] font-bold',
              i < current && 'bg-success text-white',
              i === current && 'bg-navy-900 text-gold-500',
              i > current && 'bg-surface text-ink-muted',
            )}
            aria-current={i === current ? 'step' : undefined}
          >
            {i < current ? <Icon name="check" className="size-4" /> : i + 1}
          </span>
          <span
            className={cn(
              'hidden text-[13px] font-semibold sm:block',
              i === current ? 'text-navy-900' : 'text-ink-muted',
            )}
          >
            {label}
          </span>
          {i < labels.length - 1 ? (
            <span
              aria-hidden
              className={cn(
                'h-px flex-1 rounded',
                i < current ? 'bg-success' : 'bg-line',
              )}
            />
          ) : null}
        </li>
      ))}
    </ol>
  );
}
