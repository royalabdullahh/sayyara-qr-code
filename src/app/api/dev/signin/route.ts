import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';
import { userClient } from '@/lib/supabase/server';

/**
 * Signs in as the test customer. Development only.
 *
 * A Supabase magic link works once and expires in an hour, which makes it a
 * poor way to hand someone a login they will open repeatedly. This uses the
 * password the test script sets, so it can be used as often as needed.
 *
 * It is a Route Handler rather than a page on purpose: cookies().set()
 * throws inside a Server Component, so a page could sign in and then lose
 * the session it had just created.
 *
 * Returns 404 in production, and will only ever sign in as the one test
 * address, so there is no route here to a real customer's data.
 */

export const dynamic = 'force-dynamic';

const TEST_EMAIL = 'test.customer@sayyaraqr.invalid';
const TEST_PASSWORD = 'TestCustomer!2026';

export async function GET(request: Request) {
  if (process.env.NODE_ENV === 'production') {
    return new NextResponse('Not found', { status: 404 });
  }

  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !serviceKey) {
    return new NextResponse('Supabase is not configured.', { status: 500 });
  }

  const locale = new URL(request.url).searchParams.get('locale') === 'en' ? 'en' : 'ar';

  const admin = createClient(url, serviceKey, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  const { data: list } = await admin.auth.admin.listUsers({ page: 1, perPage: 1000 });
  const user = list?.users.find((u) => u.email === TEST_EMAIL);

  if (!user) {
    return new NextResponse(
      'No test customer yet. Run:  pnpm customer:make-test',
      { status: 404, headers: { 'content-type': 'text/plain; charset=utf-8' } },
    );
  }

  // The password is reset on every visit, so this keeps working even if the
  // account was made before the script set one, or it was changed since.
  await admin.auth.admin.updateUserById(user.id, { password: TEST_PASSWORD });

  const sb = await userClient();
  const { error } = await sb.auth.signInWithPassword({
    email: TEST_EMAIL,
    password: TEST_PASSWORD,
  });

  if (error) {
    return new NextResponse(`Could not sign in: ${error.message}`, {
      status: 500,
      headers: { 'content-type': 'text/plain; charset=utf-8' },
    });
  }

  return NextResponse.redirect(new URL(`/${locale}/account`, request.url));
}
