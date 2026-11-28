import type { Config, Context } from '@netlify/functions';
import { ORDER_ID_PATTERN, returnUrls, roundMoney, settlePayment } from '../lib/checkout';
import { config as env } from '../lib/config';
import { notFound } from '../lib/http';
import { telegramNotifier } from '../lib/notify';
import { getPaymentProvider } from '../lib/payments';
import { mockProvider } from '../lib/payments/mock';
import { sanityOrderStore } from '../lib/sanity';
import type { Order } from '../lib/types';

/**
 * /api/payments/mock: fake bank page of the mock provider. GET shows the order
 * with "pay" and "decline" buttons, POST settles the order the way a real
 * provider webhook would and sends the buyer to the return page.
 * Developer tool only, hence no localization.
 */
export default async (request: Request, context: Context) => {
  if (!env.shopEnabled) return notFound();
  try {
    if (getPaymentProvider(context) !== mockProvider) return notFound();
  } catch {
    return notFound();
  }

  const url = new URL(request.url);
  const id = url.searchParams.get('id') ?? '';
  if (!ORDER_ID_PATTERN.test(id)) return notFound();
  const order = await sanityOrderStore.get(id);
  if (!order) return notFound();

  if (request.method === 'POST') {
    const action = (await request.formData()).get('action');
    const status = action === 'pay' ? 'paid' : 'failed';
    await settlePayment(
      { orderId: order._id, status, paymentId: order.payment.paymentId },
      { store: sanityOrderStore, notify: telegramNotifier },
    );
    const urls = returnUrls(url.origin, order);
    return Response.redirect(status === 'paid' ? urls.success : urls.fail, 303);
  }

  return new Response(page(order), {
    headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' },
  });
};

const escape = (value: string) =>
  value.replace(/[&<>"']/g, (ch) => `&#${ch.charCodeAt(0)};`);

function page(order: Order): string {
  const lines = order.items
    .map((i) => `<li>${escape(i.name)} &times; ${i.qty}: ${roundMoney(i.price * i.qty)} ${order.currency}</li>`)
    .join('');
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex">
<title>Test payment ${escape(order.number)}</title>
<style>
  body { font: 15px/1.6 system-ui, sans-serif; max-width: 440px; margin: 4rem auto; padding: 0 1rem; color: #1f2937; }
  .warn { background: #fef3c7; color: #92400e; padding: 10px 14px; border-radius: 8px; font-size: 13px; }
  .total { font-size: 22px; font-weight: 600; }
  form { display: flex; gap: 10px; margin-top: 1.5rem; }
  button { flex: 1; padding: 12px; border: 0; border-radius: 8px; font: inherit; font-weight: 600; cursor: pointer; }
  .pay { background: #1a7a52; color: #fff; }
  .decline { background: #e5e7eb; }
</style>
</head>
<body>
  <p class="warn">Test payment provider. No money is charged.</p>
  <h1>Order ${escape(order.number)}</h1>
  <p>Status: ${escape(order.status)}</p>
  <ul>${lines}</ul>
  <p class="total">${order.total} ${order.currency}</p>
  <form method="post">
    <button class="pay" name="action" value="pay">Pay</button>
    <button class="decline" name="action" value="decline">Decline</button>
  </form>
</body>
</html>`;
}

export const config: Config = {
  path: '/api/payments/mock',
  method: ['GET', 'POST'],
};
