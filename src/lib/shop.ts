import type { Product } from './types';

/**
 * Online sales switch. Off: the pre-launch site with "coming soon" pills and a
 * mailto request. On: prices, add-to-cart buttons, the topbar cart and checkout
 * with payment through the Netlify functions (netlify/functions). The functions
 * read the same variable, so set it in the Netlify UI, not in netlify.toml.
 */
export const shopEnabled = import.meta.env.PUBLIC_SHOP_ENABLED === 'true';

/** A product can be bought online only with the shop on and both prices set in the CMS */
export function isPurchasable(product: Pick<Product, 'priceRub' | 'priceByn'>): boolean {
  return shopEnabled && product.priceRub > 0 && product.priceByn > 0;
}
