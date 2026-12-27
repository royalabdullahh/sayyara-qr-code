import { notFound } from 'next/navigation';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';
import { DevReplyButtons } from '@/features/scan/dev-inbox';

export const dynamic = 'force-dynamic';

/**
 * Development only: what the system has queued and what the worker has
 * processed. Lets the whole messaging flow be checked without sending a
 * real WhatsApp message to anyone.
 */
export default async function OutboxPage() {
  if (process.env.NODE_ENV === 'production') notFound();

  let events: {
    id: number;
    topic: string;
    payload: unknown;
    priority: number;
    attempts: number;
    processed_at: string | null;
    created_at: string;
  }[] = [];

  if (hasSupabase() && hasServiceRole()) {
    const { data } = await adminClient()
      .from('outbox_events')
      .select('id, topic, payload, priority, attempts, processed_at, created_at')
      .order('id', { ascending: false })
      .limit(100)
      .overrideTypes<typeof events>();
    events = data ?? [];
  }

  // Open conversations, so the owner's reply buttons can be pressed here.
  let sessions: {
    id: string;
    reason: string;
    status: string;
    tag_code: string;
  }[] = [];

  if (hasSupabase() && hasServiceRole()) {
    const { data } = await adminClient()
      .from('contact_sessions')
      .select('id, reason, status, tags(code)')
      .in('status', ['open', 'delivered'])
      .order('created_at', { ascending: false })
      .limit(10)
      .overrideTypes<
        { id: string; reason: string; status: string; tags: { code: string } | null }[]
      >();

    sessions = (data ?? []).map((r) => ({
      id: r.id,
      reason: r.reason,
      status: r.status,
      tag_code: r.tags?.code ?? '',
    }));
  }

  let notifications: {
    id: string;
    dedupe_key: string;
    channel: string;
    template_key: string;
    status: string;
    last_error: string | null;
  }[] = [];

  if (hasSupabase() && hasServiceRole()) {
    const { data } = await adminClient()
      .from('notifications')
      .select('id, dedupe_key, channel, template_key, status, last_error')
      .order('created_at', { ascending: false })
      .limit(25)
      .overrideTypes<typeof notifications>();
    notifications = data ?? [];
  }

  return (
    <div className="mx-auto max-w-4xl p-6" dir="ltr">
      <h1 className="text-2xl font-extrabold text-navy-900">Outbox</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Events written by the database, claimed by the worker. Development only.
      </p>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-navy-900">Mock WhatsApp inbox</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Open conversations. Press a reply button and watch it appear on the
          scan page in another window.
        </p>

        {sessions.length === 0 ? (
          <p className="mt-3 rounded-[14px] border border-dashed border-line p-6 text-center text-sm text-ink-muted">
            No open conversations. Scan a tag at /t/CODE and send a message.
          </p>
        ) : (
          <div className="mt-3 space-y-3">
            {sessions.map((s) => (
              <DevReplyButtons
                key={s.id}
                sessionId={s.id}
                reason={s.reason}
                tagCode={s.tag_code}
              />
            ))}
          </div>
        )}
      </section>

      <section className="mt-8">
        <h2 className="text-lg font-bold text-navy-900">Messages sent</h2>
        <p className="mt-1 text-sm text-ink-muted">
          Read from notifications, not from the provider&apos;s memory: the
          worker is a separate process, so its in-memory log is not visible
          from here. Payloads never hold a phone number.
        </p>
        {notifications.length === 0 ? (
          <p className="mt-3 rounded-[14px] border border-dashed border-line p-6 text-center text-sm text-ink-muted">
            Nothing sent yet.
          </p>
        ) : (
          <ul className="mt-3 space-y-2">
            {notifications.map((m) => (
              <li key={m.id} className="rounded-[12px] border border-line bg-white p-3 text-sm">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="font-semibold text-navy-900">
                    {m.channel} · {m.template_key}
                  </span>
                  <span
                    className={
                      m.status === 'failed'
                        ? 'rounded-full bg-danger/10 px-2 py-0.5 text-xs font-bold text-danger'
                        : 'rounded-full bg-success/15 px-2 py-0.5 text-xs font-bold text-[#0f7a3d]'
                    }
                  >
                    {m.status}
                  </span>
                </div>
                <code className="mt-1 block text-xs text-ink-muted">{m.dedupe_key}</code>
                {m.last_error ? (
                  <p className="mt-1 text-xs font-semibold text-danger">{m.last_error}</p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>

      <h2 className="mt-10 text-lg font-bold text-navy-900">Events</h2>
      {events.length === 0 ? (
        <p className="mt-8 rounded-[14px] border border-dashed border-line p-8 text-center text-sm text-ink-muted">
          No events yet. Place an order to see one appear.
        </p>
      ) : (
        <table className="mt-6 w-full border-collapse text-left text-sm">
          <thead>
            <tr className="border-b border-line text-xs uppercase text-ink-muted">
              <th className="py-2 pe-3">ID</th>
              <th className="py-2 pe-3">Topic</th>
              <th className="py-2 pe-3">Pri</th>
              <th className="py-2 pe-3">Tries</th>
              <th className="py-2 pe-3">State</th>
              <th className="py-2">Created</th>
            </tr>
          </thead>
          <tbody>
            {events.map((e) => (
              <tr key={e.id} className="border-b border-line/60">
                <td className="py-2 pe-3 tabular-nums">{e.id}</td>
                <td className="py-2 pe-3 font-semibold text-navy-900">{e.topic}</td>
                <td className="py-2 pe-3 tabular-nums">{e.priority}</td>
                <td className="py-2 pe-3 tabular-nums">{e.attempts}</td>
                <td className="py-2 pe-3">
                  <span
                    className={
                      e.processed_at
                        ? 'rounded-full bg-success/15 px-2 py-0.5 text-xs font-bold text-[#0f7a3d]'
                        : 'rounded-full bg-gold-100 px-2 py-0.5 text-xs font-bold text-navy-800'
                    }
                  >
                    {e.processed_at ? 'done' : 'pending'}
                  </span>
                </td>
                <td className="py-2 text-xs text-ink-muted tabular-nums">
                  {new Date(e.created_at).toISOString().slice(0, 19).replace('T', ' ')}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}
