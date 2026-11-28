import type { PaymentProvider } from './index';

/**
 * Stand-in for a real acquirer while the contract is pending. Instead of a bank
 * page the buyer gets /api/payments/mock (netlify/functions/mock-pay.ts) with
 * "pay" and "decline" buttons. Refused in production, see getPaymentProvider().
 */
export const mockProvider: PaymentProvider = {
  id: 'mock',

  async createPayment(order, urls) {
    const page = new URL('/api/payments/mock', urls.notify);
    page.searchParams.set('id', order._id);
    return { redirectUrl: page.toString(), paymentId: `mock-${order.number}` };
  },
};
