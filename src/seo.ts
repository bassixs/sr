import { legalPages, routes } from './content';

export const SITE_ORIGIN = 'https://star40.ru';
export const SITE_TITLE = 'Калужский санаторий Звездный — официальный информационный сайт';
export const SITE_NAME = 'Калужский санаторий Звездный';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-cover.webp`;

export const PRERENDER_ROUTES: string[] = routes.map((route) => route.path);

export const routeDescriptions: Record<string, string> = {
  '/': 'Калужский санаторий Звездный: лечение, процедуры, врачи, проживание, цены, документы и официальная информация для гостей.',
  '/about':
    'Информация о Калужском санатории Звездный: лечебная база, лесная территория, инфраструктура, история и особенности санаторного восстановления.',
  '/treatment':
    'Программы и профили лечения в санатории Звездный: кому подходит курс, как назначаются процедуры и какие ограничения важно учитывать.',
  '/procedures':
    'Процедуры санатория Звездный: водолечение, ЛФК, физиотерапия, массаж, природные факторы и правила назначения врачом.',
  '/doctors':
    'Руководство, врачи и медицинский персонал Калужского санатория Звездный: состав администрации, принципы работы команды и медицинское сопровождение гостей.',
  '/stay':
    'Проживание, питание и инфраструктура санатория Звездный: распорядок дня, номера, лечебное питание и условия пребывания.',
  '/prepare':
    'Подготовка к заезду в санаторий Звездный: документы, санаторно-курортная карта, правила пребывания и практические подсказки для гостей.',
  '/prices':
    'Цены, путевки и график заездов санатория Звездный на 2027 год: действующий прейскурант 2026 года, платные услуги и официальные документы.',
  '/official':
    'Официальная информация санатория Звездный: лицензия, устав, ЕГРЮЛ, реквизиты, права пациента, контролирующие органы и платные услуги.',
  '/news':
    'Новости и объявления Калужского санатория Звездный: график заездов, прейскурант платных услуг, официальные обновления и памятки для гостей.',
  '/contacts':
    'Контактные данные и адреса Калужского санатория Звездный, а также быстрые ссылки на документы и правила для гостей.',
  ...Object.fromEntries(legalPages.map((page) => [page.path, page.intro])),
};

export type RouteMeta = {
  title: string;
  description: string;
  canonicalUrl: string;
  isNotFound: boolean;
};

export function getRouteDescription(path: string): string {
  return routeDescriptions[path] ?? routeDescriptions['/'];
}

export function getCanonicalHref(path: string, basePath = ''): string {
  const normalized = path === '/' ? '/' : path;
  return `${basePath}${normalized}`;
}

export function getRouteMeta(path: string): RouteMeta {
  const route = routes.find((item) => item.path === path);

  if (!route) {
    return {
      title: 'Страница не найдена — Калужский санаторий Звездный',
      description:
        'Запрошенная страница не найдена. Перейдите на главную страницу или выберите нужный раздел официального сайта Калужского санатория Звездный.',
      canonicalUrl: '',
      isNotFound: true,
    };
  }

  return {
    title: path === '/' ? SITE_TITLE : `${route.label} — ${SITE_NAME}`,
    description: getRouteDescription(path),
    canonicalUrl: path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`,
    isNotFound: false,
  };
}

export function getOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalOrganization',
    name: 'ГАУЗ Калужской области "Калужский санаторий "Звездный"',
    alternateName: SITE_NAME,
    url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}/brand-emblem.png`,
    image: DEFAULT_OG_IMAGE,
    telephone: ['+7 (4842) 509-590', '+7 (4842) 509-328'],
    email: 'zvezdnyi@adm.kaluga.ru',
    areaServed: {
      '@type': 'AdministrativeArea',
      name: 'Калужская область',
    },
    address: {
      '@type': 'PostalAddress',
      postalCode: '249144',
      addressRegion: 'Калужская область',
      addressLocality: 'Перемышльский район, с. Корекозево',
      addressCountry: 'RU',
    },
    description:
      'Государственное автономное учреждение здравоохранения Калужской области для санаторно-курортного лечения и оздоровления взрослых и детей с 4 лет.',
    taxID: '4027055653',
    identifier: {
      '@type': 'PropertyValue',
      name: 'ОГРН',
      value: '1024001182138',
    },
  };
}

export function getBreadcrumbJsonLd(path: string) {
  if (path === '/') {
    return null;
  }

  const route = routes.find((item) => item.path === path);
  if (!route) {
    return null;
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Главная',
        item: `${SITE_ORIGIN}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: route.label,
        item: `${SITE_ORIGIN}${route.path}`,
      },
    ],
  };
}
