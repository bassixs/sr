import { legalPages, licensedWorkGroups, routes } from './content';

export const SITE_ORIGIN = 'https://star40.ru';
export const SITE_NAME = 'Калужский санаторий «Звёздный»';
export const DEFAULT_OG_IMAGE = `${SITE_ORIGIN}/og-cover.webp`;

export const PRERENDER_ROUTES: string[] = routes.map((route) => route.path);

export const routeTitles: Record<string, string> = {
  '/': 'Санаторий «Звёздный» в Калуге — официальный сайт ГАУЗ КО',
  '/about': 'О санатории «Звёздный» — лечебная база и территория в Калужской области',
  '/treatment': 'Санаторно-курортное лечение в Калужской области — санаторий «Звёздный»',
  '/procedures': 'Лечебные процедуры санатория «Звёздный» — бассейн, ЛФК, физиотерапия',
  '/doctors': 'Врачи и медицинский персонал — Калужский санаторий «Звёздный»',
  '/stay': 'Проживание, номера и питание — санаторий «Звёздный» (Калуга)',
  '/prepare': 'Документы для заезда и памятка гостю — санаторий «Звёздный»',
  '/prices': 'Цены на путёвки и график заездов 2027 — санаторий «Звёздный» (Калуга)',
  '/official': 'Лицензия и официальные документы — ГАУЗ КО «Санаторий «Звёздный»',
  '/news': 'Новости и объявления — Калужский санаторий «Звёздный»',
  '/contacts': 'Контакты и адреса (Корекозево, Андреевское) — санаторий «Звёздный»',
  '/privacy': 'Обработка персональных данных — Калужский санаторий «Звёздный»',
  '/accessibility': 'Доступная среда и версия для слабовидящих — санаторий «Звёздный»',
  '/quality': 'Независимая оценка качества услуг — санаторий «Звёздный» (Калуга)',
  '/anti-corruption': 'Противодействие коррупции и обращения граждан — санаторий «Звёздный»',
};

export const routeDescriptions: Record<string, string> = {
  '/': 'Официальный сайт ГАУЗ КО «Калужский санаторий «Звёздный»: санаторно-курортное лечение и отдых в Калужской области, цены на путёвки, график заездов и документы.',
  '/about':
    'Калужский санаторий «Звёздный» в лесном массиве (Перемышльский р-н, с. Корекозево): база на 150 коек, инфраструктура, фотогалерея и отдых с детьми с 4 лет.',
  '/treatment':
    'Программы и профили санаторно-курортного лечения в санатории «Звёздный» (Калужская область): оздоровление взрослых и детей с 4 лет, курсовка и приём врача.',
  '/procedures':
    'Медицинские процедуры в Калужском санатории «Звёздный»: лечебное плавание в бассейне, водолечение, грязелечение, массаж, ЛФК и аппаратная физиотерапия.',
  '/doctors':
    'Медицинское сопровождение в санатории «Звёздный» (Калуга): руководство учреждения, профили специалистов, первичный приём и наблюдение на курсе лечения.',
  '/stay':
    'Условия проживания в Калужском санатории «Звёздный»: категории номеров, лечебное питание, распорядок дня, досуг, библиотека и лесная территория.',
  '/prepare':
    'Подготовка к заезду в санаторий «Звёздный» (Калуга): перечень документов для взрослых и детей, санаторно-курортная карта (072/у, 076/у) и правила пребывания.',
  '/prices':
    'Официальные цены на путёвки, проживание и платные услуги санатория «Звёздный» в Калуге: действующий прейскурант 2026 года и график заездов на 2027 год.',
  '/official':
    'Официальные сведения ГАУЗ КО «Калужский санаторий «Звёздный»: медицинская лицензия Л041-01158-40/00355687, устав, ЕГРЮЛ, реквизиты, руководство и надзор.',
  '/news':
    'Официальные новости и объявления санатория «Звёздный» (Калуга): публикация графика заездов, прейскуранта платных услуг и полезные памятки для гостей.',
  '/contacts':
    'Контактные телефоны, электронная почта и официальные адреса санатория «Звёздный»: г. Калуга, д. Андреевское и Перемышльский район, с. Корекозево.',
  ...Object.fromEntries(legalPages.map((page) => [page.path, page.intro])),
};

export const SITE_TITLE = routeTitles['/'];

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
      title: 'Страница не найдена — Калужский санаторий «Звёздный»',
      description:
        'Запрошенная страница не найдена. Перейдите на главную страницу или выберите нужный раздел официального сайта Калужского санатория «Звёздный».',
      canonicalUrl: '',
      isNotFound: true,
    };
  }

  return {
    title: routeTitles[path] ?? `${route.label} — ${SITE_NAME}`,
    description: getRouteDescription(path),
    canonicalUrl: path === '/' ? `${SITE_ORIGIN}/` : `${SITE_ORIGIN}${path}`,
    isNotFound: false,
  };
}

export function getOrganizationJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'MedicalOrganization',
    '@id': `${SITE_ORIGIN}/#organization`,
    name: 'ГАУЗ Калужской области "Калужский санаторий "Звездный"',
    legalName: 'Государственное автономное учреждение здравоохранения Калужской области "Калужский санаторий "Звездный"',
    alternateName: ['Калужский санаторий «Звёздный»', 'Калужский санаторий Звездный', 'Санаторий Звёздный Калуга'],
    url: `${SITE_ORIGIN}/`,
    logo: `${SITE_ORIGIN}/brand-emblem.png`,
    image: DEFAULT_OG_IMAGE,
    telephone: ['+7 (4842) 509-590', '+7 (4842) 509-328', '+7 (4842) 509-334'],
    faxNumber: '+7 (4842) 509-328',
    email: 'zvezdnyi@adm.kaluga.ru',
    contactPoint: [
      {
        '@type': 'ContactPoint',
        contactType: 'Бронирование и вопросы по путёвкам',
        telephone: '+7 (4842) 509-590',
        email: 'zvezdnyi_kaluga@mail.ru',
        areaServed: 'RU',
        availableLanguage: ['ru'],
      },
      {
        '@type': 'ContactPoint',
        contactType: 'Приёмная и официальные вопросы',
        telephone: '+7 (4842) 509-328',
        email: 'zvezdnyi@adm.kaluga.ru',
        areaServed: 'RU',
        availableLanguage: ['ru'],
      },
    ],
    address: {
      '@type': 'PostalAddress',
      postalCode: '248912',
      addressRegion: 'Калужская область',
      addressLocality: 'г. Калуга, д. Андреевское',
      addressCountry: 'RU',
    },
    location: {
      '@type': 'Place',
      name: 'Лечебная база ГАУЗ КО «Калужский санаторий «Звёздный»',
      address: {
        '@type': 'PostalAddress',
        postalCode: '249144',
        addressRegion: 'Калужская область',
        addressLocality: 'Перемышльский район, с. Корекозево',
        streetAddress: 'территория ГАУЗ Калужский санаторий «Звездный»',
        addressCountry: 'RU',
      },
    },
    parentOrganization: {
      '@type': 'GovernmentOrganization',
      name: 'Министерство здравоохранения Калужской области',
      url: 'https://minzdrav.admoblkaluga.ru/',
    },
    employee: {
      '@type': 'Person',
      name: 'Власова Марина Алексеевна',
      jobTitle: 'исполняющий обязанности директора',
    },
    areaServed: {
      '@type': 'AdministrativeArea',
      name: 'Калужская область',
    },
    description:
      'Государственное автономное учреждение здравоохранения Калужской области для санаторно-курортного лечения и оздоровления взрослых и детей с 4 лет.',
    taxID: '4027055653',
    identifier: [
      { '@type': 'PropertyValue', name: 'ИНН', value: '4027055653' },
      { '@type': 'PropertyValue', name: 'КПП', value: '402701001' },
      { '@type': 'PropertyValue', name: 'ОГРН', value: '1024001182138' },
      { '@type': 'PropertyValue', name: 'ОКПО', value: '14034155' },
      { '@type': 'PropertyValue', name: 'Основной ОКВЭД', value: '86.90.4' },
      { '@type': 'PropertyValue', name: 'Лицензия на медицинскую деятельность', value: 'Л041-01158-40/00355687' },
    ],
    hasCredential: {
      '@type': 'EducationalOccupationalCredential',
      credentialCategory: 'Лицензия на медицинскую деятельность',
      identifier: 'Л041-01158-40/00355687',
      recognizedBy: {
        '@type': 'GovernmentOrganization',
        name: 'Министерство здравоохранения Калужской области',
      },
    },
    knowsAbout: licensedWorkGroups[0].items,
  };
}

export function getWebsiteJsonLd() {
  return {
    '@context': 'https://schema.org',
    '@type': 'WebSite',
    '@id': `${SITE_ORIGIN}/#website`,
    url: `${SITE_ORIGIN}/`,
    name: SITE_NAME,
    alternateName: 'ГАУЗ КО «Калужский санаторий «Звёздный» — официальный сайт',
    inLanguage: 'ru-RU',
    publisher: {
      '@id': `${SITE_ORIGIN}/#organization`,
    },
  };
}

export function getWebPageJsonLd(path: string) {
  const meta = getRouteMeta(path);
  if (meta.isNotFound || !meta.canonicalUrl) {
    return null;
  }

  return {
    '@context': 'https://schema.org',
    '@type': 'WebPage',
    '@id': `${meta.canonicalUrl}#webpage`,
    url: meta.canonicalUrl,
    name: meta.title,
    description: meta.description,
    inLanguage: 'ru-RU',
    isPartOf: {
      '@id': `${SITE_ORIGIN}/#website`,
    },
    about: {
      '@id': `${SITE_ORIGIN}/#organization`,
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
