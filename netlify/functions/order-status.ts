import type { Config } from '@netlify/functions';
import { ORDER_ID_PATTERN } from '../lib/checkout';
import { config as env } from '../lib/config';
import { json, notFound } from '../lib/http';
import { sanityOrderStore } from '../lib/sanity';

/**
 * GET /api/orders/status?id=order.<uuid>: lets the return page tell "paid" from
 * "still waiting for the bank". The random id is the only key and only the
 * number and status are exposed, never personal data.
 */
export default async (request: Request) => {
  if (!env.shopEnabled) return notFound();

  const id = new URL(request.url).searchParams.get('id') ?? '';
  if (!ORDER_ID_PATTERN.test(id)) return notFound();

  try {
    const order = await sanityOrderStore.get(id);
    if (!order) return notFound();
    return json({ number: order.number, status: order.status });
  } catch (error) {
    console.error('Order status lookup failed', error);
    return json({ error: 'server_error' }, 500);
  }
};

export const config: Config = {
  path: '/api/orders/status',
  method: 'GET',
};
