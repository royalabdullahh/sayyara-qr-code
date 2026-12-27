/**
 * pnpm customer:make-test — a customer account with tags, ready to sign in.
 *
 * The portal signs people in with a one-time code sent by SMS, which there
 * is no provider for yet. This creates the account with a known password
 * instead and prints a magic link that signs you straight in, so the whole
 * portal can be used before a single SMS contract is signed.
 *
 *   pnpm customer:make-test              make it
 *   pnpm customer:make-test --remove     take it and everything it owns away
 *   pnpm customer:make-test --phone=5xxxxxxxx
 */
import { config as loadEnv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import crypto from 'node:crypto';

loadEnv({ path: '.env.local' });
loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
const pepper = process.env.TAG_PIN_PEPPER;

if (!url || !key) {
  console.error('\n  Missing Supabase settings in .env.local.\n');
  process.exit(1);
}
if (!pepper) {
  console.error('\n  TAG_PIN_PEPPER is missing; tags could not be activated.\n');
  process.exit(1);
}

const sb = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

const arg = (name: string) =>
  process.argv.find((a) => a.startsWith(`--${name}=`))?.split('=')[1];

/** Everything this script makes is marked, so --remove is exact. */
const MARK = 'TEST';
const DEFAULT_PHONE = '+966500000001';
const EMAIL = 'test.customer@sayyaraqr.invalid';

const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function tagCode(): string {
  const bytes = crypto.randomBytes(10);
  let out = '';
  for (let i = 0; i < 10; i += 1) out += ALPHABET[bytes[i]! % 32];
  return MARK + out.slice(4);
}

function hmacPin(code: string, pin: string): string {
  return crypto.createHmac('sha256', pepper!).update(`${code.toUpperCase()}:${pin}`).digest('hex');
}

async function findUser(phone: string): Promise<string | undefined> {
  const { data } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 });
  return data?.users.find(
    (u) => u.phone === phone.replace('+', '') || u.email === EMAIL,
  )?.id;
}

async function remove() {
  const phone = arg('phone') ? `+966${arg('phone')!.replace(/^0/, '')}` : DEFAULT_PHONE;
  const userId = await findUser(phone);

  // Tags are freed rather than deleted: a tag is a physical object.
  const { data: freed } = await sb
    .from('tags')
    .update({
      owner_id: null,
      asset_id: null,
      status: 'printed',
      activated_at: null,
      scan_count: 0,
      last_scanned_at: null,
    })
    .like('code', `${MARK}%`)
    .select('code');

  await sb.from('tags').delete().like('code', `${MARK}%`);

  if (userId) {
    // profiles cascades from auth.users, and assets cascade from profiles.
    await sb.auth.admin.deleteUser(userId);
  }

  console.log(`
  Removed.
    test tags:  ${freed?.length ?? 0}
    account:    ${userId ? phone : 'none found'}
`);
}

async function make() {
  const phoneDigits = (arg('phone') ?? '500000001').replace(/^0/, '');
  const phone = `+966${phoneDigits}`;
  const password = arg('password') ?? 'TestCustomer!2026';

  // 1. The account.
  let userId = await findUser(phone);
  if (userId) {
    console.log('\n  That account already exists; updating it.');
    await sb.auth.admin.updateUserById(userId, {
      password,
      phone: phone.replace('+', ''),
      phone_confirm: true,
      email_confirm: true,
    });
  } else {
    const { data, error } = await sb.auth.admin.createUser({
      email: EMAIL,
      phone: phone.replace('+', ''),
      password,
      email_confirm: true,
      phone_confirm: true,
      user_metadata: { full_name: 'عميل تجريبي' },
    });
    if (error || !data.user) {
      console.error(`\n  Could not create the account: ${error?.message}\n`);
      process.exit(1);
    }
    userId = data.user.id;
  }

  /*
   * Clear the phone off any other profile first.
   *
   * profiles.phone_e164 is unique. A profile row left behind by a deleted
   * account still holds the number, so the upsert below fails with 23505
   * and the name and phone silently never get written — which is exactly
   * what happened once.
   */
  await sb
    .from('profiles')
    .update({ phone_e164: null })
    .eq('phone_e164', phone)
    .neq('id', userId);

  const { error: profileErr } = await sb.from('profiles').upsert(
    {
      id: userId,
      full_name: 'عميل تجريبي',
      phone_e164: phone,
      email: EMAIL,
      locale: 'ar',
    },
    { onConflict: 'id' },
  );

  if (profileErr) {
    console.error(`\n  Could not write the profile: ${profileErr.message}\n`);
    process.exit(1);
  }

  // 2. Consent, so the portal does not open on the welcome screen.
  const { data: consent } = await sb
    .from('consents')
    .select('id')
    .eq('user_id', userId)
    .eq('kind', 'privacy_policy')
    .maybeSingle();

  if (!consent) {
    await sb.from('consents').insert(
      (['privacy_policy', 'terms'] as const).map((kind) => ({
        user_id: userId,
        kind,
        policy_version: '2026-01',
        locale: 'ar',
      })),
    );
  }

  /*
   * 3. Start from a clean slate.
   *
   * Running this twice should leave one set of tags, not two. The tags are
   * freed and deleted and the assets go with them, so the counts on the
   * portal home stay honest.
   */
  const { data: old } = await sb
    .from('tags')
    .select('id')
    .eq('owner_id', userId)
    .overrideTypes<{ id: string }[]>();

  const oldIds = (old ?? []).map((t) => t.id);
  if (oldIds.length) {
    await sb.from('tag_settings').delete().in('tag_id', oldIds);
    await sb.from('tags').delete().in('id', oldIds);
  }
  await sb.from('assets').delete().eq('owner_id', userId);

  /*
   * Every other test tag goes too, whoever owns it.
   *
   * Deleting the account cascades its profile and assets but leaves the
   * tags behind, pointing at an owner that no longer exists. Those orphans
   * then show up in nobody's portal and clutter the list, so they are swept
   * here rather than left for someone to find later.
   */
  const { data: strays } = await sb
    .from('tags')
    .select('id, asset_id')
    .like('code', `${MARK}%`)
    .overrideTypes<{ id: string; asset_id: string | null }[]>();

  const strayIds = (strays ?? []).map((t) => t.id);
  if (strayIds.length) {
    const strayAssets = (strays ?? []).map((t) => t.asset_id).filter(Boolean) as string[];
    await sb.from('tag_settings').delete().in('tag_id', strayIds);
    await sb.from('scan_events').delete().in('tag_id', strayIds);
    await sb.from('tags').delete().in('id', strayIds);
    if (strayAssets.length) await sb.from('assets').delete().in('id', strayAssets);
  }

  // 4. One asset and one activated tag per type, so every form and every
  //    scan screen can be seen without making five accounts.
  const { data: types } = await sb
    .from('tag_types')
    .select('key, name, is_vehicle')
    .eq('is_active', true)
    .order('sort_order');

  const made: { type: string; code: string; pin: string }[] = [];

  for (const type of types ?? []) {
    const t = type as { key: string; name: { ar: string }; is_vehicle: boolean };

    const sample: Record<string, Record<string, unknown>> = {
      car: { nickname: 'سيارة العمل', make: 'Toyota', model: 'Camry', colour: 'أبيض', plate_digits: '4821', plate_letters_en: 'ABD' },
      motorcycle: { nickname: 'الدراجة', make: 'Honda', model: 'CB500', colour: 'أسود', plate_digits: '77', plate_letters_en: 'JK' },
      home: { nickname: 'باب المنزل', details: 'الدور الثاني، شقة ٤' },
      item: { nickname: 'حقيبة الظهر', colour: 'كحلي', details: 'بها حاسوب محمول' },
      pet: { nickname: 'مشمش', colour: 'برتقالي', details: 'قط، ودود' },
    };

    const { data: asset, error: assetErr } = await sb
      .from('assets')
      .insert({ owner_id: userId, type: t.key, ...(sample[t.key] ?? { nickname: t.name.ar }) })
      .select('id')
      .single();

    if (assetErr || !asset) {
      console.error(`  Could not create the ${t.key} asset: ${assetErr?.message}`);
      continue;
    }

    const code = tagCode();
    const pin = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

    const { data: tag, error: tagErr } = await sb
      .from('tags')
      .insert({
        code,
        pin_hash: hmacPin(code, pin),
        type: t.key,
        form: 'sticker',
        status: 'active',
        owner_id: userId,
        asset_id: (asset as { id: string }).id,
        activated_at: new Date().toISOString(),
      })
      .select('id')
      .single();

    if (tagErr || !tag) {
      console.error(`  Could not create the ${t.key} tag: ${tagErr?.message}`);
      continue;
    }

    // activate_tag creates this row; inserting the tag directly does not,
    // and without it get_public_tag returns no permissions at all.
    await sb
      .from('tag_settings')
      .upsert({ tag_id: (tag as { id: string }).id }, { onConflict: 'tag_id' });

    made.push({ type: t.key, code, pin });
  }

  // 5. One tag left unactivated, so the activation wizard can be walked.
  const spareCode = tagCode();
  const sparePin = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');
  await sb.from('tags').insert({
    code: spareCode,
    pin_hash: hmacPin(spareCode, sparePin),
    type: 'car',
    form: 'sticker',
    status: 'printed',
  });

  // 6. A link that signs you in without an SMS.
  const site = process.env.SITE_URL ?? 'http://localhost:3000';
  /*
   * Supabase returns the session in the URL fragment, which never reaches
   * the server, so the link points at /auth/catch — a page that reads the
   * fragment in the browser and turns it into cookies.
   */
  const { data: link } = await sb.auth.admin.generateLink({
    type: 'magiclink',
    email: EMAIL,
    options: { redirectTo: `${site}/ar/auth/catch` },
  });

  const rows = made
    .map((m) => `    ${m.type.padEnd(12)} ${m.code}   PIN ${m.pin}`)
    .join('\n');

  console.log(`
  Test customer ready.

    phone     ${phone}
    email     ${EMAIL}
    password  ${password}

  Active tags, one of each type:

${rows}

  Not activated yet, for walking the wizard:

    car          ${spareCode}   PIN ${sparePin}

  Sign in — easiest first:

    1. Open this, as many times as you like (development only):
       ${site}/api/dev/signin

    2. Magic link — works ONCE and expires in an hour:
       ${link?.properties?.action_link ?? '(could not generate; use option 1)'}

    3. Phone code at ${site}/ar/login
       Supabase sends the code itself until the SMS hook is switched on.
       Add ${phone} as a test number under
       Authentication → Sign In / Up → Phone → Test phone numbers,
       with a fixed code, then type that code here.

  Then try:
    portal   ${site}/ar/account
    scan     ${site}/t/${made[0]?.code ?? spareCode}
    outbox   ${site}/ar/dev/outbox

  Remove all of it:  pnpm customer:make-test --remove
`);
}

const run = process.argv.includes('--remove') ? remove : make;
run().catch((e) => {
  console.error('\n  Failed:', e instanceof Error ? e.message : e, '\n');
  process.exit(1);
});
