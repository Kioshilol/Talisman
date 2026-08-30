export type Locale = 'ru' | 'en';

export const locales: Locale[] = ['ru', 'en'];
export const defaultLocale: Locale = 'ru';

const dict = {
  ru: {
    'site.title': 'TALISMAN — Пневматические ружья для подводной охоты',
    'site.description':
      'Талисман 55 — пневматическое ружьё для подводной охоты. Начало производства: сентябрь 2026. Поставки в Россию, Беларусь и Казахстан.',
    'nav.catalog': 'Каталог',
    'nav.about': 'О нас',
    'nav.service': 'Обслуживание',
    'nav.news': 'Новости',
    'nav.contacts': 'Контакты',
    'hero.eyebrow': 'Скоро в продаже',
    'hero.title.lead': 'Талисман',
    'hero.title.accent': '55',
    'hero.tagline': 'Надёжный, мощный, точный',
    'hero.text':
      'Конструкция ружья имеет ряд оригинальных решений, разработанных подводными охотниками с опытом более 30 лет.',
    'hero.note': 'Начало производства: сентябрь 2026. Поставки в Россию, Беларусь и Казахстан.',
    'hero.cta.catalog': 'Смотреть каталог',
    'hero.cta.video': 'Видео-обзоры',
    'stats.experience': 'Лет в подводной охоте',
    'stats.interchange': 'Взаимозаменяемость деталей',
    'stats.countries': 'Страны поставок',
    'catalog.title': 'Каталог ружей',
    'catalog.all': 'Все модели',
    'catalog.pageTitle': 'Каталог',
    'filter.all': 'Все',
    'filter.parts': 'Запчасти',
    'filter.accessories': 'Аксессуары',
    'product.series': 'Серия',
    'badge.hit': 'Хит',
    'badge.new': 'Новинка',
    'badge.sale': 'Акция',
    'product.soon': 'Скоро в продаже',
    'product.start': 'Начало производства: сентябрь 2026',
    'product.request': 'Оставить заявку',
    'product.specs': 'Характеристики',
    'product.features': 'Особенности',
    'product.backToCatalog': 'В каталог',
    'features.title': 'Почему Talisman',
    'features.serial.title': 'Серийное производство',
    'features.serial.text': 'Полная взаимозаменяемость деталей без подгонки',
    'features.warranty.title': 'Гарантия качества',
    'features.warranty.text': 'Прямая поддержка от конструктора',
    'features.disassembly.title': 'Быстрая разборка',
    'features.disassembly.text': 'Полная разборка за 1 минуту',
    'features.delivery.title': 'География поставок',
    'features.delivery.text': 'Россия, Беларусь, Казахстан',
    'cta.title': 'Хотите Талисман 55?',
    'cta.text': 'Напишите нам — ответим на вопросы и сообщим о старте продаж',
    'cta.button': 'Оставить заявку',
    'news.title': 'Новости',
    'news.empty': 'Пока новостей нет. Первые появятся ближе к началу производства.',
    'news.readMore': 'Читать',
    'news.backToNews': 'Все новости',
    'about.title': 'О нас',
    'service.title': 'Обслуживание',
    'cart.title': 'Корзина',
    'cart.empty': 'Корзина пуста',
    'cart.emptyHint': 'Загляните в каталог — там есть из чего выбрать',
    'cart.item': 'Товар',
    'cart.qty': 'Кол-во',
    'cart.price': 'Цена',
    'cart.total': 'Итого',
    'cart.remove': 'Убрать',
    'cart.orderTitle': 'Оформление заказа',
    'cart.orderHint':
      'Оставьте контакты — мы свяжемся с вами, уточним доставку и способ оплаты.',
    'form.name': 'Имя',
    'form.phone': 'Телефон или мессенджер',
    'form.comment': 'Комментарий к заказу',
    'form.submit': 'Отправить заявку',
    'form.success': 'Заявка отправлена! Мы свяжемся с вами в ближайшее время.',
    'form.error': 'Не удалось отправить. Напишите нам напрямую: info@talisman.by',
    'footer.rights': 'Все права защищены',
    'lang.ru': 'RU',
    'lang.en': 'EN',
  },
  en: {
    'site.title': 'TALISMAN — Pneumatic spearguns for underwater hunting',
    'site.description':
      'Talisman 55, a pneumatic speargun for underwater hunting. Production starts in September 2026. Shipping to Russia, Belarus and Kazakhstan.',
    'nav.catalog': 'Catalog',
    'nav.about': 'About',
    'nav.service': 'Service',
    'nav.news': 'News',
    'nav.contacts': 'Contacts',
    'hero.eyebrow': 'Coming soon',
    'hero.title.lead': 'Talisman',
    'hero.title.accent': '55',
    'hero.tagline': 'Reliable, powerful, accurate',
    'hero.text':
      'The speargun design carries a number of original solutions worked out by underwater hunters with over 30 years of experience.',
    'hero.note': 'Production starts in September 2026. Shipping to Russia, Belarus and Kazakhstan.',
    'hero.cta.catalog': 'Browse catalog',
    'hero.cta.video': 'Video reviews',
    'stats.experience': 'Years of underwater hunting',
    'stats.interchange': 'Interchangeable parts',
    'stats.countries': 'Shipping countries',
    'catalog.title': 'Speargun catalog',
    'catalog.all': 'All models',
    'catalog.pageTitle': 'Catalog',
    'filter.all': 'All',
    'filter.parts': 'Spare parts',
    'filter.accessories': 'Accessories',
    'product.series': 'Series',
    'badge.hit': 'Top pick',
    'badge.new': 'New',
    'badge.sale': 'Sale',
    'product.soon': 'Coming soon',
    'product.start': 'Production starts in September 2026',
    'product.request': 'Request a unit',
    'product.specs': 'Specifications',
    'product.features': 'Highlights',
    'product.backToCatalog': 'Back to catalog',
    'features.title': 'Why Talisman',
    'features.serial.title': 'Serial production',
    'features.serial.text': 'Fully interchangeable parts, no fitting required',
    'features.warranty.title': 'Quality guarantee',
    'features.warranty.text': 'Direct support from the designer',
    'features.disassembly.title': 'Quick disassembly',
    'features.disassembly.text': 'Full teardown in 1 minute',
    'features.delivery.title': 'Shipping map',
    'features.delivery.text': 'Russia, Belarus, Kazakhstan',
    'cta.title': 'Want a Talisman 55?',
    'cta.text': 'Write to us — we will answer your questions and tell you when sales start',
    'cta.button': 'Request a unit',
    'news.title': 'News',
    'news.empty': 'No news yet. The first ones will land closer to the production start.',
    'news.readMore': 'Read',
    'news.backToNews': 'All news',
    'about.title': 'About us',
    'service.title': 'Service',
    'cart.title': 'Cart',
    'cart.empty': 'Your cart is empty',
    'cart.emptyHint': 'Check out the catalog — plenty to choose from',
    'cart.item': 'Item',
    'cart.qty': 'Qty',
    'cart.price': 'Price',
    'cart.total': 'Total',
    'cart.remove': 'Remove',
    'cart.orderTitle': 'Place an order',
    'cart.orderHint': 'Leave your contacts — we will get back to you about delivery and payment.',
    'form.name': 'Name',
    'form.phone': 'Phone or messenger',
    'form.comment': 'Order comment',
    'form.submit': 'Send request',
    'form.success': 'Request sent! We will contact you shortly.',
    'form.error': 'Sending failed. Contact us directly: info@talisman.by',
    'footer.rights': 'All rights reserved',
    'lang.ru': 'RU',
    'lang.en': 'EN',
  },
} as const;

export type MessageKey = keyof (typeof dict)['ru'];

export function getLocale(astroLocale: string | undefined): Locale {
  return astroLocale === 'en' ? 'en' : 'ru';
}

export function useTranslations(locale: Locale) {
  return (key: MessageKey): string => dict[locale][key] ?? dict.ru[key];
}

/** Locale-aware link: ru has no prefix, en is /en/... */
export function localePath(locale: Locale, path: string): string {
  const normalized = path.startsWith('/') ? path : `/${path}`;
  return locale === 'en' ? `/en${normalized}` : normalized;
}

/** The same path in the other locale (for the language switcher) */
export function switchLocalePath(currentPath: string, target: Locale): string {
  const bare = currentPath.replace(/^\/en(\/|$)/, '/');
  return target === 'en' ? `/en${bare === '/' ? '' : bare}` || '/en' : bare;
}
