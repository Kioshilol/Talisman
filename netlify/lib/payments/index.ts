import type { Context } from '@netlify/functions';
import { config } from '../config';
import type { Order, PaymentResult } from '../types';
import { mockProvider } from './mock';

export interface ReturnUrls {
  /** Where the buyer lands after a successful payment */
  success: string;
  /** Where the buyer lands after a declined or cancelled payment */
  fail: string;
  /** Server-to-server notification endpoint (webhook) */
  notify: string;
}

export interface PaymentProvider {
  readonly id: string;
  /** Registers the payment with the provider and returns the page to send the buyer to */
  createPayment(order: Order, urls: ReturnUrls): Promise<{ redirectUrl: string; paymentId?: string }>;
  /**
   * Verifies and parses a provider notification. Returns null for a request that
   * is not a valid notification (bad signature, unknown format).
   */
  parseNotification?(request: Request): Promise<PaymentResult | null>;
}

const providers: Record<string, PaymentProvider> = {
  [mockProvider.id]: mockProvider,
};

export function getPaymentProvider(context: Context): PaymentProvider {
  const provider = providers[config.paymentProvider];
  if (!provider) {
    throw new Error(`Unknown PAYMENT_PROVIDER "${config.paymentProvider}"`);
  }
  if (provider === mockProvider && isProduction(context) && !config.allowMockPayments) {
    throw new Error('The mock payment provider is disabled in production');
  }
  return provider;
}

export function isProduction(context: Context): boolean {
  return (context.deploy?.context ?? process.env.CONTEXT) === 'production';
}
