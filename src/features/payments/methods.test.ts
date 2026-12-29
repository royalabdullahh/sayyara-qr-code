import { describe, it, expect } from 'vitest';
import { availableMethods, isConnected, PAYMENT_METHODS } from './methods';

/**
 * The rule that keeps checkout honest: a method is only offered when it is
 * both switched on by staff AND has a gateway behind it. These two are
 * separate so a half-finished integration cannot start taking money.
 */
describe('payment methods', () => {
  it('cash on delivery needs no gateway', () => {
    expect(isConnected('cod')).toBe(true);
  });

  it('no online method is connected yet', () => {
    for (const m of PAYMENT_METHODS) {
      if (m === 'cod') continue;
      expect(isConnected(m)).toBe(false);
    }
  });

  it('a method switched on but not connected is listed as pending', () => {
    const list = availableMethods({
      payment_methods: { cod: true, mada: true, tabby: true },
    });

    const mada = list.find((m) => m.method === 'mada');
    expect(mada).toEqual({ method: 'mada', enabled: true, connected: false });
  });

  it('a method switched off and not connected is left out entirely', () => {
    const list = availableMethods({ payment_methods: { cod: true } });
    expect(list.map((m) => m.method)).toEqual(['cod']);
  });

  it('survives settings with no payment_methods at all', () => {
    expect(() => availableMethods({})).not.toThrow();
    // Cash on delivery is always there, because the courier collects it.
    expect(availableMethods({}).map((m) => m.method)).toEqual(['cod']);
  });
});
