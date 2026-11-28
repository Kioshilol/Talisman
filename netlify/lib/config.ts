/**
 * Runtime configuration of the order functions, read from environment variables
 * set in the Netlify UI (variables from netlify.toml reach the build only).
 */

function env(name: string): string | undefined {
  const value = process.env[name];
  return value === undefined || value === '' ? undefined : value;
}

export const config = {
  /** Mirrors PUBLIC_SHOP_ENABLED of the site build: the API is closed while the shop is off */
  shopEnabled: env('PUBLIC_SHOP_ENABLED') === 'true',

  // The project id and dataset are public and fixed, as in studio/sanity.config.ts
  sanityProjectId: env('PUBLIC_SANITY_PROJECT_ID') ?? '786bstzj',
  sanityDataset: env('PUBLIC_SANITY_DATASET') ?? 'production',
  /** Token with write access (Editor role), needed to store orders */
  sanityWriteToken: env('SANITY_WRITE_TOKEN'),

  /** Payment provider id, see netlify/lib/payments */
  paymentProvider: env('PAYMENT_PROVIDER') ?? 'mock',
  /** The mock provider marks orders paid without money; production refuses it unless this is set */
  allowMockPayments: env('ALLOW_MOCK_PAYMENTS') === 'true',

  telegramBotToken: env('TELEGRAM_BOT_TOKEN'),
  telegramChatId: env('TELEGRAM_CHAT_ID'),
};
