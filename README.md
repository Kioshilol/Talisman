# TALISMAN, online store of pneumatic spearguns

Static site built with [Astro](https://astro.build), no backend. Content comes from the
[Sanity](https://sanity.io) headless CMS; without Sanity env vars the build falls back to
mock data in `src/data/*.json` (its structure matches the Sanity schemas 1:1).

## Commands

| Command           | Action                                        |
| :---------------- | :-------------------------------------------- |
| `npm install`     | Install dependencies                          |
| `npm run dev`     | Dev server at `localhost:4321`                |
| `npm run build`   | Build the site into `./dist/`                 |
| `npm run preview` | Preview the built site locally                |

## Structure

```text
src/
├── components/     Topbar, Footer, ProductCard, GunSvg (product art), Features, Cta, Harpoon
├── layouts/        Base.astro, the shared shell + cart script (localStorage)
├── lib/
│   ├── data.ts     Single content access point (Sanity or mock)
│   ├── sanity.ts   Sanity client (enabled via env vars)
│   ├── i18n.ts     RU/EN dictionaries and locale helpers
│   └── types.ts    Product and Post types
├── data/           Mock data (products, news), build fallback when CMS is off
├── pages/          Home (Talisman 55 showcase), catalog, product page, about, service, news, cart, order status
├── scripts/        Preview page scripts: depth gauge, parts picker, 3D model built from the photo
├── assets/preview/ Product photos (cut-outs) for the preview page
└── styles/         global.css (design system), preview.css (preview page)
netlify/            Order and payment functions
studio/             Sanity Studio: schemaTypes/ (product, post), locales/ (ru/en UI strings)
```

## Design

The design system is built around the brand mark: ink-black condensed type (Oswald)
with Golos Text for body copy, a paper background, one green accent from the grip and
the harpoon from the wordmark as the recurring motif. Everything lives in
`src/styles/global.css`. The home page shows the Talisman 55 with an interactive
3D model that the browser builds from the cut-out product photo (`src/scripts/preview-gun.ts`).

## Localization

- Russian is the primary language, no prefix: `/catalog`, `/news`
- English uses a prefix: `/en/catalog` (until content is translated in the CMS,
  EN pages show Russian content with an English interface)

## Cart and orders

The cart is switched off until production starts (September 2026): the site shows a
"coming soon" pill and a mailto request instead of prices and add-to-cart buttons. The
code below still works and only needs the buttons back.

The cart lives in `localStorage`, no backend required. Checkout:

- with `PUBLIC_ORDER_ENDPOINT` set (Formspree/Basin/own webhook) the order is sent as a POST request;
- otherwise an email draft to `info@talisman.by` opens with the order summary.

## Sanity

Project `786bstzj`, dataset `production` (managed at https://www.sanity.io/manage).

- Content editing: https://talisman.sanity.studio (or locally: `cd studio && npm run dev` → `localhost:3333`).
- Site build reads the CMS when `PUBLIC_SANITY_PROJECT_ID` is set (copy `.env.example` → `.env`).
- Studio field labels are localized via dictionaries in `studio/locales/`
  (Russian by default, switch with `SANITY_STUDIO_LOCALE`).

## Deploy

Hosted on Netlify: https://sprightly-haupia-bda009.netlify.app (builds from the `main`
branch of https://github.com/Kioshilol/Talisman). Publishing in Sanity Studio triggers
a rebuild automatically via the `netlify-rebuild` webhook. The custom domain
`talismanseagun.ru` is pending DNS setup at the registrar (REG.RU).
