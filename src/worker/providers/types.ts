/**
 * Everything outside our own app sits behind one of these interfaces.
 *
 * Each has a mock implementation that records what it would have sent, so
 * the whole system can be exercised end to end before a single contract
 * is signed. Swapping in a real provider is a new file, not a rewrite.
 */

export type SendResult =
  | { ok: true; providerMessageId: string; costHalalas?: number }
  | { ok: false; error: string; retryable: boolean };

export interface MessageProvider {
  readonly name: string;
  /** WhatsApp requires a pre-approved template; SMS and email do not. */
  send(input: {
    to: string;
    templateKey: string;
    locale: 'ar' | 'en';
    variables: Record<string, string>;
    body?: string;
  }): Promise<SendResult>;
}

export interface PaymentProvider {
  readonly name: string;
  /** Starts a payment and returns where to send the customer, if anywhere. */
  createPayment(input: {
    orderId: string;
    orderNo: string;
    amountHalalas: number;
    currency: 'SAR';
    returnUrl: string;
  }): Promise<
    | { ok: true; providerPaymentId: string; redirectUrl?: string }
    | { ok: false; error: string }
  >;
  /** Re-reads the payment from the provider. Never trust the browser. */
  getPayment(providerPaymentId: string): Promise<{
    status: 'pending' | 'paid' | 'failed';
    amountHalalas: number;
  }>;
  /** Confirms a webhook really came from the provider. */
  verifyWebhook(rawBody: string, signature: string): boolean;
}

export interface CourierProvider {
  readonly name: string;
  createShipment(input: {
    orderNo: string;
    recipient: string;
    phone: string;
    address: Record<string, unknown>;
    codAmountHalalas?: number;
  }): Promise<
    | { ok: true; trackingNo: string; trackingUrl?: string; labelUrl?: string }
    | { ok: false; error: string }
  >;
}
