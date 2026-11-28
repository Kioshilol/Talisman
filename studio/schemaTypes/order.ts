import { defineField, defineType } from 'sanity';
import { t } from '../locales';

const statusLabels: Record<string, string> = {
  pending: t.order.statusPending,
  paid: t.order.statusPaid,
  failed: t.order.statusFailed,
  shipped: t.order.statusShipped,
  cancelled: t.order.statusCancelled,
};

/**
 * Order placed from the site cart. Documents are created by the Netlify functions
 * (netlify/lib/types.ts holds the same shape); ids look like `order.<uuid>`, which
 * keeps them out of unauthenticated API reads. Only the status and the manager
 * note are meant to be edited by hand.
 */
export default defineType({
  name: 'order',
  title: t.order.title,
  type: 'document',
  fields: [
    defineField({ name: 'number', title: t.order.number, type: 'string', readOnly: true }),
    defineField({
      name: 'status',
      title: t.order.status,
      type: 'string',
      options: {
        list: [
          { title: t.order.statusPending, value: 'pending' },
          { title: t.order.statusPaid, value: 'paid' },
          { title: t.order.statusFailed, value: 'failed' },
          { title: t.order.statusShipped, value: 'shipped' },
          { title: t.order.statusCancelled, value: 'cancelled' },
        ],
        layout: 'radio',
      },
    }),
    defineField({ name: 'managerNote', title: t.order.managerNote, type: 'text', rows: 3 }),
    defineField({ name: 'createdAt', title: t.order.createdAt, type: 'datetime', readOnly: true }),
    defineField({ name: 'currency', title: t.order.currency, type: 'string', readOnly: true }),
    defineField({ name: 'total', title: t.order.total, type: 'number', readOnly: true }),
    defineField({
      name: 'items',
      title: t.order.items,
      type: 'array',
      readOnly: true,
      of: [
        {
          type: 'object',
          fields: [
            { name: 'slug', title: 'Slug', type: 'string' },
            { name: 'name', title: t.order.itemName, type: 'string' },
            { name: 'qty', title: t.order.itemQty, type: 'number' },
            { name: 'price', title: t.order.itemPrice, type: 'number' },
          ],
          preview: {
            select: { title: 'name', qty: 'qty', price: 'price' },
            prepare: ({ title, qty, price }) => ({ title, subtitle: `${qty} × ${price}` }),
          },
        },
      ],
    }),
    defineField({
      name: 'customer',
      title: t.order.customer,
      type: 'object',
      readOnly: true,
      fields: [
        { name: 'name', title: t.order.customerName, type: 'string' },
        { name: 'phone', title: t.order.customerPhone, type: 'string' },
        { name: 'email', title: t.order.customerEmail, type: 'string' },
        { name: 'country', title: t.order.customerCountry, type: 'string' },
        { name: 'city', title: t.order.customerCity, type: 'string' },
        { name: 'address', title: t.order.customerAddress, type: 'string' },
        { name: 'comment', title: t.order.customerComment, type: 'text' },
      ],
    }),
    defineField({ name: 'locale', title: t.order.locale, type: 'string', readOnly: true }),
    defineField({
      name: 'payment',
      title: t.order.payment,
      type: 'object',
      readOnly: true,
      fields: [
        { name: 'provider', title: t.order.paymentProvider, type: 'string' },
        { name: 'paymentId', title: t.order.paymentId, type: 'string' },
        { name: 'paidAt', title: t.order.paidAt, type: 'datetime' },
      ],
    }),
  ],
  orderings: [
    { title: t.order.newestFirst, name: 'createdAtDesc', by: [{ field: 'createdAt', direction: 'desc' }] },
  ],
  preview: {
    select: { number: 'number', status: 'status', total: 'total', currency: 'currency', name: 'customer.name' },
    prepare: ({ number, status, total, currency, name }) => ({
      title: `${number} · ${name ?? ''}`,
      subtitle: `${statusLabels[status] ?? status} · ${total} ${currency}`,
    }),
  },
});
