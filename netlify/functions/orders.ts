import type { Config, Context } from '@netlify/functions';
import { checkout, CheckoutError } from '../lib/checkout';
import { config as env } from '../lib/config';
import { json, notFound } from '../lib/http';
import { getPaymentProvider } from '../lib/payments';
import { sanityCatalog, sanityOrderStore } from '../lib/sanity';

/** POST /api/orders: creates an order from the cart and returns the payment page URL */
export default async (request: Request, context: Context) => {
  if (!env.shopEnabled) return notFound();

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return json({ error: 'invalid_request' }, 400);
  }

  try {
    const { order, redirectUrl } = await checkout(body, new URL(request.url).origin, {
      catalog: sanityCatalog,
      store: sanityOrderStore,
      provider: getPaymentProvider(context),
    });
    return json({ number: order.number, redirectUrl }, 201);
  } catch (error) {
    if (error instanceof CheckoutError) {
      return json({ error: error.code, message: error.message }, 422);
    }
    console.error('Checkout failed', error);
    return json({ error: 'server_error' }, 500);
  }
};

export const config: Config = {
  path: '/api/orders',
  method: 'POST',
};
