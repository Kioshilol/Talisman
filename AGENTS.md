# TALISMAN, online store of pneumatic spearguns

Static Astro 5 site **without a backend**. Content comes from the Sanity headless CMS
(project `786bstzj`, dataset `production`); without the env vars the build falls back
to mock data. Communication with the client is in Russian; all files (code, comments,
docs) are in English. Russian appears only in site content and locale dictionaries.

## Writing style

- Follow industry best practices in code and docs; keep them looking like an
  experienced human engineer wrote them, with no AI-typical tells.
- No em dashes ("—") in code, comments, docs, or commit messages: use a plain
  hyphen or rephrase. Site content (pages, dictionaries, mock data) keeps normal
  Russian typography and is exempt.

## Key decisions (do not change without discussion)

- **Stack:** Astro (static output), no UI frameworks; interactivity via vanilla `<script>` in components.
  The only runtime dependency besides Astro and Sanity is `three`, loaded on demand by the preview page.
- **CMS:** Sanity. Single data access point is `src/lib/data.ts`: when
  `PUBLIC_SANITY_PROJECT_ID` is set (see `.env.example`), data comes from Sanity (GROQ),
  otherwise from `src/data/products.json` and `src/data/posts.json`. Mock data structure
  matches the schemas in `studio/schemaTypes/` 1:1; when changing fields, update both places.
- **Sanity Studio:** a separate app in `studio/` (own package.json; `npm run dev`
  inside the folder). No Russian strings in Studio code: field labels live in
  `studio/locales/` dictionaries (ru by default, switch via `SANITY_STUDIO_LOCALE`).
- **i18n:** RU is primary, no prefix; EN is `/en/...` via fallback rewrite
  (astro.config.mjs). UI strings live in `src/lib/i18n.ts` dictionaries; EN content is still Russian.
- **Cart:** currently switched off (`PUBLIC_SHOP_ENABLED`, see `src/lib/shop.ts`), the gun
  goes into production in September 2026: the topbar icon, prices and add-to-cart buttons
  are gone, the "coming soon" label and a mailto request take their place. The machinery
  is still there and can be turned back on: localStorage (`talisman_cart_v1`) via the
  shared client module `src/lib/cart-client.ts`, imported by the Base layout script
  (add-to-cart, badge) and the `/cart` page. Checkout: POST to `/api/orders`
  (Netlify functions in `netlify/`), then card payment and `/order/success` or `/order/fail`.
- **Product art:** an uploaded Sanity photo (`image` field, rendered via
  `sanityImageUrl` from `src/lib/sanity.ts`) when present; otherwise the parametric SVG
  `src/components/GunSvg.astro` (barrel length scales with `lengthMm`, separate variants
  for parts/accessories).
- **Design:** built around the brand mark (ink-black condensed lettering with a harpoon
  running through it, `public/talisman-wordmark.png`; the fish icon `public/talisman-icon.png`
  and `favicon.ico` for the tab). The whole design system is in `src/styles/global.css`:
  CSS variables, paper background `#f6f5f0`, ink `#161615`, one green accent `#17804e`
  taken from the grip, 4px/8px radii, 1px rules. Fonts: Oswald (uppercase display) +
  Golos Text (body), both with Cyrillic. The wordmark is always an image (topbar, footer,
  breadcrumbs, the ghost word on the preview page), never typed text. The harpoon motif is
  the `Harpoon.astro` component (full rule, short rule under page titles, tip for links).
  Keep it restrained: no extra colours, no decorative gradients. Build new pages from the
  existing global.css classes.
- **Home page (`/`, formerly `/preview`, which now redirects):** the Talisman 55 showcase, ported from the client's
  `talisman-site` mock. Its styles live in `src/styles/preview.css`, the scripts in
  `src/scripts/`. In the interim release (November 2026) the hero shows a still photo
  and the spear section is removed; the 3D model is switched off by not importing
  `src/scripts/preview-gun.ts` in `src/pages/index.astro` (one dynamic import brings it
  back). When on, the hero holds an interactive 3D model built in the browser from the
  cut-out photo `src/assets/preview/ruzhe.webp`: `preview-gun.ts` reads the alpha mask,
  turns the barrel into a body of revolution, builds the grip, housing and guard as a
  rounded moulding from a distance field (marching squares; the finger cut-out is a
  real hole) and projects the photo onto the geometry.
  So the photo must stay a clean cut-out with a transparent background, muzzle up, grip
  to the left; replacing it with a better photo improves the model automatically. The
  current cut-outs are the client ones (shot on a wooden floor) with polished edges; a
  photo on white paper in good, even light would give cleaner edges, so ask for that
  for any new product photo (the dim white-paper shot tried in November 2026 lost the
  highlights on the black barrel and looked worse). The
  same photo is the no-WebGL fallback. The copy comes from the `preview.*` keys in
  `src/lib/i18n.ts`, the specs from the CMS product `talisman-55`.

## Structure

- `src/pages/`: index (the Talisman 55 showcase), catalog/index, catalog/[slug], about, service, news/index, news/[slug], cart, order/success, order/fail
- `src/components/`: Topbar, Footer, ProductCard, GunSvg, Features, Cta, Harpoon
- `src/lib/`: data.ts (content access), sanity.ts, i18n.ts, types.ts, shop.ts, cart-client.ts
- `src/scripts/`: preview-page.ts (depth gauge, parts picker), preview-gun.ts (3D model, dynamic import)
- `src/assets/preview/`: product photos for the preview page (cut-outs with alpha)
- `src/styles/`: global.css (design system), preview.css (preview page only)
- `netlify/`: order and payment functions (`functions/`) with shared code in `lib/`
- `studio/`: Sanity Studio with `schemaTypes/` (product, post) and `locales/` (ru/en label dictionaries)

## Development

Run the dev server in the background:

```
astro dev --background
```

Manage it with `astro dev stop`, `astro dev status`, `astro dev logs`.
Pre-commit check: `npm run build` (9 routes plus the /preview redirects, including /en; the CMS holds a
single product and no posts). Visual check: `npm run preview`, then screenshots with
headless Chrome through puppeteer-core with device emulation (plain `--window-size`
cannot go below the desktop minimum width, so mobile shots come out cropped).

## Upcoming tasks (status as of November 2026)

1. ~~Create the Sanity project, deploy Studio, copy schemas, fill in content~~ Done:
   project `786bstzj`, content imported, the build reads from the CMS.
2. ~~Redesign around the brand mark, add the Talisman 55 preview page with the 3D model~~ Done.
3. Finish order intake: Netlify functions in `netlify/` exist (orders, mock payment,
   webhook, status) but are not wired to a real payment provider yet; the shop stays
   off (`PUBLIC_SHOP_ENABLED`) until production starts.
4. Deploy to static hosting (Netlify) + rebuild webhook from Sanity: done for the
   Netlify preview domain, the custom domain is pending DNS.
5. Translate content to EN (now that the CMS is connected).

## Documentation

Full documentation: https://docs.astro.build

- [Routing](https://docs.astro.build/en/guides/routing/)
- [Astro components](https://docs.astro.build/en/basics/astro-components/)
- [Internationalization](https://docs.astro.build/en/guides/internationalization/)
