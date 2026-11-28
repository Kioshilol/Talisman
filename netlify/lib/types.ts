/** Order model shared by the Netlify functions; mirrors studio/schemaTypes/order.ts. */

export type Currency = 'BYN' | 'RUB';
export type Country = 'BY' | 'RU' | 'KZ';
export type Locale = 'ru' | 'en';

/**
 * pending: created, waiting for payment
 * paid: the provider confirmed the payment
 * failed: the provider reported a declined or cancelled payment (can still turn into paid on retry)
 * shipped, cancelled: set by the manager in Studio
 */
export type OrderStatus = 'pending' | 'paid' | 'failed' | 'shipped' | 'cancelled';

export interface OrderItem {
  _key: string;
  slug: string;
  name: string;
  qty: number;
  /** Unit price in `currency`, taken from the CMS at checkout */
  price: number;
}

export interface Customer {
  name: string;
  phone: string;
  email: string;
  country: Country;
  city: string;
  address: string;
  comment: string;
}

export interface Order {
  /** Sanity document id, `order.<uuid>`; the dot keeps it out of public API reads */
  _id: string;
  _type: 'order';
  /** Human-readable number shown to the buyer and the manager */
  number: string;
  status: OrderStatus;
  currency: Currency;
  total: number;
  items: OrderItem[];
  customer: Customer;
  locale: Locale;
  createdAt: string;
  payment: {
    provider: string;
    paymentId?: string;
    paidAt?: string;
  };
}

/** Outcome of a payment as reported by a provider */
export interface PaymentResult {
  orderId: string;
  status: 'paid' | 'failed';
  paymentId?: string;
}
