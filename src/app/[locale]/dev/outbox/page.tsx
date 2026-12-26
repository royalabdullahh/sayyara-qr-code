import { notFound } from 'next/navigation';
import { adminClient } from '@/lib/supabase/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';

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

  return (
    <div className="mx-auto max-w-4xl p-6" dir="ltr">
      <h1 className="text-2xl font-extrabold text-navy-900">Outbox</h1>
      <p className="mt-1 text-sm text-ink-muted">
        Events written by the database, claimed by the worker. Development only.
      </p>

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
