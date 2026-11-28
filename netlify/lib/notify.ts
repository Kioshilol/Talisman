import { roundMoney } from './checkout';
import { config } from './config';
import { messages as m } from './messages';
import type { Order } from './types';

export type Notifier = (order: Order) => Promise<void>;

function formatOrder(order: Order): string {
  const c = order.customer;
  const title = order.status === 'paid' ? m.paidTitle : m.failedTitle;
  const lines = [
    `${title} ${order.number}`,
    '',
    ...order.items.map((i) => `${i.name} x${i.qty} = ${roundMoney(i.price * i.qty)} ${order.currency}`),
    `${m.total}: ${order.total} ${order.currency}`,
    '',
    `${m.customer}: ${c.name}`,
    `${m.phone}: ${c.phone}`,
    `${m.email}: ${c.email}`,
    `${m.delivery}: ${m.countries[c.country]}, ${c.city}, ${c.address}`,
  ];
  if (c.comment) lines.push(`${m.comment}: ${c.comment}`);
  return lines.join('\n');
}

/** Sends the order to the manager's Telegram chat; a no-op when the bot is not configured */
export const telegramNotifier: Notifier = async (order) => {
  if (!config.telegramBotToken || !config.telegramChatId) {
    console.warn(`Telegram is not configured, order ${order.number} notification skipped`);
    return;
  }
  const res = await fetch(`https://api.telegram.org/bot${config.telegramBotToken}/sendMessage`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ chat_id: config.telegramChatId, text: formatOrder(order) }),
  });
  if (!res.ok) {
    console.error(`Telegram notification for ${order.number} failed: ${res.status} ${await res.text()}`);
  }
};
