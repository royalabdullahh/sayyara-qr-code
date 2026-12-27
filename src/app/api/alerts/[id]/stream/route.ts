import { currentAccount } from '@/features/account/auth/session';
import { getConversation } from '@/features/account/alerts/data';

/**
 * Live messages for one conversation.
 *
 * Polls the database on the server and pushes a frame only when something
 * changed, so an idle thread costs one query every two seconds and no
 * traffic at all.
 */

export const dynamic = 'force-dynamic';
export const runtime = 'nodejs';

const TICK_MS = 2000;
const MAX_MS = 5 * 60_000;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const account = await currentAccount();
  if (!account) return new Response('not_signed_in', { status: 401 });

  const first = await getConversation(account.userId, id);
  if (!first) return new Response('not_found', { status: 404 });

  const encoder = new TextEncoder();

  const stream = new ReadableStream({
    async start(controller) {
      const started = Date.now();
      let lastSeen = '';

      function send(event: string, data: unknown) {
        controller.enqueue(
          encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`),
        );
      }

      const close = () => {
        clearInterval(timer);
        try {
          controller.close();
        } catch {
          // Already closed by the client going away.
        }
      };

      // The browser aborts the fetch when the tab closes or navigates.
      request.signal.addEventListener('abort', close);

      send('messages', first.messages);
      lastSeen = fingerprint(first.messages);

      const timer = setInterval(async () => {
        if (request.signal.aborted) return close();

        // A stream is not held open indefinitely: the client reconnects,
        // which also recovers from a server restart.
        if (Date.now() - started > MAX_MS) {
          send('bye', {});
          return close();
        }

        try {
          const next = await getConversation(account.userId, id);
          if (!next) return close();

          const now = fingerprint(next.messages);
          if (now !== lastSeen) {
            lastSeen = now;
            send('messages', next.messages);
          } else {
            // A comment keeps intermediaries from timing the connection out.
            controller.enqueue(encoder.encode(': keep-alive\n\n'));
          }
        } catch {
          close();
        }
      }, TICK_MS);
    },
  });

  return new Response(stream, {
    headers: {
      'content-type': 'text/event-stream; charset=utf-8',
      'cache-control': 'no-store, no-transform, private',
      connection: 'keep-alive',
      // Tells nginx not to buffer, which would defeat the whole thing.
      'x-accel-buffering': 'no',
    },
  });
}

function fingerprint(messages: { id: number }[]): string {
  return `${messages.length}:${messages.at(-1)?.id ?? 0}`;
}
