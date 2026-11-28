import { createClient, type SanityClient } from '@sanity/client';
import { config } from './config';
import type { Order, OrderStatus, PaymentResult } from './types';

let client: SanityClient | null = null;

function sanity(): SanityClient {
  if (!config.sanityWriteToken) {
    throw new Error('SANITY_WRITE_TOKEN is not set: orders cannot be stored');
  }
  client ??= createClient({
    projectId: config.sanityProjectId,
    dataset: config.sanityDataset,
    apiVersion: '2026-07-01',
    token: config.sanityWriteToken,
    useCdn: false,
  });
  return client;
}

/** Product price data the checkout needs */
export interface CatalogEntry {
  slug: string;
  name: string;
  priceRub: number | null;
  priceByn: number | null;
}

export interface Catalog {
  findBySlugs(slugs: string[]): Promise<CatalogEntry[]>;
}

export interface OrderStore {
  create(order: Order): Promise<void>;
  get(id: string): Promise<Order | null>;
  setPaymentId(id: string, paymentId: string): Promise<void>;
  /**
   * Applies a provider-reported payment outcome. Returns the updated order when the
   * status changed, null when the order is unknown or the update was a no-op
   * (providers resend notifications, so this has to be idempotent).
   */
  applyPayment(result: PaymentResult): Promise<Order | null>;
}

export const sanityCatalog: Catalog = {
  findBySlugs(slugs) {
    return sanity().fetch<CatalogEntry[]>(
      `*[_type == "product" && slug.current in $slugs && !(_id in path("drafts.**"))]{
        "slug": slug.current, name, priceRub, priceByn
      }`,
      { slugs },
    );
  },
};

/** Statuses a payment notification may move an order out of */
const PAYABLE: OrderStatus[] = ['pending', 'failed'];

export const sanityOrderStore: OrderStore = {
  async create(order) {
    await sanity().create(order);
  },

  get(id) {
    return sanity().getDocument<Order>(id).then((doc) => doc ?? null);
  },

  async setPaymentId(id, paymentId) {
    await sanity().patch(id).set({ 'payment.paymentId': paymentId }).commit();
  },

  async applyPayment(result) {
    const doc = await sanity().getDocument<Order & { _rev: string }>(result.orderId);
    if (!doc || !PAYABLE.includes(doc.status)) return null;
    if (doc.status === result.status) return null;

    const payment = {
      ...doc.payment,
      ...(result.paymentId ? { paymentId: result.paymentId } : {}),
      ...(result.status === 'paid' ? { paidAt: new Date().toISOString() } : {}),
    };
    // ifRevisionId makes a concurrent duplicate notification fail instead of double-processing
    return sanity()
      .patch(doc._id)
      .ifRevisionId(doc._rev)
      .set({ status: result.status, payment })
      .commit<Order>();
  },
};
