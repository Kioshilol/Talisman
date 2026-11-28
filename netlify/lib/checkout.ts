import { randomInt, randomUUID } from 'node:crypto';
import type { Catalog, OrderStore } from './sanity';
import type { Notifier } from './notify';
import type { PaymentProvider } from './payments';
import type { Country, Currency, Customer, Locale, Order, OrderItem, PaymentResult } from './types';

export class CheckoutError extends Error {
  constructor(
    /** Machine-readable reason the page maps to a localized message */
    readonly code: 'invalid_request' | 'unknown_product' | 'not_for_sale',
    message: string,
  ) {
    super(message);
  }
}

export interface CheckoutRequest {
  locale: Locale;
  items: { slug: string; qty: number }[];
  customer: Customer;
}

const COUNTRIES: Country[] = ['BY', 'RU', 'KZ'];
const MAX_LINES = 20;
const MAX_QTY = 20;

/** Belarusian buyers pay in BYN (the local acquirer and ERIP), everyone else in RUB */
export function currencyFor(country: Country): Currency {
  return country === 'BY' ? 'BYN' : 'RUB';
}

/** Rounds to kopecks so float noise never reaches a payment amount */
export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

function text(value: unknown, field: string, max: number, required = true): string {
  const str = typeof value === 'string' ? value.trim() : '';
  if ((required && !str) || str.length > max) {
    throw new CheckoutError('invalid_request', `Invalid field "${field}"`);
  }
  return str;
}

/** Validates untrusted JSON from the cart page */
export function parseCheckoutRequest(body: unknown): CheckoutRequest {
  const input = (body ?? {}) as Record<string, unknown>;
  const rawCustomer = (input.customer ?? {}) as Record<string, unknown>;

  if (input.consent !== true) {
    throw new CheckoutError('invalid_request', 'Personal data consent is required');
  }

  if (!Array.isArray(input.items) || input.items.length === 0 || input.items.length > MAX_LINES) {
    throw new CheckoutError('invalid_request', 'Invalid items');
  }
  const qtyBySlug = new Map<string, number>();
  for (const raw of input.items as Record<string, unknown>[]) {
    const slug = text(raw?.slug, 'slug', 200);
    const qty = raw?.qty;
    if (!Number.isInteger(qty) || (qty as number) < 1 || (qty as number) > MAX_QTY) {
      throw new CheckoutError('invalid_request', `Invalid quantity for "${slug}"`);
    }
    qtyBySlug.set(slug, (qtyBySlug.get(slug) ?? 0) + (qty as number));
  }

  const country = rawCustomer.country as Country;
  if (!COUNTRIES.includes(country)) {
    throw new CheckoutError('invalid_request', 'Invalid country');
  }
  const email = text(rawCustomer.email, 'email', 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new CheckoutError('invalid_request', 'Invalid email');
  }

  return {
    locale: input.locale === 'en' ? 'en' : 'ru',
    items: [...qtyBySlug].map(([slug, qty]) => ({ slug, qty })),
    customer: {
      name: text(rawCustomer.name, 'name', 200),
      phone: text(rawCustomer.phone, 'phone', 50),
      email,
      country,
      city: text(rawCustomer.city, 'city', 100),
      address: text(rawCustomer.address, 'address', 300),
      comment: text(rawCustomer.comment, 'comment', 2000, false),
    },
  };
}

/** Short number for people: T-YYMMDD-XXXX */
function orderNumber(now: Date): string {
  const date = now.toISOString().slice(2, 10).replaceAll('-', '');
  return `T-${date}-${String(randomInt(0, 10_000)).padStart(4, '0')}`;
}

/** Prices always come from the CMS: whatever the browser claims about them is ignored */
export async function buildOrder(request: CheckoutRequest, catalog: Catalog, providerId: string): Promise<Order> {
  const currency = currencyFor(request.customer.country);
  const entries = await catalog.findBySlugs(request.items.map((i) => i.slug));

  const items: OrderItem[] = request.items.map(({ slug, qty }, index) => {
    const entry = entries.find((e) => e.slug === slug);
    if (!entry) throw new CheckoutError('unknown_product', `Unknown product "${slug}"`);
    const price = currency === 'BYN' ? entry.priceByn : entry.priceRub;
    if (!price || price <= 0) throw new CheckoutError('not_for_sale', `"${slug}" has no ${currency} price`);
    return { _key: `item${index}`, slug, name: entry.name, qty, price };
  });

  const now = new Date();
  return {
    _id: `order.${randomUUID()}`,
    _type: 'order',
    number: orderNumber(now),
    status: 'pending',
    currency,
    total: roundMoney(items.reduce((sum, i) => sum + i.price * i.qty, 0)),
    items,
    customer: request.customer,
    locale: request.locale,
    createdAt: now.toISOString(),
    payment: { provider: providerId },
  };
}

/** Pages the buyer returns to; they carry the order id so the page can poll its status */
export function returnUrls(origin: string, order: Pick<Order, '_id' | 'locale'>) {
  const prefix = order.locale === 'en' ? '/en' : '';
  const id = encodeURIComponent(order._id);
  return {
    success: `${origin}${prefix}/order/success?id=${id}`,
    fail: `${origin}${prefix}/order/fail?id=${id}`,
    notify: `${origin}/api/payments/webhook`,
  };
}

export async function checkout(
  body: unknown,
  origin: string,
  deps: { catalog: Catalog; store: OrderStore; provider: PaymentProvider },
): Promise<{ order: Order; redirectUrl: string }> {
  const request = parseCheckoutRequest(body);
  const order = await buildOrder(request, deps.catalog, deps.provider.id);
  await deps.store.create(order);

  const { redirectUrl, paymentId } = await deps.provider.createPayment(order, returnUrls(origin, order));
  if (paymentId) {
    // The payment id only helps the manager match bank records, so a failure here must not break checkout
    await deps.store.setPaymentId(order._id, paymentId).catch((error) => {
      console.error(`Could not store payment id for ${order.number}`, error);
    });
  }
  return { order, redirectUrl };
}

/** Records a payment outcome and tells the manager when the order got paid */
export async function settlePayment(
  result: PaymentResult,
  deps: { store: OrderStore; notify: Notifier },
): Promise<Order | null> {
  const order = await deps.store.applyPayment(result);
  if (order?.status === 'paid') await deps.notify(order);
  return order;
}

export const ORDER_ID_PATTERN = /^order\.[0-9a-f-]{36}$/;
