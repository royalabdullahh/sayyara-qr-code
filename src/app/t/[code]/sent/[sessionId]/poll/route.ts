import { NextResponse } from 'next/server';
import { visitorHoldsSession } from '@/features/scan/actions';
import { getVisitorSession } from '@/features/scan/session-data';

/** Live updates for the visitor. Polling, not SSE: see visitor-thread.tsx. */
export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ sessionId: string }> },
) {
  const { sessionId } = await params;

  if (!(await visitorHoldsSession(sessionId))) {
    return NextResponse.json({ error: 'not_found' }, { status: 404 });
  }

  const session = await getVisitorSession(sessionId);
  if (!session) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  return NextResponse.json(
    { messages: session.messages, status: session.deliveryStatus, closed: session.closed },
    { headers: { 'cache-control': 'no-store, private' } },
  );
}
