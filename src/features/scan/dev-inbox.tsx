'use client';
import { useTransition, useState } from 'react';
import { useRouter } from 'next/navigation';
import { devReplyAsOwner } from './dev-actions';

/**
 * The mock WhatsApp message, with its three reply buttons working.
 *
 * This is how the whole loop is tested with two browser windows: scan in
 * one, press a button here, and watch the answer appear on the scan page.
 * Development only — the page that renders it 404s in production.
 */

const REPLIES = [
  { key: 'coming_now', label: 'Coming now' },
  { key: 'five_minutes', label: '5 minutes' },
  { key: 'cannot_come', label: "Can't come" },
] as const;

export function DevReplyButtons({
  sessionId,
  reason,
  tagCode,
}: {
  sessionId: string;
  reason: string;
  tagCode: string;
}) {
  const router = useRouter();
  const [pending, start] = useTransition();
  const [sent, setSent] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  return (
    <div className="rounded-[14px] border border-line bg-white p-4">
      <div className="flex items-baseline justify-between gap-3">
        <p className="font-semibold text-navy-900">{reason}</p>
        <code className="text-xs text-ink-muted">{tagCode}</code>
      </div>

      {error ? (
        <p className="mt-2 text-xs font-semibold text-danger">{error}</p>
      ) : null}

      {sent ? (
        <p className="mt-2 text-xs font-semibold text-success">Replied: {sent}</p>
      ) : (
        <div className="mt-3 flex flex-wrap gap-2">
          {REPLIES.map((r) => (
            <button
              key={r.key}
              type="button"
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await devReplyAsOwner({ sessionId, presetKey: r.key });
                  if (!res.ok) {
                    setError(res.error);
                    return;
                  }
                  setSent(r.label);
                  router.refresh();
                })
              }
              className="h-9 rounded-full border border-line bg-surface px-3 text-xs font-semibold text-navy-800 hover:bg-surface-2 disabled:opacity-50"
            >
              {r.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
