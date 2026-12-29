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
    <section
      id="demo"
      className="section fade-down relative overflow-hidden bg-navy-950 text-white"
    >
      <div
        aria-hidden
        className="absolute inset-0 bg-[radial-gradient(100%_80%_at_50%_0%,#16304f_0%,#0a1728_50%,#060f1d_100%)]"
      />
      <div
        aria-hidden
        className="absolute start-1/2 top-1/3 size-[36rem] -translate-x-1/2 rounded-full bg-[radial-gradient(circle,rgb(245_212_88_/_0.10),transparent_65%)] blur-3xl motion-safe:animate-[breathe_7s_ease-in-out_infinite]"
      />

      <div className="container-site relative">
        <div className="mb-12 text-center md:mb-16">
          <span className="glass-dark inline-flex items-center gap-2 rounded-full px-4 py-1.5 text-[12px] font-bold uppercase tracking-[0.16em] text-gold-400">
            {locale === 'ar' ? 'تجربة حية' : 'Live demo'}
          </span>
          <h2 className="mt-4 text-[30px] leading-tight md:text-[42px]">{t('title')}</h2>
          <p className="mx-auto mt-2 max-w-xl text-[15px] text-white/75 md:text-base">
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
            className="relative flex items-center justify-center gap-2 md:h-[420px] md:flex-col"
          >
            <span className="relative h-px w-14 overflow-hidden bg-white/15 md:h-20 md:w-px">
              {stage !== 'idle' ? (
                <span className="absolute inset-0 animate-[shimmer_1.4s_linear_infinite] bg-[linear-gradient(90deg,transparent,var(--color-gold-400),transparent)] bg-[length:200%_100%] md:bg-[linear-gradient(180deg,transparent,var(--color-gold-400),transparent)] md:bg-[length:100%_200%]" />
              ) : null}
            </span>

            <span
              className={cn(
                'relative grid size-12 place-items-center rounded-full border transition-all duration-500',
                stage === 'idle'
                  ? 'border-white/15 bg-white/5 text-white/40'
                  : 'border-gold-500 bg-gold-500 text-navy-900 shadow-[var(--shadow-gold)]',
              )}
            >
              {stage !== 'idle' ? (
                <span className="absolute inset-0 animate-[pulse-ring_2s_ease-out_infinite] rounded-full bg-gold-400/40" />
              ) : null}
              <ShieldCheck className="size-5" />
            </span>

            <span className="relative h-px w-14 overflow-hidden bg-white/15 md:h-20 md:w-px">
              {stage === 'replied' ? (
                <span className="absolute inset-0 animate-[shimmer_1.4s_linear_infinite] bg-[linear-gradient(90deg,transparent,var(--color-gold-400),transparent)] bg-[length:200%_100%] md:bg-[linear-gradient(180deg,transparent,var(--color-gold-400),transparent)] md:bg-[length:100%_200%]" />
              ) : null}
            </span>
          </div>

          {/* ---------------- Owner's phone ---------------- */}
          <PhoneFrame label={t('ownerLabel')} tone="dark">
            <div className="flex h-full flex-col gap-3 p-4">
              {stage === 'idle' ? (
                /*
                 * A waiting lock screen rather than an empty box.
                 *
                 * PhoneFrame holds a 380px minimum, so an idle phone with a
                 * single icon in it read as a large void on a narrow screen.
                 * This fills the space with something that looks like the
                 * thing it is about to become.
                 */
                <div className="flex flex-1 flex-col items-center justify-center gap-4 text-center">
                  <span className="relative grid size-16 place-items-center">
                    {/* Two rings pulsing outwards: the clearest "waiting"
                        there is, and it costs one element each. */}
                    <span
                      aria-hidden
                      className="absolute inset-0 rounded-full border border-gold-500/30 motion-safe:animate-[pulse-ring_2.4s_ease-out_infinite]"
                    />
                    <span
                      aria-hidden
                      className="absolute inset-0 rounded-full border border-gold-500/20 motion-safe:animate-[pulse-ring_2.4s_ease-out_infinite_800ms]"
                    />
                    <span className="grid size-12 place-items-center rounded-full bg-white/10">
                      <BellRing className="size-6 text-gold-500" aria-hidden />
                    </span>
                  </span>

                  <p className="max-w-[16rem] text-[13px] leading-relaxed text-white/70">
                    {t('subtitle')}
                  </p>

                  {/* Placeholder rows, so the panel has the shape of an
                      inbox before anything arrives. */}
                  <div aria-hidden className="w-full space-y-2 px-1 pt-1">
                    {[0, 1, 2].map((i) => (
                      <div
                        key={i}
                        className="flex items-center gap-2.5 rounded-[14px] border border-white/5 bg-white/[0.03] p-2.5"
                        style={{ opacity: 1 - i * 0.28 }}
                      >
                        <span className="size-7 shrink-0 rounded-full bg-white/10" />
                        <span className="flex-1 space-y-1.5">
                          <span className="block h-2 w-2/3 rounded-full bg-white/10" />
                          <span className="block h-2 w-1/3 rounded-full bg-white/[0.07]" />
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              ) : (
                <>
                  {/* Incoming alert */}
                  <div
                    className={cn(
                      'rounded-[16px] border border-white/10 bg-white/5 p-3 transition-all duration-500',
                      stage === 'sending'
                        ? 'translate-y-2 scale-[0.98] opacity-60'
                        : 'translate-y-0 scale-100 opacity-100',
                    )}
                  >
                    <div className="flex items-center gap-2">
                      <span className="grid size-6 place-items-center rounded-full bg-gold-500">
                        <BellRing className="size-3 text-navy-900" aria-hidden />
                      </span>
                      <span className="text-[11px] font-bold uppercase tracking-wide text-gold-500">
                        SAYYARAQR
                      </span>
                      <span className="ms-auto text-[10px] text-white/70">
                        {stage === 'sending' ? t('sending') : t('delivered')}
                      </span>
                    </div>
                    <p className="mt-2 text-[13px] leading-relaxed text-white/90">{alertText}</p>
                    <div className="mt-2 flex items-center gap-1 text-white/70">
                      {stage === 'sending' ? (
                        <Check className="size-3" aria-hidden />
                      ) : (
                        <CheckCheck className="size-3 text-success" aria-hidden />
                      )}
                    </div>
                  </div>

                  {/* The owner's reply travels back */}
                  {stage === 'replied' ? (
                    <div className="ms-auto max-w-[85%] animate-[rise_0.45s_var(--ease-spring)_both] rounded-[16px] rounded-ee-sm bg-gold-500 p-3 text-navy-900 shadow-[var(--shadow-gold)]">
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
