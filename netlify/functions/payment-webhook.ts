import type { Config, Context } from '@netlify/functions';
import { settlePayment } from '../lib/checkout';
import { config as env } from '../lib/config';
import { json, notFound } from '../lib/http';
import { telegramNotifier } from '../lib/notify';
import { getPaymentProvider } from '../lib/payments';
import { sanityOrderStore } from '../lib/sanity';

/**
 * POST /api/payments/webhook: server-to-server notification from the payment
 * provider. The provider module verifies the signature; anything unverified is rejected.
 */
export default async (request: Request, context: Context) => {
  if (!env.shopEnabled) return notFound();

  try {
    const provider = getPaymentProvider(context);
    if (!provider.parseNotification) return notFound();

    const result = await provider.parseNotification(request);
    if (!result) return json({ error: 'invalid_notification' }, 400);

    await settlePayment(result, { store: sanityOrderStore, notify: telegramNotifier });
    // Providers retry until they get a 2xx, so repeats of a processed notification also get one
    return json({ ok: true });
  } catch (error) {
    console.error('Payment notification failed', error);
    return json({ error: 'server_error' }, 500);
  }
};

export const config: Config = {
  path: '/api/payments/webhook',
  method: 'POST',
};
