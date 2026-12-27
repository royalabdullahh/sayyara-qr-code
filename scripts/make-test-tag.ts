/**
 * pnpm tag:make-test — one tag with a known PIN, for testing activation
 * before the admin dashboard can make real batches.
 *
 *   pnpm tag:make-test            make one
 *   pnpm tag:make-test --remove   delete the ones this script made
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
  console.error('\n  TAG_PIN_PEPPER is missing. Activation cannot work without it.\n');
  process.exit(1);
}

const sb = createClient(url, key, {
  auth: { persistSession: false, autoRefreshToken: false },
});

/** Same alphabet as gen_tag_code: Crockford base32, no I L O U. */
const ALPHABET = '0123456789ABCDEFGHJKMNPQRSTVWXYZ';

function tagCode(len = 10): string {
  const bytes = crypto.randomBytes(len);
  let out = '';
  for (let i = 0; i < len; i += 1) out += ALPHABET[bytes[i]! % 32];
  // Marked so --remove can find exactly what this script created.
  return `TEST${out.slice(4)}`;
}

function hmacPin(code: string, pin: string): string {
  return crypto.createHmac('sha256', pepper!).update(`${code.toUpperCase()}:${pin}`).digest('hex');
}

async function remove() {
  const { data, error } = await sb
    .from('tags')
    .delete()
    .like('code', 'TEST%')
    .select('code');

  if (error) {
    console.error(`\n  Could not remove them: ${error.message}\n`);
    process.exit(1);
  }
  console.log(`\n  Removed ${data?.length ?? 0} test tag(s).\n`);
}

async function make() {
  const type = process.argv.find((a) => a.startsWith('--type='))?.split('=')[1] ?? 'car';

  const { data: known } = await sb.from('tag_types').select('key').eq('key', type).maybeSingle();
  if (!known) {
    console.error(`\n  No tag type "${type}". Try --type=car, home, item or pet.\n`);
    process.exit(1);
  }

  const code = tagCode();
  // Six digits, uniformly drawn: Math.random would be fine for a test tag
  // but there is no reason to practise the wrong habit.
  const pin = String(crypto.randomInt(0, 1_000_000)).padStart(6, '0');

  const { error } = await sb.from('tags').insert({
    code,
    pin_hash: hmacPin(code, pin),
    type,
    form: 'sticker',
    status: 'printed',
  });

  if (error) {
    console.error(`\n  Could not create it: ${error.message}\n`);
    process.exit(1);
  }

  const base = process.env.TAG_BASE_URL ?? process.env.SITE_URL ?? 'http://localhost:3000';

  console.log(`
  Test tag ready.

    code  ${code}
    PIN   ${pin}
    type  ${type}

  Activate it:  ${base}/ar/account/activate?code=${code}
  Scan it:      ${base}/t/${code}

  Remove every test tag again with:  pnpm tag:make-test --remove
`);
}

const run = process.argv.includes('--remove') ? remove : make;
run().catch((e) => {
  console.error('\n  Failed:', e instanceof Error ? e.message : e, '\n');
  process.exit(1);
});
