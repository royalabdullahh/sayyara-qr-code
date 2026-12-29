/**
 * Payment methods: the names and the rules about them.
 *
 * Deliberately free of `server-only`, because checkout renders these
 * labels in the browser and the rules are worth unit testing. The actual
 * gateway wiring is in providers.ts, which is server-only.
 */

/** The methods the database's payment_method enum already understands. */
export const PAYMENT_METHODS = [
  'cod',
  'mada',
  'card',
  'apple_pay',
  'stc_pay',
  'tabby',
  'tamara',
] as const;

export type PaymentMethod = (typeof PAYMENT_METHODS)[number];

export const METHOD_LABELS: Record<PaymentMethod, { ar: string; en: string }> = {
  cod: { ar: 'الدفع عند الاستلام', en: 'Cash on delivery' },
  mada: { ar: 'مدى', en: 'mada' },
  card: { ar: 'بطاقة ائتمانية', en: 'Credit card' },
  apple_pay: { ar: 'Apple Pay', en: 'Apple Pay' },
  stc_pay: { ar: 'STC Pay', en: 'STC Pay' },
  tabby: { ar: 'تابي — قسّمها', en: 'Tabby — split it' },
  tamara: { ar: 'تمارا — ادفع لاحقًا', en: 'Tamara — pay later' },
};

/**
 * Which methods have a gateway behind them.
 *
 * Empty on purpose: no provider is connected. Adding a key here is the
 * single switch that turns a method on — see docs/PAYMENTS.md.
 */
export const CONNECTED: readonly PaymentMethod[] = [];

/** True when a method can take real money today. */
export function isConnected(method: PaymentMethod): boolean {
  // Cash on delivery needs no gateway: the courier collects it.
  if (method === 'cod') return true;
  return CONNECTED.includes(method);
}

/**
 * What checkout should offer.
 *
 * A method must be switched on in site_settings AND have a gateway behind
 * it before it can be chosen. The two are separate so the client can
 * prepare a launch in the admin without a half-finished integration
 * quietly starting to take orders.
 */
export function availableMethods(
  settings: Record<string, unknown>,
): { method: PaymentMethod; enabled: boolean; connected: boolean }[] {
  const flags = (settings.payment_methods ?? {}) as Partial<Record<PaymentMethod, boolean>>;

  return PAYMENT_METHODS.map((method) => ({
    method,
    enabled: flags[method] === true,
    connected: isConnected(method),
  })).filter((m) => m.enabled || m.connected);
}
