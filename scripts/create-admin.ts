/**
 * pnpm admin:create — makes the first super admin.
 *
 * Needs the service role key, because creating a confirmed user and writing
 * to staff_members both bypass RLS. Run it on a machine you trust.
 */
import { config as loadEnv } from 'dotenv';
import { createClient } from '@supabase/supabase-js';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';

loadEnv({ path: '.env.local' });
loadEnv();

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const key = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !key) {
  console.error(
    '\n  Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local.\n',
  );
  process.exit(1);
}

const ROLES = ['super_admin', 'operations', 'support', 'content', 'finance'] as const;

/** Reads a line without echoing it, so a password never sits in the scrollback. */
async function secret(prompt: string): Promise<string> {
  stdout.write(prompt);
  const wasRaw = stdin.isTTY ? stdin.isRaw : false;
  if (stdin.isTTY) stdin.setRawMode(true);

  return new Promise((resolve) => {
    let value = '';
    const onData = (buf: Buffer) => {
      const ch = buf.toString('utf8');
      if (ch === '\n' || ch === '\r' || ch === '\u0004') {
        if (stdin.isTTY) stdin.setRawMode(wasRaw);
        stdin.removeListener('data', onData);
        stdout.write('\n');
        resolve(value);
      } else if (ch === '\u0003') {
        stdout.write('\n');
        process.exit(130);
      } else if (ch === '\u007f' || ch === '\b') {
        value = value.slice(0, -1);
      } else {
        value += ch;
      }
    };
    stdin.on('data', onData);
  });
}

async function main() {
  const rl = createInterface({ input: stdin, output: stdout });
  console.log('\n  SAYYARAQR — create a staff account\n');

  const email = (await rl.question('  Email: ')).trim().toLowerCase();
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email)) {
    console.error('  That is not an email address.\n');
    process.exit(1);
  }

  const roleRaw = (
    await rl.question(`  Role [${ROLES.join(', ')}] (super_admin): `)
  ).trim();
  const role = (roleRaw || 'super_admin') as (typeof ROLES)[number];
  if (!ROLES.includes(role)) {
    console.error(`  Unknown role: ${role}\n`);
    process.exit(1);
  }

  const name = (await rl.question('  Full name (optional): ')).trim();
  rl.close();

  const password = await secret('  Password (min 12 chars, not shown): ');
  if (password.length < 12) {
    console.error('\n  Too short. Staff accounts reach every order in the system.\n');
    process.exit(1);
  }
  const again = await secret('  Repeat it: ');
  if (password !== again) {
    console.error('\n  They do not match.\n');
    process.exit(1);
  }

  const sb = createClient(url!, key!, {
    auth: { persistSession: false, autoRefreshToken: false },
  });

  // An address may already exist as a customer; promote rather than fail.
  let userId: string | undefined;
  const { data: list } = await sb.auth.admin.listUsers({ page: 1, perPage: 1000 });
  userId = list?.users.find((u) => u.email?.toLowerCase() === email)?.id;

  if (userId) {
    console.log('\n  That address already has an account; updating its password.');
    const { error } = await sb.auth.admin.updateUserById(userId, { password });
    if (error) {
      console.error(`  Could not update it: ${error.message}\n`);
      process.exit(1);
    }
  } else {
    const { data, error } = await sb.auth.admin.createUser({
      email,
      password,
      email_confirm: true,
      user_metadata: name ? { full_name: name } : {},
    });
    if (error || !data.user) {
      console.error(`\n  Could not create the account: ${error?.message}\n`);
      process.exit(1);
    }
    userId = data.user.id;
  }

  // handle_new_user makes the profile row, but not on an account that already
  // existed before that trigger, so make sure of it either way.
  await sb
    .from('profiles')
    .upsert({ id: userId, email, full_name: name || null }, { onConflict: 'id' });

  const { error: staffErr } = await sb
    .from('staff_members')
    .upsert({ user_id: userId, role, is_active: true }, { onConflict: 'user_id' });

  if (staffErr) {
    console.error(`\n  Account exists but the staff row failed: ${staffErr.message}\n`);
    process.exit(1);
  }

  await sb.from('audit_logs').insert({
    actor_id: userId,
    action: 'staff.created',
    entity: 'staff_members',
    entity_id: userId,
    changes: { role, via: 'admin:create' },
  });

  console.log(`
  Done. ${email} is ${role}.

  Sign in at /ar/admin/login
  Unless APP_ENV=development, you will be asked to set up an
  authenticator app on first sign-in.
`);
}

main().catch((e) => {
  console.error('\n  Failed:', e instanceof Error ? e.message : e, '\n');
  process.exit(1);
});
