'use client';
import { useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { CheckCircle2, Loader2, Lock, Send, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { PlateDisplay } from '@/components/ui/plate-input';
import { Logo } from '@/components/brand/logo';
import { ReasonGrid, type Reason } from './reason-grid';
import type { I18nText } from '@/lib/supabase/types';

export type ScanTarget = {
  title: I18nText;
  icon: string;
  /** Only the fields the owner allows a stranger to see. */
  details: Record<string, string>;
  reasons: Reason[];
  allowMessage: boolean;
  allowPhoto: boolean;
  statusMessage?: string | null;
};

/**
 * What a person sees after scanning a tag.
 *
 * The same component serves the real /t/[code] page and the /demo page;
 * `onSend` is what differs. Nothing here ever displays the owner's name
 * or phone number — only what tag_types.public_fields permits.
 */
export function ScanPage({
  target,
  onSend,
  demo,
}: {
  target: ScanTarget;
  /** Resolves when the alert has been accepted. */
  onSend: (reason: string, note: string) => Promise<void>;
  /** Shows a "this is a demonstration" ribbon. */
  demo?: boolean;
}) {
  const t = useTranslations('scan');
  const locale = useLocale() as 'ar' | 'en';

  const [reason, setReason] = useState<string | null>(null);
  const [note, setNote] = useState('');
  const [sending, setSending] = useState(false);
  const [sent, setSent] = useState(false);

  async function send() {
    if (!reason || sending) return;
    setSending(true);
    try {
      await onSend(reason, note);
      setSent(true);
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="mx-auto w-full max-w-md px-4 py-6">
      <div className="mb-5 flex items-center justify-between">
        <Logo />
        {demo ? (
          <span className="rounded-full bg-gold-100 px-3 py-1 text-[12px] font-bold text-navy-800">
            {locale === 'ar' ? 'عرض توضيحي' : 'Demo'}
          </span>
        ) : null}
      </div>

      {sent ? (
        <div className="rounded-[22px] border border-success/30 bg-success/5 p-7 text-center">
          <CheckCircle2 className="mx-auto size-12 text-[#0f7a3d]" aria-hidden />
          <h1 className="mt-4 text-[22px] font-extrabold text-navy-900">{t('sent')}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{t('sentBody')}</p>
          <Button
            variant="outline"
            className="mt-6"
            onClick={() => {
              setSent(false);
              setReason(null);
              setNote('');
            }}
          >
            {locale === 'ar' ? 'إرسال رسالة أخرى' : 'Send another'}
          </Button>
        </div>
      ) : (
        <>
          {/* Who this tag belongs to — as little as possible */}
          <header className="rounded-[22px] border border-line bg-white p-5">
            <div className="flex items-center gap-3">
              <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface">
                <Icon name={target.icon} className="size-6 text-navy-700" />
              </span>
              <div className="min-w-0">
                <h1 className="text-[18px] font-extrabold leading-tight text-navy-900">
                  {target.title[locale]}
                </h1>
                {target.details.make || target.details.model ? (
                  <p className="mt-0.5 truncate text-[14px] text-ink-muted">
                    {[target.details.make, target.details.model, target.details.colour]
                      .filter(Boolean)
                      .join(' · ')}
                  </p>
                ) : null}
              </div>
            </div>

            {target.details.plate_masked ? (
              <div className="mt-4">
                <PlateDisplay
                  digits={target.details.plate_masked}
                  lettersLatin={target.details.plate_letters_en}
                  lettersArabic={target.details.plate_letters_ar}
                />
              </div>
            ) : null}

            {target.statusMessage ? (
              <p className="mt-4 rounded-[12px] bg-gold-100 p-3 text-[14px] font-medium text-navy-800">
                {target.statusMessage}
              </p>
            ) : null}
          </header>

          <section className="mt-5">
            <h2 className="mb-3 text-[15px] font-bold text-navy-900">{t('chooseReason')}</h2>
            <ReasonGrid
              reasons={target.reasons}
              locale={locale}
              onPick={setReason}
              selected={reason}
              disabled={!target.allowMessage}
            />
          </section>

          {reason ? (
            <section className="mt-5">
              <label htmlFor="note" className="mb-2 block text-[14px] font-bold text-navy-900">
                {t('addNote')}
              </label>
              <Textarea
                id="note"
                rows={3}
                maxLength={300}
                value={note}
                onChange={(e) => setNote(e.target.value)}
                placeholder={t('notePlaceholder')}
              />

              <Button block size="lg" className="mt-4" onClick={send} disabled={sending}>
                {sending ? (
                  <Loader2 className="size-5 animate-spin" aria-hidden />
                ) : (
                  <Send className="flip-rtl size-5" aria-hidden />
                )}
                <span>{sending ? t('sending') : t('send')}</span>
              </Button>
            </section>
          ) : null}

          <p className="mt-6 flex items-center justify-center gap-2 text-center text-[13px] text-ink-muted">
            <Lock className="size-3.5 shrink-0" aria-hidden />
            {t('privacyNote')}
          </p>

          <p className="mt-3 flex items-center justify-center gap-1.5 text-[12px] text-ink-muted/70">
            <ShieldCheck className="size-3.5" aria-hidden />
            SAYYARAQR
          </p>
        </>
      )}
    </div>
  );
}
