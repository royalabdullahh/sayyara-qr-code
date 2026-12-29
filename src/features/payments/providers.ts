import 'server-only';
import type { PaymentProvider } from '@/worker/providers/types';
import { CONNECTED, type PaymentMethod } from './methods';

/**
 * Online payment: the seam, not the integration.
 *
 * No gateway is connected. This file is where one plugs in, so the team
 * that holds the merchant account can add their provider without touching
 * checkout, the order flow or the database.
 *
 * To add one — the full version is in docs/PAYMENTS.md:
 *   1. Write a file here that satisfies PaymentProvider.
 *   2. Register it in PROVIDERS below.
 *   3. Add its key to CONNECTED in methods.ts.
 *   4. Put the keys in the environment.
 * Nothing else in the app changes.
 */

const PROVIDERS: Partial<Record<PaymentMethod, () => PaymentProvider>> = {};

export function providerFor(method: PaymentMethod): PaymentProvider | null {
  return PROVIDERS[method]?.() ?? null;
}

/**
 * Guards against the two lists drifting apart: a method marked connected
 * with no provider behind it would fail at the moment someone pays.
 */
export function assertProvidersMatch(): void {
  for (const method of CONNECTED) {
    if (!PROVIDERS[method]) {
      throw new Error(
        `Payment method "${method}" is listed in CONNECTED but has no provider in providers.ts.`,
      );
    }
  }
}
