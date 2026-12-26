'use client';
import { useEffect, useRef, useState } from 'react';
import { useTranslations, useLocale } from 'next-intl';
import { BellRing, Check, CheckCheck, Lock, RotateCcw, ShieldCheck } from 'lucide-react';
import { PhoneFrame } from '@/features/scan/components/phone-frame';
import { ReasonGrid, type Reason } from '@/features/scan/components/reason-grid';
import { Button } from '@/components/ui/button';
import { Icon } from '@/components/ui/icon';
import { PlateDisplay } from '@/components/ui/plate-input';
import { cn } from '@/lib/utils/cn';
import type { I18nText } from '@/lib/supabase/types';

type Stage = 'idle' | 'sending' | 'delivered' | 'replied';

/**
 * The homepage's centrepiece: tap a reason on the left phone and watch the
 * alert arrive on the right one, then the owner's reply come back.
 *
 * It uses the same ReasonGrid the real scan page uses, so this is the
 * product running on fake data, not a drawing of it.
 */
export function LiveDemo({
  reasons,
  messages,
}: {
  reasons: Reason[];
  /** reason key -> the text the owner receives, from contact_reasons. */
  messages: Record<string, I18nText>;
}) {
  const t = useTranslations('demo');
  const locale = useLocale() as 'ar' | 'en';
  const [picked, setPicked] = useState<string | null>(null);
  const [stage, setStage] = useState<Stage>('idle');
  const timers = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Any pending step is cancelled on unmount or on a restart, so a fast
  // double tap can never leave two timelines running at once.
  function clearTimers() {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  }
  useEffect(() => clearTimers, []);

  function run(key: string) {
    clearTimers();
    setPicked(key);
    setStage('sending');
    timers.current.push(setTimeout(() => setStage('delivered'), 900));
    timers.current.push(setTimeout(() => setStage('replied'), 2200));
  }

  function reset() {
    clearTimers();
    setPicked(null);
    setStage('idle');
  }

  const alertText = picked ? messages[picked]?.[locale] : null;

  return (
    <section id="demo" className="section bg-navy-900 text-white">
      <div className="container-site">
        <div className="mb-10 text-center md:mb-14">
          <h2 className="text-[26px] leading-tight md:text-[38px]">{t('title')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-[15px] text-white/65 md:text-base">
            {t('subtitle')}
          </p>
        </div>

        <div className="mx-auto grid max-w-4xl items-start gap-8 md:grid-cols-[1fr_auto_1fr] md:gap-4">
          {/* ---------------- Scanner's phone ---------------- */}
          <PhoneFrame label={t('scannerLabel')}>
            <div className="flex h-full flex-col p-4">
              <div className="flex items-center gap-2 border-b border-line pb-3">
                <div className="grid size-8 place-items-center rounded-full bg-surface">
                  <Icon name="car" className="size-4 text-navy-700" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-[13px] font-bold text-navy-900">{t('scanTitle')}</p>
                  <PlateDisplay digits="••47" lettersLatin="RSK" className="mt-1 scale-[0.72] origin-start" />
                </div>
              </div>

              <p className="py-3 text-[12px] font-semibold text-ink-muted">
                {useTranslations('scan')('chooseReason')}
              </p>

              <ReasonGrid
                reasons={reasons.slice(0, 6)}
                locale={locale}
                onPick={run}
                selected={picked}
                compact
              />

              <div className="mt-auto flex items-center justify-center gap-1.5 pt-4 text-[11px] text-ink-muted">
                <Lock className="size-3" aria-hidden />
                {t('noNumber')}
              </div>
            </div>
          </PhoneFrame>

          {/* ---------------- The journey ---------------- */}
          <div
            aria-hidden
            className="flex items-center justify-center gap-2 md:h-[420px] md:flex-col"
          >
            <span className="h-px w-10 bg-white/20 md:h-16 md:w-px" />
            <span
              className={cn(
                'grid size-11 place-items-center rounded-full border transition-all duration-320',
                stage === 'idle'
                  ? 'border-white/15 bg-white/5 text-white/40'
                  : 'border-gold-500 bg-gold-500 text-navy-900',
              )}
            >
              <ShieldCheck className="size-5" />
            </span>
            <span className="h-px w-10 bg-white/20 md:h-16 md:w-px" />
          </div>

          {/* ---------------- Owner's phone ---------------- */}
          <PhoneFrame label={t('ownerLabel')} tone="dark">
            <div className="flex h-full flex-col gap-3 p-4">
              {stage === 'idle' ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-3 text-center">
                  <BellRing className="size-9 text-white/20" aria-hidden />
                  <p className="text-[13px] text-white/40">{t('subtitle')}</p>
                </div>
              ) : (
                <>
                  {/* Incoming alert */}
                  <div
                    className={cn(
                      'rounded-[16px] border border-white/10 bg-white/5 p-3 transition-all duration-320',
                      stage === 'sending' ? 'translate-y-1 opacity-60' : 'translate-y-0 opacity-100',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="grid size-6 place-items-center rounded-full bg-gold-500">
                        <BellRing className="size-3 text-navy-900" aria-hidden />
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wide text-gold-500">
                        SAYYARAQR
                      </span>
                      <span className="ms-auto text-[10px] text-white/40">
                        {stage === 'sending' ? t('sending') : t('delivered')}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-white/90">{alertText}</p>
                    <div className="mt-2 flex items-center gap-1 text-white/40">
                      {stage === 'sending' ? (
                        <Check className="size-3" aria-hidden />
                      ) : (
                        <CheckCheck className="size-3 text-success" aria-hidden />
                      )}
                    </div>
                  </div>

                  {/* The owner's reply travels back */}
                  {stage === 'replied' ? (
                    <div className="ms-auto max-w-[85%] rounded-[16px] rounded-ee-sm bg-gold-500 p-3 text-navy-900">
                      <p className="text-[10px] font-bold uppercase tracking-wide opacity-70">
                        {t('replyLabel')}
                      </p>
                      <p className="mt-1 text-[13px] font-semibold leading-relaxed">
                        {t('ownerReply')}
                      </p>
                    </div>
                  ) : null}

                  <div className="mt-auto flex justify-center pt-3">
                    <Button
                      variant="onDark"
                      size="sm"
                      onClick={reset}
                      className="text-[12px]"
                    >
                      <RotateCcw className="size-3.5" aria-hidden />
                      {t('reset')}
                    </Button>
                  </div>
                </>
              )}
            </div>
          </PhoneFrame>
        </div>

        {/* A live region, so the demo is followable without sight. */}
        <p aria-live="polite" className="sr-only">
          {stage === 'sending'
            ? t('sending')
            : stage === 'delivered'
              ? t('delivered')
              : stage === 'replied'
                ? t('ownerReply')
                : ''}
        </p>
      </div>
    </section>
  );
}
