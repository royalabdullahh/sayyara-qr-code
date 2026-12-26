import { NextResponse } from 'next/server';
import { hasServiceRole, hasSupabase } from '@/lib/env';

export const dynamic = 'force-dynamic';

/** Liveness and a quick view of which integrations are configured. */
export async function GET() {
  return NextResponse.json(
    {
      status: 'ok',
      time: new Date().toISOString(),
      checks: {
        supabase: hasSupabase(),
        serviceRole: hasServiceRole(),
        redis: Boolean(process.env.REDIS_URL),
      },
    },
    { headers: { 'cache-control': 'no-store' } },
  );
}
