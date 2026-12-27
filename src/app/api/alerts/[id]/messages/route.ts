import { NextResponse } from 'next/server';
import { currentAccount } from '@/features/account/auth/session';
import { getConversation } from '@/features/account/alerts/data';

/** Polling fallback for the thread, used when SSE cannot get through. */
export const dynamic = 'force-dynamic';

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  const account = await currentAccount();
  if (!account) return NextResponse.json({ error: 'not_signed_in' }, { status: 401 });

  const conversation = await getConversation(account.userId, id);
  if (!conversation) return NextResponse.json({ error: 'not_found' }, { status: 404 });

  return NextResponse.json(conversation.messages, {
    // A conversation must never sit in a shared cache.
    headers: { 'cache-control': 'no-store, private' },
  });
}
