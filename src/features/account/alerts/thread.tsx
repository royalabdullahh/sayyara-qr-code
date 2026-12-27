'use client';
import { useEffect, useRef, useState, useTransition } from 'react';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/input';
import { Icon } from '@/components/ui/icon';
import { cn } from '@/lib/utils/cn';
import { reply, resolveSession, blockSender } from './actions';
import type { Message } from './data';

/**
 * The conversation, from the owner's side.
 *
 * Shared with the scan page, which renders the same messages for the
 * stranger: `side` decides which way round the bubbles sit, so neither end
 * needs its own copy of this.
 */

export type ThreadProps = {
  sessionId: string;
  messages: Message[];
  locale: string;
  /** Whose screen this is. The other side's messages sit opposite. */
  side: 'owner' | 'scanner';
  closed: boolean;
  presetLabels: Record<string, { ar: string; en: string }>;
};

const QUICK = [
  { key: 'coming_now', ar: 'قادم الآن', en: 'Coming now' },
  { key: 'five_minutes', ar: 'خلال ٥ دقائق', en: '5 minutes' },
  { key: 'cannot_come', ar: 'لا أستطيع الحضور', en: "Can't come" },
] as const;

const COPY = {
  ar: {
    placeholder: 'اكتب ردًا…',
    send: 'إرسال',
    closed: 'انتهت هذه المحادثة.',
    resolve: 'تم الحل',
    block: 'حظر المُرسِل',
    blockConfirm: 'حظر من فتح هذه المحادثة من استخدام هذا الملصق؟',
    system: 'النظام',
    error: 'تعذّر الإرسال. حاول مرة أخرى.',
    empty: 'اكتب شيئًا أو اختر ردًا سريعًا.',
  },
  en: {
    placeholder: 'Write a reply…',
    send: 'Send',
    closed: 'This conversation has ended.',
    resolve: 'Mark solved',
    block: 'Block sender',
    blockConfirm: 'Block whoever opened this conversation from using this tag?',
    system: 'System',
    error: 'Could not send. Try again.',
    empty: 'Write something or pick a quick reply.',
  },
};

export function Thread({
  sessionId,
  messages: initial,
  locale,
  side,
  closed,
  presetLabels,
}: ThreadProps) {
  const ar = locale !== 'en';
  const t = COPY[ar ? 'ar' : 'en'];
  const router = useRouter();
  const [pending, start] = useTransition();

  const [messages, setMessages] = useState(initial);
  const [body, setBody] = useState('');
  const [error, setError] = useState<string | null>(null);
  const endRef = useRef<HTMLDivElement>(null);

  // Live updates. Server-sent events where they work, polling where they do
  // not — a proxy that buffers SSE would otherwise leave the thread frozen.
  useEffect(() => {
    if (closed) return;
    let stopped = false;
    let poll: ReturnType<typeof setInterval> | null = null;

    const url = `/api/alerts/${sessionId}/stream`;
    const source = new EventSource(url);

    source.addEventListener('messages', (event) => {
      try {
        const next = JSON.parse((event as MessageEvent).data) as Message[];
        if (!stopped) setMessages(next);
      } catch {
        // A malformed frame is not worth tearing the stream down for.
      }
    });

    source.onerror = () => {
      source.close();
      if (stopped || poll) return;
      poll = setInterval(async () => {
        try {
          const res = await fetch(`/api/alerts/${sessionId}/messages`, {
            cache: 'no-store',
          });
          if (!res.ok) return;
          const next = (await res.json()) as Message[];
          if (!stopped) setMessages(next);
        } catch {
          // Offline: the next tick tries again.
        }
      }, 8000);
    };

    return () => {
      stopped = true;
      source.close();
      if (poll) clearInterval(poll);
    };
  }, [sessionId, closed]);

  useEffect(() => {
    endRef.current?.scrollIntoView({ block: 'nearest' });
  }, [messages.length]);

  function send(presetKey?: string) {
    const text = body.trim();
    if (!presetKey && !text) return setError(t.empty);
    setError(null);

    start(async () => {
      const res = await reply({
        sessionId,
        presetKey: presetKey as 'coming_now' | undefined,
        body: presetKey ? undefined : text,
      });
      if (!res.ok) return setError(t.error);
      setBody('');
      router.refresh();
    });
  }

  return (
    <div className="space-y-4">
      <ul className="space-y-3">
        {messages.map((m) => {
          const mine = m.sender === side;
          const system = m.sender === 'system';
          const label = m.presetKey ? presetLabels[m.presetKey] : undefined;
          const text = label ? (ar ? label.ar : label.en) : m.body;

          if (system) {
            return (
              <li key={m.id} className="text-center">
                <span className="inline-block rounded-full bg-surface px-3 py-1 text-[12px] font-semibold text-ink-muted">
                  {text ?? t.system}
                </span>
              </li>
            );
          }

          return (
            <li key={m.id} className={cn('flex', mine ? 'justify-end' : 'justify-start')}>
              <div
                className={cn(
                  'max-w-[85%] rounded-[18px] px-4 py-2.5 text-[15px] leading-relaxed',
                  mine
                    ? 'bg-navy-900 text-white'
                    : 'border border-line bg-white text-navy-900',
                )}
              >
                {text}
                <time
                  dateTime={m.createdAt}
                  className={cn(
                    'numeric mt-1 block text-[11px]',
                    mine ? 'text-white/60' : 'text-ink-muted',
                  )}
                >
                  {new Date(m.createdAt).toLocaleTimeString(ar ? 'ar-SA-u-nu-latn' : 'en-GB', {
                    hour: '2-digit',
                    minute: '2-digit',
                    timeZone: 'Asia/Riyadh',
                  })}
                </time>
              </div>
            </li>
          );
        })}
        <div ref={endRef} />
      </ul>

      {closed ? (
        <p className="rounded-xl bg-surface px-4 py-3 text-center text-[14px] font-medium text-ink-muted">
          {t.closed}
        </p>
      ) : (
        <div className="space-y-3 rounded-[18px] border border-line bg-white p-4">
          {error ? (
            <p role="alert" className="text-[14px] font-medium text-danger">
              {error}
            </p>
          ) : null}

          <div className="flex flex-wrap gap-2">
            {QUICK.map((q) => (
              <button
                key={q.key}
                type="button"
                disabled={pending}
                onClick={() => send(q.key)}
                className="flex h-11 items-center rounded-full border border-line bg-surface px-4 text-[14px] font-semibold text-navy-800 transition-colors hover:bg-surface-2 disabled:opacity-50"
              >
                {ar ? q.ar : q.en}
              </button>
            ))}
          </div>

          <Textarea
            value={body}
            onChange={(e) => setBody(e.currentTarget.value)}
            placeholder={t.placeholder}
            maxLength={500}
            rows={2}
            className="min-h-20"
          />

          <div className="flex items-center justify-between gap-3">
            <Button onClick={() => send()} disabled={pending}>
              <Icon name="message" />
              {pending ? '…' : t.send}
            </Button>

            {side === 'owner' ? (
              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={pending}
                  onClick={() =>
                    start(async () => {
                      await resolveSession({ sessionId });
                      router.refresh();
                    })
                  }
                  className="flex h-11 items-center text-[14px] font-semibold text-navy-600 hover:underline disabled:opacity-50"
                >
                  {t.resolve}
                </button>
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => {
                    if (!confirm(t.blockConfirm)) return;
                    start(async () => {
                      await blockSender({ sessionId });
                      router.refresh();
                    });
                  }}
                  className="flex h-11 items-center text-[14px] font-semibold text-danger hover:underline disabled:opacity-50"
                >
                  {t.block}
                </button>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
