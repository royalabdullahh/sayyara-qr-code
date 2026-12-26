import type { MessageProvider, PaymentProvider, CourierProvider } from './types';

/**
 * Mock providers.
 *
 * Nothing leaves the machine. Every "send" is written to the outbox view
 * at /dev/outbox so the whole flow can be followed in development.
 */

export type MockSend = {
  id: string;
  at: string;
  channel: string;
  to: string;
  templateKey: string;
  locale: string;
  body: string;
};

/** In-memory log. Development only; it is empty after a restart. */
const sent: MockSend[] = [];
export function recordedSends(): MockSend[] {
  return [...sent].reverse();
}
export function clearRecordedSends(): void {
  sent.length = 0;
}

function makeMessageProvider(channel: string): MessageProvider {
  return {
    name: `mock-${channel}`,
    async send({ to, templateKey, locale, variables, body }) {
      const id = `mock_${channel}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
      const rendered =
        body ??
        Object.entries(variables).reduce(
          (text, [k, v]) => text.replaceAll(`{{${k}}}`, v),
          templateKey,
        );

      sent.push({
        id,
        at: new Date().toISOString(),
        channel,
        // The number is masked even in the development log.
        to: to.length > 4 ? `${'•'.repeat(to.length - 4)}${to.slice(-4)}` : to,
        templateKey,
        locale,
        body: rendered,
      });
      if (sent.length > 200) sent.shift();

      console.info(`[mock:${channel}] -> ${templateKey} (${locale})`);
      return { ok: true, providerMessageId: id, costHalalas: 0 };
    },
  };
}

export const mockWhatsApp = makeMessageProvider('whatsapp');
export const mockSms = makeMessageProvider('sms');
export const mockEmail = makeMessageProvider('email');

/** Cash on delivery: there is nothing to charge now, so it is always pending. */
export const codPayment: PaymentProvider = {
  name: 'cod',
  async createPayment({ orderId }) {
    return { ok: true, providerPaymentId: `cod_${orderId}` };
  },
  async getPayment() {
    // Only marked paid when the courier reports delivery.
    return { status: 'pending', amountHalalas: 0 };
  },
  verifyWebhook() {
    return false; // cash has no webhooks
  },
};

/** A payment that always succeeds, for testing the paid-order path. */
export const mockPayment: PaymentProvider = {
  name: 'mock',
  async createPayment({ orderId, amountHalalas, returnUrl }) {
    return {
      ok: true,
      providerPaymentId: `mock_pay_${orderId}`,
      redirectUrl: `${returnUrl}?mock=paid&amount=${amountHalalas}`,
    };
  },
  async getPayment() {
    return { status: 'paid' as const, amountHalalas: 0 };
  },
  verifyWebhook() {
    return true;
  },
};

export const mockCourier: CourierProvider = {
  name: 'mock-courier',
  async createShipment({ orderNo }) {
    const trackingNo = `MOCK${orderNo.replace(/\D/g, '')}`;
    return { ok: true, trackingNo, trackingUrl: `https://example.invalid/track/${trackingNo}` };
  },
};
