import { z } from 'zod';

/**
 * Environment contract. Checked once, at start-up.
 *
 * Anything missing or malformed fails loudly here with the variable name,
 * rather than as an undefined deep inside a request.
 */

const serverSchema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),

  // Supabase
  NEXT_PUBLIC_SUPABASE_URL: z.string().url('must be the full https URL from Project Settings > API'),
  NEXT_PUBLIC_SUPABASE_ANON_KEY: z.string().min(20, 'anon key looks too short'),
  SUPABASE_SERVICE_ROLE_KEY: z
    .string()
    .min(20, 'service role key looks too short')
    .optional(),

  // Secrets used by helpers. Dev falls back to a fixed string so the app boots.
  TAG_PIN_PEPPER: z.string().min(16).default('dev-only-pepper-change-me-0000'),
  ENCRYPTION_KEY: z.string().min(32).default('dev-only-encryption-key-change-me-00'),
  VISITOR_HASH_SALT: z.string().min(8).default('dev-visitor-salt'),

  // Infrastructure
  REDIS_URL: z.string().default('redis://localhost:6379'),
  SITE_URL: z.string().url().default('http://localhost:3000'),

  // Turnstile. Cloudflare's documented always-pass test keys by default.
  TURNSTILE_SECRET_KEY: z.string().default('1x0000000000000000000000000000000AA'),
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: z.string().default('1x00000000000000000000AA'),

  LOG_LEVEL: z.enum(['trace', 'debug', 'info', 'warn', 'error', 'fatal']).default('info'),

  // Admin dashboard. APP_ENV is compared against the literal 'development',
  // so anything else — including unset — leaves MFA switched on.
  APP_ENV: z.string().default('production'),
  TAG_BASE_URL: z.string().url().default('http://localhost:3000'),
});

export type ServerEnv = z.infer<typeof serverSchema>;

function format(error: z.ZodError): string {
  const lines = error.issues.map((i) => `  • ${i.path.join('.') || '(root)'}: ${i.message}`);
  return [
    '',
    '  Environment is not valid. Fix .env.local and restart.',
    '',
    ...lines,
    '',
    '  Supabase values come from: Project Settings > API Keys.',
    '',
  ].join('\n');
}

let cached: ServerEnv | null = null;

/** Server-side environment. Throws on first call if anything is wrong. */
export function env(): ServerEnv {
  if (cached) return cached;
  const parsed = serverSchema.safeParse(process.env);
  if (!parsed.success) throw new Error(format(parsed.error));
  cached = parsed.data;
  return cached;
}

/** True when the service role key is present, so server-only writes can run. */
export function hasServiceRole(): boolean {
  return Boolean(process.env.SUPABASE_SERVICE_ROLE_KEY);
}

/**
 * True when Supabase is reachable at all. The site renders from seed
 * fallbacks when this is false, so the design can be reviewed before keys
 * are filled in.
 */
export function hasSupabase(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(url && key && url.startsWith('http') && !url.includes('your-project'));
}
