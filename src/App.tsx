import {
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import heroImage from '../photo/1.webp';
import {
  activeSchedule,
  administrationDepartment,
  administrationMembers,
  advantages,
  arrivalDocumentGroups,
  arrivalFlow,
  arrivalTips,
  audienceCards,
  careTeamFlow,
  contactChannels,
  contactDetailGroups,
  contactRouteNotes,
  contacts,
  currentPricelist,
  doctorCardTemplate,
  doctorProfiles,
  externalResources,
  getOfficialDocuments,
  guestJourney,
  homeTaskLinks,
  infrastructure,
  institutionDetails,
  legalPages,
  leisureCards,
  licenseDetails,
  licensedWorkGroups,
  mealDetails,
  news,
  oversightContacts,
  packingList,
  paidServiceRules,
  patientRightsGroups,
  procedureAssignmentFlow,
  procedureGroups,
  procedureHighlights,
  procedurePurposeDetails,
  procedureRules,
  procedureSafetyGroups,
  roomCategoryDetails,
  roomNotes,
  routes,
  staffPublicationRules,
  staffRoleGroups,
  stayComfort,
  stayInfrastructureGroups,
  stayQuestions,
  stayRoutine,
  stayRules,
  teamPrinciples,
  transitionalSchedule,
  treatmentMyths,
  treatmentPrinciples,
  treatmentProfileDetails,
  treatmentProgramDetails,
  treatmentPrograms,
  treatmentSafetyGroups,
  type ChecklistGroup,
  type DetailGroup,
  type InfoCard,
  type LegalPageContent,
  type PriceGroup,
  type ScheduleRow,
} from './content';
import { SanatoriumGallery } from './gallery';
import { getActiveScheduleRows, getMoscowDateKey, getMsUntilNextMoscowMidnight } from './schedule';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');

const BOOKING_PHONE = '+7 (4842) 509-590';
const BOOKING_EMAIL = 'zvezdnyi_kaluga@mail.ru';
const OFFICIAL_EMAIL = 'zvezdnyi@adm.kaluga.ru';

type NavChild = { label: string; to: string; matchPath: string };
type NavItem = { id: string; label: string; path: string; children?: NavChild[] };

const primaryNavigation: NavItem[] = [
  {
    id: 'about',
    label: 'О санатории',
    path: '/about',
    children: [
      { label: 'О санатории', to: '/about', matchPath: '/about' },
      { label: 'Фотогалерея', to: '/about#gallery', matchPath: '/about#gallery' },
      { label: 'Новости', to: '/news', matchPath: '/news' },
    ],
  },
  {
    id: 'treatment',
    label: 'Лечение',
    path: '/treatment',
    children: [
      { label: 'Программы и профили', to: '/treatment', matchPath: '/treatment' },
      { label: 'Процедуры', to: '/procedures', matchPath: '/procedures' },
      { label: 'Врачи и персонал', to: '/doctors', matchPath: '/doctors' },
    ],
  },
  { id: 'stay', label: 'Проживание', path: '/stay' },
  { id: 'prices', label: 'Цены и заезды', path: '/prices' },
  { id: 'prepare', label: 'Перед заездом', path: '/prepare' },
  {
    id: 'official',
    label: 'Официально',
    path: '/official',
    children: [
      { label: 'Сведения и документы', to: '/official', matchPath: '/official' },
      { label: 'Персональные данные', to: '/privacy', matchPath: '/privacy' },
      { label: 'Доступная среда', to: '/accessibility', matchPath: '/accessibility' },
      { label: 'Оценка качества', to: '/quality', matchPath: '/quality' },
      { label: 'Противодействие коррупции', to: '/anti-corruption', matchPath: '/anti-corruption' },
    ],
  },
  { id: 'contacts', label: 'Контакты', path: '/contacts' },
];

const parentRouteMap: Record<string, { label: string; path: string }> = {
  '/news': { label: 'О санатории', path: '/about' },
  '/procedures': { label: 'Лечение', path: '/treatment' },
  '/doctors': { label: 'Лечение', path: '/treatment' },
  '/privacy': { label: 'Официально', path: '/official' },
  '/accessibility': { label: 'Официально', path: '/official' },
  '/quality': { label: 'Официально', path: '/official' },
  '/anti-corruption': { label: 'Официально', path: '/official' },
};

const heroFacts = ['40+ лет опыта', '150 коек', 'дети с 4 лет', 'скважина 201 м'];

const footerNavigation = [
  {
    title: 'Санаторий',
    paths: ['/', '/about', '/treatment', '/procedures', '/doctors'],
  },
  {
    title: 'Поездка',
    paths: ['/stay', '/prepare', '/prices', '/contacts', '/news'],
  },
  {
    title: 'Официально',
    paths: ['/official', '/privacy', '/accessibility', '/quality', '/anti-corruption'],
  },
];

const routeDescriptions: Record<string, string> = {
  '/': 'Калужский санаторий Звездный: лечение, процедуры, врачи, проживание, цены, документы и официальная информация для гостей.',
  '/about': 'Информация о Калужском санатории Звездный: лечебная база, лесная территория, инфраструктура и особенности санаторного восстановления.',
  '/treatment': 'Программы и профили лечения в санатории Звездный: форматы курса, медицинские направления, показания и ограничения.',
  '/procedures': 'Процедуры санатория Звездный: водолечение, ЛФК, физиотерапия, массаж, природные факторы и правила назначения врачом.',
  '/doctors': 'Врачи и медицинское сопровождение в санатории Звездный: роли специалистов, порядок первичного приёма и наблюдения во время курса.',
  '/stay': 'Проживание, питание и инфраструктура санатория Звездный: распорядок дня, категории номеров, лечебное питание и условия пребывания.',
  '/prepare': 'Подготовка к заезду в санаторий Звездный: документы, санаторно-курортная карта, правила пребывания и практические подсказки для гостей.',
  '/prices': 'Цены, путевки и график заездов санатория Звездный на 2027 год: действующий прейскурант 2026 года, платные услуги и официальные документы.',
  '/official': 'Официальная информация санатория Звездный: лицензия, устав, ЕГРЮЛ, реквизиты, права пациента, контролирующие органы и платные услуги.',
  '/news': 'Новости и объявления Калужского санатория Звездный: события учреждения, памятки и информационные сообщения для гостей.',
  '/contacts': 'Контактные данные и адреса Калужского санатория Звездный, реквизиты учреждения и быстрые ссылки на документы для гостей.',
  ...Object.fromEntries(legalPages.map((page) => [page.path, page.intro])),
  '/anti-corruption': 'Справочные сведения и официальные материалы Калужского санатория Звездный по вопросам противодействия коррупции.',
};

function getRouteDescription(path: string) {
  return routeDescriptions[path] ?? routeDescriptions['/'];
}

function setMetaByName(name: string, content: string) {
  let element = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);

  if (!element) {
    element = document.createElement('meta');
    element.name = name;
    document.head.appendChild(element);
  }

  element.content = content;
}

function setMetaByProperty(property: string, content: string) {
  let element = document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`);

  if (!element) {
    element = document.createElement('meta');
    element.setAttribute('property', property);
    document.head.appendChild(element);
  }

  element.content = content;
}

function setCanonical(href: string) {
  let element = document.querySelector<HTMLLinkElement>('link[rel="canonical"]');

  if (!element) {
    element = document.createElement('link');
    element.rel = 'canonical';
    document.head.appendChild(element);
  }

  element.href = href;
}

function normalizePath(pathname: string) {
  let path = pathname;

  if (basePath && path.startsWith(basePath)) {
    path = path.slice(basePath.length) || '/';
  }

  if (!path.startsWith('/')) {
    path = `/${path}`;
  }

  return path.replace(/\/$/, '') || '/';
}

function splitTarget(target: string): { path: string; hash: string } {
  const hashIndex = target.indexOf('#');
  if (hashIndex === -1) {
    return { path: normalizePath(target), hash: '' };
  }
  const rawPath = target.slice(0, hashIndex) || '/';
  const hash = target.slice(hashIndex + 1);
  return { path: normalizePath(rawPath), hash };
}

function getHref(target: string) {
  if (target.startsWith('#')) {
    return target;
  }
  const { path, hash } = splitTarget(target);
  const normalized = path === '/' ? '/' : path;
  return `${basePath}${normalized}${hash ? `#${hash}` : ''}`;
}

function getAssetHref(path: string) {
  return `${basePath}${path}`;
}

function handleInternalClick(
  event: MouseEvent<HTMLAnchorElement>,
  to: string,
  onNavigate: (target: string) => void,
  onAfterClick?: () => void,
) {
  if (
    event.defaultPrevented ||
    event.button !== 0 ||
    event.metaKey ||
    event.ctrlKey ||
    event.shiftKey ||
    event.altKey
  ) {
    return;
  }
  event.preventDefault();
  onAfterClick?.();
  onNavigate(to);
}

function AppLink({
  to,
  onNavigate,
  onAfterClick,
  className,
  children,
  'aria-current': ariaCurrent,
  'aria-label': ariaLabel,
  style,
  animate,
}: {
  to: string;
  onNavigate: (target: string) => void;
  onAfterClick?: () => void;
  className?: string;
  children: ReactNode;
  'aria-current'?: 'page';
  'aria-label'?: string;
  style?: CSSProperties;
  animate?: boolean;
}) {
  return (
    <a
      className={className}
      href={getHref(to)}
      aria-current={ariaCurrent}
      aria-label={ariaLabel}
      style={style}
      data-animate={animate ? '' : undefined}
      onClick={(event) => handleInternalClick(event, to, onNavigate, onAfterClick)}
    >
      {children}
    </a>
  );
}

function useMoscowDateKey() {
  const [moscowDateKey, setMoscowDateKey] = useState(() => getMoscowDateKey());

  useEffect(() => {
    let timeoutId = 0;

    const syncAndSchedule = () => {
      const nextKey = getMoscowDateKey();
      setMoscowDateKey((prevKey) => (prevKey === nextKey ? prevKey : nextKey));
      window.clearTimeout(timeoutId);
      const delay = Math.max(getMsUntilNextMoscowMidnight(), 1000);
      timeoutId = window.setTimeout(syncAndSchedule, delay);
    };

    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        syncAndSchedule();
      }
    };

    syncAndSchedule();
    window.addEventListener('focus', syncAndSchedule);
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      window.clearTimeout(timeoutId);
      window.removeEventListener('focus', syncAndSchedule);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  return moscowDateKey;
}

function getDelay(index: number): CSSProperties {
  return { '--delay': `${Math.min(index, 6) * 60}ms` } as CSSProperties;
}

function scrollToHash(hash: string) {
  if (!hash) return false;
  const target = document.getElementById(hash);
  if (!target) return false;
  const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  target.scrollIntoView({ behavior: prefersReducedMotion ? 'auto' : 'smooth', block: 'start' });
  return true;
}

function App() {
  const [currentPath, setCurrentPath] = useState(() => normalizePath(window.location.pathname));
  const [routeAnnouncement, setRouteAnnouncement] = useState('');
  const moscowDateKey = useMoscowDateKey();
  const mainRef = useRef<HTMLElement | null>(null);
  const pendingHashRef = useRef<string>('');
  const hasNavigatedRef = useRef(false);

  const [accessible, setAccessible] = useState(() => {
    try {
      return localStorage.getItem('accessible') === '1';
    } catch {
      return false;
    }
  });

  useEffect(() => {
    const onPopState = () => {
      hasNavigatedRef.current = true;
      pendingHashRef.current = window.location.hash.replace(/^#/, '');
      setCurrentPath(normalizePath(window.location.pathname));
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    document.documentElement.classList.toggle('accessible-mode', accessible);
    try {
      localStorage.setItem('accessible', accessible ? '1' : '0');
    } catch {
      /* localStorage может быть недоступен */
    }
  }, [accessible]);

  useEffect(() => {
    const siteTitle = 'Калужский санаторий Звездный — официальный информационный сайт';
    const route = routes.find((item) => item.path === currentPath);
    const title = route && currentPath !== '/' ? `${route.label} — Калужский санаторий Звездный` : siteTitle;
    const description = getRouteDescription(currentPath);
    const canonicalUrl = new URL(getHref(currentPath), window.location.origin).toString();

    document.title = title;
    setMetaByName('description', description);
    setMetaByName('twitter:title', title);
    setMetaByName('twitter:description', description);
    setMetaByProperty('og:title', title);
    setMetaByProperty('og:description', description);
    setMetaByProperty('og:url', canonicalUrl);
    setCanonical(canonicalUrl);

    if (hasNavigatedRef.current) {
      setRouteAnnouncement(route ? `Открыта страница: ${route.label}` : 'Страница не найдена');
    }
  }, [currentPath]);

  useEffect(() => {
    const hash = pendingHashRef.current || window.location.hash.replace(/^#/, '');
    pendingHashRef.current = '';

    if (hash) {
      window.setTimeout(() => {
        if (!scrollToHash(hash)) {
          window.scrollTo({ top: 0, behavior: 'auto' });
        }
      }, 60);
    } else if (hasNavigatedRef.current) {
      const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
    }

    if (hasNavigatedRef.current) {
      window.setTimeout(() => {
        mainRef.current?.focus({ preventScroll: true });
      }, 0);
    }
  }, [currentPath]);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-animate]'));

    if (!('IntersectionObserver' in window) || window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      elements.forEach((element) => element.classList.add('is-visible'));
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-visible');
            observer.unobserve(entry.target);
          }
        });
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.08 },
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [currentPath]);

  const activeRoute = useMemo(
    () => routes.find((route) => route.path === currentPath) ?? routes[0],
    [currentPath],
  );

  const navigate = (target: string) => {
    const { path, hash } = splitTarget(target);
    hasNavigatedRef.current = true;
    window.history.pushState({}, '', getHref(target));

    if (path === currentPath) {
      if (hash) {
        scrollToHash(hash);
      } else {
        const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
        mainRef.current?.focus({ preventScroll: true });
      }
      return;
    }

    pendingHashRef.current = hash;
    setCurrentPath(path);
  };

  const Page = pages[currentPath] ?? NotFoundPage;

  return (
    <div className="page">
      <a className="skip-link" href="#main-content">
        Перейти к основному содержимому
      </a>
      <div className="visually-hidden" role="status" aria-live="polite" aria-atomic="true">
        {routeAnnouncement}
      </div>
      <Header
        activePath={activeRoute.path}
        accessible={accessible}
        onToggleAccessible={() => setAccessible((value) => !value)}
        onNavigate={navigate}
      />
      <main id="main-content" ref={mainRef} tabIndex={-1}>
        <Page onNavigate={navigate} moscowDateKey={moscowDateKey} currentPath={currentPath} />
      </main>
      <Footer onNavigate={navigate} />
    </div>
  );
}

function isNavItemActive(item: NavItem, activePath: string) {
  if (item.path === activePath) return true;
  if (!item.children) return false;
  return item.children.some((child) => child.matchPath === activePath);
}

type HeaderProps = {
  activePath: string;
  accessible: boolean;
  onToggleAccessible: () => void;
  onNavigate: (target: string) => void;
};

function Header({ activePath, accessible, onToggleAccessible, onNavigate }: HeaderProps) {
  const [openDropdown, setOpenDropdown] = useState<string | null>(null);
  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState<Record<string, boolean>>({});
  const headerRef = useRef<HTMLElement | null>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});
  const menuToggleRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    setOpenDropdown(null);
    setMenuOpen(false);
  }, [activePath]);

  useEffect(() => {
    const onPointerDown = (event: PointerEvent) => {
      if (!headerRef.current?.contains(event.target as Node)) {
        setOpenDropdown(null);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (openDropdown) {
          const trigger = triggerRefs.current[openDropdown];
          setOpenDropdown(null);
          trigger?.focus();
        } else if (menuOpen) {
          setMenuOpen(false);
          menuToggleRef.current?.focus();
        }
      }
    };

    document.addEventListener('pointerdown', onPointerDown);
    window.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('pointerdown', onPointerDown);
      window.removeEventListener('keydown', onKeyDown);
    };
  }, [openDropdown, menuOpen]);

  const closeAllMenus = () => {
    setOpenDropdown(null);
    setMenuOpen(false);
  };

  return (
    <header className="site-header" ref={headerRef}>
      <div className="header-utility">
        <div className="container header-utility-inner">
          <span className="utility-org">ГАУЗ КО «Калужский санаторий «Звездный»</span>
          <div className="utility-right">
            <span className="utility-phone">
              Бронирование: <strong>{BOOKING_PHONE}</strong>
            </span>
            <span className="utility-phone">
              Приёмная: <strong>{contacts.phone}</strong>
            </span>
            <button
              className="a11y-toggle"
              type="button"
              onClick={onToggleAccessible}
              aria-pressed={accessible}
            >
              {accessible ? 'Обычная версия' : 'Версия для слабовидящих'}
            </button>
          </div>
        </div>
      </div>

      <div className="header-main">
        <div className="container header-main-inner">
          <AppLink
            className="brand"
            to="/"
            onNavigate={onNavigate}
            onAfterClick={closeAllMenus}
            aria-label="Калужский санаторий Звездный — на главную"
          >
            <img className="brand-mark" src={getAssetHref('/brand-emblem.png')} alt="" width={44} height={44} />
            <span>
              <strong>Звездный</strong>
              <small>Калужский санаторий</small>
            </span>
          </AppLink>

          <nav className="desktop-nav" aria-label="Основная навигация">
            <ul className="nav-list">
              {primaryNavigation.map((item) => {
                const active = isNavItemActive(item, activePath);
                const isOpen = openDropdown === item.id;
                const menuId = `desktop-submenu-${item.id}`;

                if (!item.children) {
                  return (
                    <li key={item.id} className="nav-item">
                      <AppLink
                        className={active ? 'nav-link is-active' : 'nav-link'}
                        to={item.path}
                        onNavigate={onNavigate}
                        onAfterClick={closeAllMenus}
                        aria-current={activePath === item.path ? 'page' : undefined}
                      >
                        {item.label}
                      </AppLink>
                    </li>
                  );
                }

                return (
                  <li key={item.id} className={`nav-item has-dropdown${isOpen ? ' is-open' : ''}`}>
                    <div className={active ? 'nav-split is-active' : 'nav-split'}>
                      <AppLink
                        className={active ? 'nav-link is-active' : 'nav-link'}
                        to={item.path}
                        onNavigate={onNavigate}
                        onAfterClick={closeAllMenus}
                        aria-current={activePath === item.path ? 'page' : undefined}
                      >
                        {item.label}
                      </AppLink>
                      <button
                        ref={(element) => {
                          triggerRefs.current[item.id] = element;
                        }}
                        type="button"
                        className="nav-dropdown-trigger"
                        aria-expanded={isOpen}
                        aria-controls={menuId}
                        aria-label={`Показать подразделы раздела «${item.label}»`}
                        onClick={() => setOpenDropdown((current) => (current === item.id ? null : item.id))}
                      >
                        <span aria-hidden="true">▾</span>
                      </button>
                    </div>
                    <ul id={menuId} className="nav-dropdown" hidden={!isOpen}>
                      {item.children.map((child) => (
                        <li key={child.to}>
                          <AppLink
                            className={activePath === child.matchPath ? 'is-active' : undefined}
                            to={child.to}
                            onNavigate={onNavigate}
                            onAfterClick={closeAllMenus}
                            aria-current={activePath === child.matchPath ? 'page' : undefined}
                          >
                            {child.label}
                          </AppLink>
                        </li>
                      ))}
                    </ul>
                  </li>
                );
              })}
            </ul>
          </nav>

          <div className="mobile-header-actions">
            <button
              className="a11y-toggle-mobile"
              type="button"
              onClick={onToggleAccessible}
              aria-pressed={accessible}
              aria-label={accessible ? 'Обычная версия сайта' : 'Версия для слабовидящих'}
              title={accessible ? 'Обычная версия сайта' : 'Версия для слабовидящих'}
            >
              <span className="a11y-mobile-full">{accessible ? 'Обычная' : 'Слабовидящим'}</span>
              <span className="a11y-mobile-short" aria-hidden="true">Аа</span>
            </button>
            <button
              ref={menuToggleRef}
              className="menu-toggle"
              type="button"
              aria-expanded={menuOpen}
              aria-controls="mobile-navigation"
              onClick={() => setMenuOpen((value) => !value)}
            >
              <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
              <span>{menuOpen ? 'Закрыть' : 'Меню'}</span>
            </button>
          </div>
        </div>
      </div>

      <nav
        id="mobile-navigation"
        className={`mobile-drawer${menuOpen ? ' is-open' : ''}`}
        hidden={!menuOpen}
        aria-label="Мобильная навигация"
      >
        <div className="container mobile-drawer-inner">
          <ul className="mobile-nav-list">
            <li>
              <AppLink
                className={activePath === '/' ? 'mobile-nav-link is-active' : 'mobile-nav-link'}
                to="/"
                onNavigate={onNavigate}
                onAfterClick={closeAllMenus}
                aria-current={activePath === '/' ? 'page' : undefined}
              >
                Главная
              </AppLink>
            </li>
            {primaryNavigation.map((item) => {
              const active = isNavItemActive(item, activePath);
              const expanded = Boolean(mobileExpanded[item.id]);
              const submenuId = `mobile-submenu-${item.id}`;

              if (!item.children) {
                return (
                  <li key={item.id}>
                    <AppLink
                      className={active ? 'mobile-nav-link is-active' : 'mobile-nav-link'}
                      to={item.path}
                      onNavigate={onNavigate}
                      onAfterClick={closeAllMenus}
                      aria-current={activePath === item.path ? 'page' : undefined}
                    >
                      {item.label}
                    </AppLink>
                  </li>
                );
              }

              return (
                <li key={item.id} className="mobile-nav-group">
                  <div className="mobile-nav-split">
                    <AppLink
                      className={active ? 'mobile-nav-link is-active' : 'mobile-nav-link'}
                      to={item.path}
                      onNavigate={onNavigate}
                      onAfterClick={closeAllMenus}
                      aria-current={activePath === item.path ? 'page' : undefined}
                    >
                      {item.label}
                    </AppLink>
                    <button
                      type="button"
                      className="mobile-submenu-toggle"
                      aria-expanded={expanded}
                      aria-controls={submenuId}
                      aria-label={`Показать подразделы раздела «${item.label}»`}
                      onClick={() =>
                        setMobileExpanded((prev) => ({
                          ...prev,
                          [item.id]: !prev[item.id],
                        }))
                      }
                    >
                      <span aria-hidden="true">{expanded ? '▴' : '▾'}</span>
                    </button>
                  </div>
                  <ul id={submenuId} className="mobile-submenu" hidden={!expanded}>
                    {item.children.map((child) => (
                      <li key={child.to}>
                        <AppLink
                          className={activePath === child.matchPath ? 'is-active' : undefined}
                          to={child.to}
                          onNavigate={onNavigate}
                          onAfterClick={closeAllMenus}
                          aria-current={activePath === child.matchPath ? 'page' : undefined}
                        >
                          {child.label}
                        </AppLink>
                      </li>
                    ))}
                  </ul>
                </li>
              );
            })}
          </ul>

          <div className="mobile-drawer-contacts">
            <p>
              <span>Бронирование:</span> <strong>{BOOKING_PHONE}</strong>
            </p>
            <p>
              <span>Приёмная:</span> <strong>{contacts.phone}</strong>
            </p>
          </div>
        </div>
      </nav>
    </header>
  );
}

function Breadcrumbs({ currentPath, onNavigate }: { currentPath: string; onNavigate: (target: string) => void }) {
  const currentRoute = routes.find((route) => route.path === currentPath);
  if (!currentRoute || currentPath === '/') {
    return null;
  }

  const parent = parentRouteMap[currentPath];

  return (
    <nav className="breadcrumbs" aria-label="Хлебные крошки">
      <ol className="breadcrumbs-list">
        <li>
          <AppLink to="/" onNavigate={onNavigate}>
            Главная
          </AppLink>
        </li>
        {parent ? (
          <li>
            <span className="breadcrumbs-sep" aria-hidden="true">/</span>
            <AppLink to={parent.path} onNavigate={onNavigate}>
              {parent.label}
            </AppLink>
          </li>
        ) : null}
        <li>
          <span className="breadcrumbs-sep" aria-hidden="true">/</span>
          <span aria-current="page">{currentRoute.label}</span>
        </li>
      </ol>
    </nav>
  );
}

type AnchorItem = { id: string; label: string };

function PageHeader({
  currentPath,
  onNavigate,
  title,
  text,
  actions,
  anchors,
}: {
  currentPath: string;
  onNavigate: (target: string) => void;
  title: string;
  text: string;
  actions?: ReactNode;
  anchors?: AnchorItem[];
}) {
  return (
    <section className="page-header">
      <div className="container page-header-inner">
        <Breadcrumbs currentPath={currentPath} onNavigate={onNavigate} />
        <div className="page-header-row">
          <div className="page-header-copy">
            <h1>{title}</h1>
            <p className="page-lead">{text}</p>
          </div>
          {actions ? <div className="page-header-actions">{actions}</div> : null}
        </div>
        {anchors && anchors.length > 0 ? (
          <nav className="anchor-strip" aria-label="Навигация по разделам страницы">
            {anchors.map((item) => (
              <a key={item.id} href={`#${item.id}`}>
                {item.label}
              </a>
            ))}
          </nav>
        ) : null}
      </div>
    </section>
  );
}

type PageProps = {
  onNavigate: (target: string) => void;
  moscowDateKey: string;
  currentPath: string;
};

function HomePage({ onNavigate }: PageProps) {
  const taskPaths = ['/prices', '/treatment', '/prepare', '/official'];
  const featuredPhotos = [
    {
      src: '/media/gallery/grounds/01.webp',
      alt: 'Лесная территория Калужского санатория «Звездный»',
      caption: 'Лесная территория санатория',
    },
    {
      src: '/media/gallery/room-1/01.webp',
      alt: 'Пример номера санатория «Звездный»',
      caption: 'Пример номера санатория',
    },
    {
      src: '/media/gallery/pool/01.webp',
      alt: 'Бассейн лечебного корпуса санатория «Звездный»',
      caption: 'Бассейн лечебного корпуса',
    },
  ];

  return (
    <>
      <section className="hero">
        <div className="container hero-grid">
          <div className="hero-copy">
            <p className="status-badge">ГАУЗ Калужской области · Лицензия Л041-01158-40/00355687</p>
            <h1>Восстановление и отдых в санатории рядом с Калугой, в лесном массиве</h1>
            <p className="hero-lead">
              Здесь можно спокойно разобраться, кому подходит санаторий, какие есть программы,
              какие процедуры назначают врачи и что подготовить перед заездом.
            </p>
            <div className="hero-actions">
              <AppLink className="button button-primary" to="/prices" onNavigate={onNavigate}>
                Цены и график заездов
              </AppLink>
              <AppLink className="button button-secondary" to="/treatment" onNavigate={onNavigate}>
                Программы лечения
              </AppLink>
            </div>
            <ul className="hero-facts" aria-label="Ключевые факты о санатории">
              {heroFacts.map((fact) => (
                <li key={fact}>{fact}</li>
              ))}
            </ul>
          </div>
          <figure className="hero-figure">
            <img
              src={heroImage}
              alt="Территория и корпус Калужского санатория «Звездный» в лесном массиве"
              fetchPriority="high"
            />
            <figcaption>Территория санатория в лесном массиве Калужской области</figcaption>
          </figure>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Быстрый выбор"
            title="Что вы хотите узнать в первую очередь"
            text="Начните с нужного раздела: цены и заезды, программы лечения, документы для поездки или официальные сведения об учреждении."
          />
          <div className="task-link-grid">
            {homeTaskLinks.map((item, index) => (
              <AppLink
                key={item.title}
                className="task-card"
                to={taskPaths[index]}
                onNavigate={onNavigate}
                animate
                style={getDelay(index)}
              >
                {item.meta ? <span className="task-badge">{item.meta}</span> : null}
                <strong>{item.title}</strong>
                <p>{item.text}</p>
              </AppLink>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-sand">
        <div className="container">
          <div className="section-head-split">
            <SectionIntro
              eyebrow="Фотографии санатория"
              title="Природа, размещение и лечебная база"
              text="Реальные фотографии территории, жилого корпуса и бассейна помогают заранее представить обстановку санатория."
            />
            <AppLink className="button button-secondary" to="/about#gallery" onNavigate={onNavigate}>
              Смотреть фотогалерею
            </AppLink>
          </div>
          <div className="photo-trio">
            {featuredPhotos.map((photo, index) => (
              <figure key={photo.src} className="photo-card" data-animate style={getDelay(index)}>
                <img src={getAssetHref(photo.src)} alt={photo.alt} loading="lazy" />
                <figcaption>{photo.caption}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-muted">
        <div className="container split-layout">
          <SectionIntro
            eyebrow="Как устроен курс"
            title="Путь гостя от подготовки до рекомендаций"
            text="Сначала вы готовите документы и санаторно-курортную карту, в день заезда проходите первичный приём, а затем получаете индивидуальное расписание процедур."
          />
          <JourneyList items={guestJourney} />
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Кому подходит"
            title="Не только лечение, но и спокойная профилактика"
            text="Посмотрите, какие задачи чаще всего решают в санатории: восстановление после нагрузки, профилактика, семейная поездка или спокойный курс рядом с домом."
          />
          <div className="audience-grid">
            {audienceCards.map((item, index) => (
              <InfoTile key={item.title} item={item} animate style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>

      <section className="section section-muted">
        <div className="container split-layout">
          <SectionIntro
            eyebrow="Частые вопросы"
            title="Мифы о санаторном лечении"
            text="Короткие ответы помогают заранее снять типовые сомнения: санаторий подходит не только после болезни, а курс строится вокруг спокойного режима, процедур и наблюдения врача."
          />
          <div className="myth-list">
            {treatmentMyths.map((item, index) => (
              <article key={item.myth} className="myth-card" data-animate style={getDelay(index)}>
                <h3>{item.myth}</h3>
                <p>{item.reality}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function AboutPage({ onNavigate, currentPath }: PageProps) {
  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title="О санатории «Звездный»"
        text="Лечебная база, лесная территория, инфраструктура и особенности санаторного восстановления рядом с Калугой."
        anchors={[
          { id: 'advantages', label: 'Преимущества' },
          { id: 'infrastructure', label: 'Инфраструктура' },
          { id: 'gallery', label: 'Фотогалерея' },
        ]}
      />
      <section id="advantages" className="section">
        <div className="container">
          <div className="split-media-layout">
            <SectionIntro
              eyebrow="Преимущества"
              title="Чем санаторий отличается по содержанию"
              text="Во время курса вы живёте в спокойной природной среде, проходите назначения врача, придерживаетесь режима и пользуетесь инфраструктурой для восстановления."
            />
            <figure className="photo-card" data-animate>
              <img
                src={getAssetHref('/media/gallery/grounds/02.webp')}
                alt="Прогулочная территория санатория «Звездный»"
                loading="lazy"
              />
              <figcaption>Прогулочная территория санатория в лесном массиве</figcaption>
            </figure>
          </div>
          <CardGrid items={advantages} />
        </div>
      </section>
      <section id="infrastructure" className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Территория и инфраструктура"
            title="Как устроено пространство санатория"
            text="До поездки можно заранее представить основные зоны: лечебный корпус, проживание, столовую, места для активности, отдыха и семейного пребывания."
          />
          <div className="wide-grid">
            {infrastructure.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>
      <SanatoriumGallery preset="about" />
    </>
  );
}

function TreatmentPage({ onNavigate, currentPath }: PageProps) {
  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title="Программы и профили лечения"
        text="Назначения зависят от санаторно-курортной карты, диагноза, показаний и противопоказаний. Процедуры подбирает врач после осмотра."
        actions={
          <>
            <AppLink className="button button-primary" to="/procedures" onNavigate={onNavigate}>
              Каталог процедур
            </AppLink>
            <AppLink className="button button-secondary" to="/prices#vouchers" onNavigate={onNavigate}>
              Цены на путёвки
            </AppLink>
          </>
        }
        anchors={[
          { id: 'principles', label: 'Как строится курс' },
          { id: 'programs', label: 'Форматы лечения' },
          { id: 'profiles', label: 'Медицинские профили' },
          { id: 'safety', label: 'Показания и ограничения' },
        ]}
      />
      <section id="principles" className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Как собирается курс"
            title="Лечение складывается из врача, режима, процедур и среды"
            text="Процедуры не выбирают как отдельные услуги из меню: врач собирает курс вокруг вашего состояния, допустимой нагрузки и целей восстановления."
          />
          <div className="photo-duo">
            <figure className="photo-card" data-animate>
              <img
                src={getAssetHref('/media/gallery/procedure-1/01.webp')}
                alt="Процедурный кабинет лечебного корпуса санатория «Звездный»"
                loading="lazy"
              />
              <figcaption>Процедурный кабинет лечебного корпуса</figcaption>
            </figure>
            <figure className="photo-card" data-animate style={getDelay(1)}>
              <img
                src={getAssetHref('/media/gallery/mineral-water/01.webp')}
                alt="Питьевое лечение минеральной водой в санатории «Звездный»"
                loading="lazy"
              />
              <figcaption>Питьевое лечение минеральной водой</figcaption>
            </figure>
          </div>
          <GuidedFlow items={treatmentPrinciples} label="Принципы составления санаторного курса" />
        </div>
      </section>
      <section id="programs" className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Программы"
            title="Форматы пребывания и лечения"
            text="Выберите формат, который ближе к вашей ситуации: полный заезд с проживанием, восстановительный курс, семейное оздоровление, курсовка или тур выходного дня."
          />
          <div className="program-grid">
            {treatmentPrograms.map((program, index) => (
              <article className="program-card" key={program.title} data-animate style={getDelay(index)}>
                <span className="program-duration">{program.duration}</span>
                <h3>{program.title}</h3>
                <p className="program-audience">{program.audience}</p>
                <p>{program.text}</p>
                <ul>
                  {program.includes.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
          <div className="subsection">
            <DetailGroupGrid groups={treatmentProgramDetails} />
          </div>
        </div>
      </section>
      <section id="profiles" className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Профили лечения"
            title="Основные медицинские направления"
            text="Профили помогают понять, с какими задачами чаще обращаются в санаторий и какие направления восстановления можно обсудить с врачом до заезда."
          />
          <DetailGroupGrid groups={treatmentProfileDetails} />
        </div>
      </section>
      <section id="safety" className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Безопасность"
            title="Показания, осторожность и вопросы до заезда"
            text="Процедуры назначает врач. При остром состоянии, температуре или обострении поездку лучше отложить до стабилизации состояния и получить рекомендации специалиста."
          />
          <GroupedChecklist groups={treatmentSafetyGroups} />
        </div>
      </section>
    </>
  );
}

function ProceduresPage({ onNavigate, currentPath }: PageProps) {
  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title="Каталог лечебных процедур"
        text="Познакомьтесь с возможностями лечебной базы заранее. Итоговый состав процедур назначает врач после осмотра и изучения санаторно-курортной карты."
        actions={
          <AppLink className="button button-secondary" to="/prices#services" onNavigate={onNavigate}>
            Прейскурант процедур
          </AppLink>
        }
        anchors={[
          { id: 'approach', label: 'Как назначают' },
          { id: 'catalog', label: 'Каталог методик' },
          { id: 'purpose', label: 'Назначение групп' },
          { id: 'safety', label: 'Безопасность' },
          { id: 'gallery', label: 'Фото кабинетов' },
        ]}
      />
      <section id="approach" className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Главное"
            title="Процедуры работают как система, а не как меню услуг"
            text="Вы видите, какие возможности есть в лечебной базе, а врач подбирает из них безопасное сочетание под ваше состояние."
          />
          <div className="procedure-highlight-grid">
            {procedureHighlights.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
          <div className="subsection">
            <GuidedFlow items={procedureAssignmentFlow} label="Порядок назначения процедур" />
          </div>
        </div>
      </section>
      <section id="catalog" className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Лечебная база"
            title="Направления и виды процедур"
            text="Ниже сгруппированы природные факторы, водолечение, физиотерапия, массаж, ЛФК и другие методики санатория."
          />
          <div className="photo-duo">
            <figure className="photo-card" data-animate>
              <img
                src={getAssetHref('/media/gallery/exercise-therapy/01.webp')}
                alt="Зал лечебной физкультуры санатория «Звездный»"
                loading="lazy"
              />
              <figcaption>Зал лечебной физкультуры</figcaption>
            </figure>
            <figure className="photo-card" data-animate style={getDelay(1)}>
              <img
                src={getAssetHref('/media/gallery/massage/01.webp')}
                alt="Кабинет медицинского массажа санатория «Звездный»"
                loading="lazy"
              />
              <figcaption>Кабинет медицинского массажа</figcaption>
            </figure>
          </div>
          <div className="procedure-list">
            {procedureGroups.map((group, index) => (
              <article className="procedure-group" key={group.title} data-animate style={getDelay(index)}>
                <div>
                  <h3>{group.title}</h3>
                  <p>{group.text}</p>
                </div>
                <ul>
                  {group.items.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section id="purpose" className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Зачем назначают"
            title="Что дают разные группы процедур"
            text="Одна и та же процедура может быть полезной или лишней в зависимости от диагноза. Поэтому здесь объяснён смысл групп без обещаний результата."
          />
          <DetailGroupGrid groups={procedurePurposeDetails} />
        </div>
      </section>
      <section id="safety" className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Безопасность"
            title="Сочетаемость, подготовка и дополнительные процедуры"
            text="Перед курсом важно понимать, какие процедуры входят в назначения, где есть ограничения и какие услуги могут оплачиваться отдельно."
          />
          <GroupedChecklist groups={procedureSafetyGroups} />
        </div>
      </section>
      <SanatoriumGallery preset="procedures" />
    </>
  );
}

function DoctorsPage({ onNavigate, currentPath }: PageProps) {
  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title="Врачи и медицинское сопровождение"
        text="Справочная информация о ролях специалистов, порядке первичного приёма и наблюдения во время санаторно-курортного курса."
        actions={
          <AppLink className="button button-secondary" to="/official#administration" onNavigate={onNavigate}>
            Администрация учреждения
          </AppLink>
        }
      />
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Сопровождение курса"
            title="Роли специалистов в санатории"
            text="Врачебное наблюдение и работу процедурных кабинетов обеспечивают специалисты по основным направлениям санаторного лечения."
          />
          <div className="photo-duo">
            <figure className="photo-card" data-animate>
              <img
                src={getAssetHref('/media/gallery/medical-room/01.webp')}
                alt="Кабинет врачебного приёма в санатории «Звездный»"
                loading="lazy"
              />
              <figcaption>Кабинет врачебного приёма</figcaption>
            </figure>
            <figure className="photo-card" data-animate style={getDelay(1)}>
              <img
                src={getAssetHref('/media/gallery/psychologist/01.webp')}
                alt="Кабинет психологической разгрузки в санатории «Звездный»"
                loading="lazy"
              />
              <figcaption>Кабинет психологической разгрузки</figcaption>
            </figure>
          </div>
          <div className="team-principles">
            {teamPrinciples.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
          <div className="staff-grid">
            {doctorProfiles.map((profile, index) => (
              <article className="staff-card" key={profile.specialty} data-animate style={getDelay(index)}>
                <h3>{profile.specialty}</h3>
                <span className="staff-role">{profile.role}</span>
                <p>{profile.text}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Маршрут гостя"
            title="Этапы медицинского сопровождения"
            text="Последовательность работы с гостем от первичного приёма и составления расписания до итоговых рекомендаций."
          />
          <GuidedFlow items={careTeamFlow} label="Маршрут сопровождения гостя" />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Команда"
            title="Подразделения и задачи персонала"
            text="Распределение задач зависит от программы, состояния гостя и назначений лечащего врача."
          />
          <GroupedChecklist groups={staffRoleGroups} />
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Консультация"
            title="Подготовка к приёму и организация курса"
            text="Возьмите с собой медицинские документы и сообщите врачу о самочувствии и ограничениях до начала процедур."
          />
          <DetailGroupGrid groups={doctorCardTemplate} />
          <div className="subsection">
            <GroupedChecklist groups={staffPublicationRules} />
          </div>
        </div>
      </section>
    </>
  );
}

function StayPage({ onNavigate, currentPath }: PageProps) {
  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title="Проживание, питание и отдых"
        text="Условия размещения в спальном корпусе, лечебное питание, распорядок дня и инфраструктура для свободного времени."
        actions={
          <AppLink className="button button-primary" to="/prices#vouchers" onNavigate={onNavigate}>
            Цены на путёвки
          </AppLink>
        }
        anchors={[
          { id: 'overview', label: 'Режим дня' },
          { id: 'rooms', label: 'Номера и путёвки' },
          { id: 'meals', label: 'Питание' },
          { id: 'infrastructure', label: 'Инфраструктура' },
          { id: 'gallery', label: 'Фотогалерея' },
        ]}
      />
      <section id="overview" className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Пребывание"
            title="Спокойный ритм между лечением, питанием и отдыхом"
            text="Санаторный день строится так, чтобы процедуры, питание, прогулки и отдых дополняли друг друга без спешки."
          />
          <div className="stay-grid">
            {stayComfort.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
          <div className="subsection">
            <JourneyList items={stayRoutine} />
          </div>
        </div>
      </section>
      <section id="rooms" className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Размещение"
            title="Категории номеров и состав путёвки"
            text="Сравните доступные категории номеров и проверьте, что входит в базовую санаторно-курортную путёвку."
          />
          <div className="photo-duo">
            <figure className="photo-card" data-animate>
              <img
                src={getAssetHref('/media/gallery/room-1/01.webp')}
                alt="Пример номера санатория «Звездный»"
                loading="lazy"
              />
              <figcaption>Пример номера санатория</figcaption>
            </figure>
            <figure className="photo-card" data-animate style={getDelay(1)}>
              <img
                src={getAssetHref('/media/gallery/lobby/01.webp')}
                alt="Холл спального корпуса санатория «Звездный»"
                loading="lazy"
              />
              <figcaption>Холл спального корпуса</figcaption>
            </figure>
          </div>
          <div className="room-grid">
            {roomNotes.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
          <div className="inline-actions">
            <AppLink className="button button-primary" to="/prices#vouchers" onNavigate={onNavigate}>
              Смотреть цены на проживание и путёвки
            </AppLink>
            <a className="button button-secondary" href={getAssetHref(currentPricelist.href)} target="_blank" rel="noreferrer">
              {currentPricelist.buttonLabel} (PDF)
            </a>
          </div>
          <div className="subsection">
            <DetailGroupGrid groups={roomCategoryDetails} />
          </div>
        </div>
      </section>
      <section id="meals" className="section">
        <div className="container stay-meal-layout">
          <figure className="photo-card" data-animate>
            <img
              src={getAssetHref('/media/gallery/dining-room/01.webp')}
              alt="Обеденный зал столовой санатория «Звездный»"
              loading="lazy"
            />
            <figcaption>Обеденный зал столовой санатория на 300 посадочных мест</figcaption>
          </figure>
          <div className="stay-meal-content">
            <SectionIntro
              eyebrow="Питание"
              title="Лечебное питание по распорядку дня"
              text="Учитывайте время питания при планировании процедур. Индивидуальные диетические ограничения можно уточнить перед оформлением путёвки."
            />
            <DetailGroupGrid groups={mealDetails} />
          </div>
        </div>
      </section>
      <section id="infrastructure" className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Инфраструктура и досуг"
            title="Что есть на территории и чем заняться после процедур"
            text="Инфраструктура разделена по задачам: лечение и движение, спокойный досуг, прогулки и семейный отдых."
          />
          <GroupedChecklist groups={stayInfrastructureGroups} />
          <div className="subsection">
            <div className="leisure-grid">
              {leisureCards.map((item, index) => (
                <InfoTile key={item.title} item={item} style={getDelay(index)} />
              ))}
            </div>
          </div>
          <div className="subsection">
            <GroupedChecklist groups={stayQuestions} compact />
          </div>
        </div>
      </section>
      <SanatoriumGallery preset="stay" />
    </>
  );
}

function PreparePage({ onNavigate, moscowDateKey, currentPath }: PageProps) {
  const remaining2026Rows = transitionalSchedule
    ? getActiveScheduleRows(transitionalSchedule.rows, moscowDateKey)
    : [];

  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title="Подготовка к заезду"
        text="Документы для взрослых и детей, санаторно-курортная карта, порядок заезда и правила прохождения процедур."
        actions={
          <AppLink className="button button-primary" to="/prices#schedule" onNavigate={onNavigate}>
            График заездов и цены
          </AppLink>
        }
        anchors={[
          { id: 'steps', label: 'Пять шагов' },
          { id: 'documents', label: 'Документы' },
          { id: 'rules', label: 'Правила и ограничения' },
          { id: 'packing', label: 'Что взять с собой' },
        ]}
      />
      <section id="steps" className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Порядок подготовки"
            title="Пять шагов до спокойного курса"
            text="До поездки проверьте даты, подготовьте документы, оформите санаторно-курортную карту и заранее разберитесь, что вас ждёт в первый день."
          />
          <div className="prepare-roadmap" role="list" aria-label="Пять шагов подготовки к заезду">
            {arrivalFlow.map((item, index) => (
              <article key={item.title} role="listitem" className="roadmap-card" data-animate style={getDelay(index)}>
                <span className="roadmap-num">{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section id="documents" className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Документы"
            title="Что подготовить взрослым, детям и сопровождающим"
            text="Санаторно-курортная карта действует 2 месяца и оформляется заранее у лечащего врача. Проверьте списки до выезда."
          />
          <GroupedChecklist groups={arrivalDocumentGroups} />
        </div>
      </section>
      <section id="rules" className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Правила"
            title="Правила процедур, режим и медицинские ограничения"
            text="Во время пребывания важно соблюдать назначения врача, паузы между процедурами и сообщать персоналу о самочувствии."
          />
          <div className="rules-grid">
            <Checklist title="Правила приёма процедур" items={procedureRules} />
            <GroupedChecklist groups={stayRules} compact />
          </div>
        </div>
      </section>
      <section id="packing" className="section section-muted">
        <div className="container split-layout">
          <Checklist title="Что взять с собой" items={packingList} />
          <div>
            <SectionIntro
              eyebrow="Практические подсказки"
              title="Что ещё проверить до поездки"
              text="Проверьте одежду для процедур, личные лекарства, даты заезда и состав путёвки заранее."
            />
            <div className="arrival-tips">
              {arrivalTips.map((item, index) => (
                <InfoTile key={item.title} item={item} style={getDelay(index)} />
              ))}
            </div>
            <div className="inline-actions">
              <AppLink className="button button-primary" to="/prices#schedule" onNavigate={onNavigate}>
                График заездов на 2027 год
              </AppLink>
              <AppLink className="button button-secondary" to="/prices#vouchers" onNavigate={onNavigate}>
                Стоимость путёвок
              </AppLink>
            </div>
            <div className="secondary-doc-links">
              <a href={getAssetHref(activeSchedule.href)} target="_blank" rel="noreferrer">
                {activeSchedule.shortLabel} (PDF)
              </a>
              <a href={getAssetHref(currentPricelist.href)} target="_blank" rel="noreferrer">
                {currentPricelist.shortTitle} (PDF)
              </a>
              {transitionalSchedule && remaining2026Rows.length > 0 ? (
                <a href={getAssetHref(transitionalSchedule.href)} target="_blank" rel="noreferrer">
                  Заезды до 27.12.2026 (PDF)
                </a>
              ) : null}
            </div>
          </div>
        </div>
      </section>
    </>
  );
}

function PricesPage({ onNavigate, moscowDateKey, currentPath }: PageProps) {
  const remaining2026Rows = transitionalSchedule
    ? getActiveScheduleRows(transitionalSchedule.rows, moscowDateKey)
    : [];
  const voucherGroup = currentPricelist.groups[0];
  const serviceGroups = currentPricelist.groups.slice(1);
  const [expandedGroups, setExpandedGroups] = useState<Record<string, boolean>>({});

  const allExpanded = serviceGroups.every((group) => Boolean(expandedGroups[group.title]));

  const toggleAllGroups = () => {
    if (allExpanded) {
      setExpandedGroups({});
    } else {
      setExpandedGroups(Object.fromEntries(serviceGroups.map((group) => [group.title, true])));
    }
  };

  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title="Цены и график заездов"
        text="Действующий прейскурант 2026 года на путёвки и платные медицинские услуги, а также официальный график заездов на 2027 год."
        actions={
          <>
            <a className="button button-primary" href={getAssetHref(currentPricelist.href)} target="_blank" rel="noreferrer">
              Прейскурант {currentPricelist.year} (PDF)
            </a>
            <a className="button button-secondary" href={getAssetHref(activeSchedule.href)} target="_blank" rel="noreferrer">
              График {activeSchedule.year} (PDF)
            </a>
          </>
        }
      />

      <section className="section">
        <div className="container reference-layout">
          <aside className="reference-sidebar" aria-label="Навигация по разделу цен">
            <nav className="toc-card" aria-label="Оглавление страницы">
              <p className="toc-title">На странице</p>
              <ul className="toc-list">
                <li>
                  <a href="#vouchers">Проживание и путёвки</a>
                </li>
                <li>
                  <a href="#schedule">График заездов {activeSchedule.year}</a>
                </li>
                {transitionalSchedule && remaining2026Rows.length > 0 ? (
                  <li>
                    <a href="#schedule-2026">Заезды {transitionalSchedule.year}</a>
                  </li>
                ) : null}
                <li>
                  <a href="#services">Платные процедуры ({serviceGroups.length})</a>
                </li>
                <li>
                  <a href="#documents">Документы (PDF)</a>
                </li>
              </ul>
            </nav>

            <div className="sidebar-box">
              <p className="toc-title">Бронирование путёвок</p>
              <p className="sidebar-contact-line">
                <span>Телефон:</span> <strong>{BOOKING_PHONE}</strong>
              </p>
              <p className="sidebar-contact-line">
                <span>Email:</span> <strong>{BOOKING_EMAIL}</strong>
              </p>
              <p className="sidebar-note">Контакты приведены для справки; сайт не принимает онлайн-заявки.</p>
              <div className="sidebar-links">
                <AppLink to="/stay" onNavigate={onNavigate}>
                  Условия проживания и номера
                </AppLink>
                <AppLink to="/prepare" onNavigate={onNavigate}>
                  Документы перед заездом
                </AppLink>
              </div>
            </div>
          </aside>

          <div className="reference-main">
            <div className="source-note" role="note">
              <strong>Официальный источник данных</strong>
              <p>{currentPricelist.note}</p>
            </div>

            <section id="vouchers" className="reference-section">
              <div className="reference-section-head">
                <h2>{voucherGroup.title}</h2>
                <p>{currentPricelist.approved}. В таблице приведены все позиции раздела проживания и путёвок.</p>
              </div>
              <PriceGroupTable group={voucherGroup} />
            </section>

            <section id="schedule" className="reference-section">
              <div className="reference-section-head">
                <h2>{activeSchedule.title}</h2>
                <p>{activeSchedule.note}</p>
              </div>
              <ScheduleTable rows={activeSchedule.rows} caption={activeSchedule.title} />
            </section>

            {transitionalSchedule && remaining2026Rows.length > 0 ? (
              <section id="schedule-2026" className="reference-section">
                <details className="schedule-transition">
                  <summary>
                    <span>
                      Завершающие заезды {transitionalSchedule.year} года (до 27 декабря {transitionalSchedule.year})
                    </span>
                    <span className="summary-count">{remaining2026Rows.length} заезд.</span>
                  </summary>
                  <div className="schedule-transition-body">
                    <p className="schedule-transition-note">
                      {transitionalSchedule.transitionNote ?? transitionalSchedule.note}
                    </p>
                    <ScheduleTable
                      rows={remaining2026Rows}
                      caption={`Оставшиеся заезды ${transitionalSchedule.year} года`}
                      compact
                    />
                    <div className="inline-actions">
                      <a
                        className="button button-secondary"
                        href={getAssetHref(transitionalSchedule.href)}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Официальный график {transitionalSchedule.year} (PDF)
                      </a>
                    </div>
                  </div>
                </details>
              </section>
            ) : null}

            <section id="services" className="reference-section">
              <div className="services-head">
                <div className="reference-section-head">
                  <h2>Платные медицинские процедуры и услуги</h2>
                  <p>
                    Разделы прейскуранта {currentPricelist.year} года. Назначение процедур выполняется врачом после
                    осмотра с учётом показаний и противопоказаний.
                  </p>
                </div>
                <button className="button button-secondary" type="button" onClick={toggleAllGroups}>
                  {allExpanded ? 'Свернуть разделы' : 'Развернуть все разделы'}
                </button>
              </div>

              <div className="price-accordions">
                {serviceGroups.map((group) => {
                  const isOpen = Boolean(expandedGroups[group.title]);
                  return (
                    <details
                      key={group.title}
                      className="price-accordion"
                      open={isOpen}
                      onToggle={(event) => {
                        const openState = event.currentTarget.open;
                        setExpandedGroups((prev) =>
                          prev[group.title] === openState ? prev : { ...prev, [group.title]: openState },
                        );
                      }}
                    >
                      <summary>
                        <span>{group.title}</span>
                        <span className="summary-count">{group.rows.length} поз.</span>
                      </summary>
                      <div className="price-accordion-body">
                        <PriceGroupTable group={group} />
                      </div>
                    </details>
                  );
                })}
              </div>
            </section>

            <section id="documents" className="reference-section">
              <div className="reference-section-head">
                <h2>Официальные PDF-документы</h2>
                <p>Первоисточники прейскуранта и графиков заездов открываются в новой вкладке.</p>
              </div>
              <div className="inline-actions">
                <a className="button button-primary" href={getAssetHref(currentPricelist.href)} target="_blank" rel="noreferrer">
                  Официальный прейскурант {currentPricelist.year} (PDF)
                </a>
                <a className="button button-secondary" href={getAssetHref(activeSchedule.href)} target="_blank" rel="noreferrer">
                  Официальный график {activeSchedule.year} (PDF)
                </a>
                {transitionalSchedule && remaining2026Rows.length > 0 ? (
                  <a
                    className="button button-secondary"
                    href={getAssetHref(transitionalSchedule.href)}
                    target="_blank"
                    rel="noreferrer"
                  >
                    Официальный график {transitionalSchedule.year} (PDF)
                  </a>
                ) : null}
              </div>
            </section>
          </div>
        </div>
      </section>
    </>
  );
}

function OfficialPage({ onNavigate, moscowDateKey, currentPath }: PageProps) {
  const documents = getOfficialDocuments(moscowDateKey);

  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title="Официальные сведения и документы"
        text="Реквизиты учреждения, состав администрации, медицинская лицензия, учредительные документы, права пациентов и нормативные разделы."
      />

      <section className="section">
        <div className="container reference-layout">
          <aside className="reference-sidebar" aria-label="Навигация по официальному разделу">
            <nav className="toc-card" aria-label="Оглавление официального раздела">
              <p className="toc-title">Разделы</p>
              <ul className="toc-list">
                <li>
                  <a href="#institution">Сведения об учреждении</a>
                </li>
                <li>
                  <a href="#administration">Администрация</a>
                </li>
                <li>
                  <a href="#license">Лицензия и виды работ</a>
                </li>
                <li>
                  <a href="#documents">Официальные документы</a>
                </li>
                <li>
                  <a href="#rights">Права пациента и обращения</a>
                </li>
                <li>
                  <a href="#resources">Полезные ресурсы и разделы</a>
                </li>
              </ul>
            </nav>
          </aside>

          <div className="reference-main">
            <section id="institution" className="reference-section">
              <div className="reference-section-head">
                <h2>Сведения об учреждении</h2>
                <p>Наименование, учредитель, регистрационные реквизиты, адреса, руководитель и справочные контакты.</p>
              </div>
              <DetailGroupGrid groups={institutionDetails} />
            </section>

            <section id="administration" className="reference-section">
              <div className="reference-section-head">
                <h2>Администрация</h2>
                <p>{administrationDepartment}</p>
              </div>
              <div className="card-grid">
                {administrationMembers.map((member) => (
                  <article className="staff-card" key={member.name}>
                    <h3>{member.name}</h3>
                    <p>{member.role}</p>
                  </article>
                ))}
              </div>
            </section>

            <section id="license" className="reference-section">
              <div className="reference-section-head">
                <h2>Медицинская лицензия и перечень работ</h2>
                <p>Ключевые сведения лицензии приведены на странице; оригинальные выписки доступны в PDF и XML ниже.</p>
              </div>
              <DetailGroupGrid groups={licenseDetails} />
              <div className="subsection">
                <GroupedChecklist groups={licensedWorkGroups} compact />
              </div>
            </section>

            <section id="documents" className="reference-section">
              <div className="reference-section-head">
                <h2>Официальные документы</h2>
                <p>Устав, лицензия, выписка из ЕГРЮЛ, приказ о назначении, прейскурант, графики заездов и реквизиты.</p>
              </div>
              <div className="document-grid">
                {documents.map((doc, index) => (
                  <article className="document-card" key={doc.href} data-animate style={getDelay(index)}>
                    <div className="document-head">
                      <h3>{doc.title}</h3>
                      <span className="file-badge">{doc.fileType}</span>
                    </div>
                    <p>{doc.text}</p>
                    <small className="document-source">{doc.source}</small>
                    <a className="document-link" href={getAssetHref(doc.href)} target="_blank" rel="noreferrer">
                      Открыть файл ({doc.fileType})
                    </a>
                  </article>
                ))}
              </div>
            </section>

            <section id="rights" className="reference-section">
              <div className="reference-section-head">
                <h2>Права пациента, обращения и платные услуги</h2>
                <p>Права и обязанности пациента, контролирующие органы и порядок оказания платных услуг.</p>
              </div>
              <GroupedChecklist groups={patientRightsGroups} compact />
              <div className="subsection">
                <GroupedChecklist groups={oversightContacts} compact />
              </div>
              <div className="subsection">
                <GroupedChecklist groups={paidServiceRules} compact />
              </div>
            </section>

            <section id="resources" className="reference-section">
              <div className="reference-section-head">
                <h2>Правовые разделы и официальные ресурсы</h2>
                <p>Специализированные информационные разделы сайта и внешние государственные порталы.</p>
              </div>
              <div className="legal-links">
                {legalPages.map((page, index) => (
                  <AppLink
                    key={page.path}
                    className="legal-link-card"
                    to={page.path}
                    onNavigate={onNavigate}
                    animate
                    style={getDelay(index)}
                  >
                    <strong>{page.label}</strong>
                    <span>{page.title}</span>
                  </AppLink>
                ))}
              </div>
              <div className="subsection">
                <div className="external-link-grid">
                  {externalResources.map((resource, index) => (
                    <a
                      key={resource.href}
                      className="external-link-card"
                      href={resource.href}
                      target="_blank"
                      rel="noreferrer"
                      data-animate
                      style={getDelay(index)}
                    >
                      <strong>{resource.title}</strong>
                      <span>{resource.text}</span>
                    </a>
                  ))}
                </div>
              </div>
            </section>
          </div>
        </div>
      </section>
    </>
  );
}

function NewsPage({ onNavigate, currentPath }: PageProps) {
  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title="Новости и объявления"
        text="Информационные сообщения, события учреждения и полезные материалы для гостей санатория."
      />
      <section className="section">
        <div className="container news-grid">
          {news.map((item, index) => (
            <article className="news-card" key={item.title} data-animate style={getDelay(index)}>
              <time className="news-date">{item.date}</time>
              <h2>{item.title}</h2>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function ContactsPage({ onNavigate, currentPath }: PageProps) {
  const quickLinks = [
    { label: 'Официальные документы', path: '/official' },
    { label: 'Подготовка к заезду', path: '/prepare' },
    { label: 'Цены и график заездов', path: '/prices' },
    { label: 'Персональные данные', path: '/privacy' },
    { label: 'Противодействие коррупции', path: '/anti-corruption' },
    { label: 'Доступная среда', path: '/accessibility' },
  ];

  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title="Контактная информация санатория"
        text="Справочные телефоны, электронная почта, адреса для корреспонденции и маршрута, а также официальные реквизиты учреждения."
      />
      <section className="section">
        <div className="container">
          <div className="split-media-layout">
            <SectionIntro
              eyebrow="Связь"
              title="Справочные контакты"
              text="Телефоны, электронные адреса и почтовый адрес приведены только для справки. Сайт не принимает обращения, заявки или документы."
            />
            <figure className="photo-card" data-animate>
              <img
                src={getAssetHref('/media/gallery/grounds/01.webp')}
                alt="Территория Калужского санатория «Звездный»"
                loading="lazy"
              />
              <figcaption>Территория санатория «Звездный» в лесном массиве</figcaption>
            </figure>
          </div>
          <div className="contact-channel-grid">
            {contactChannels.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Реквизиты"
            title="Официальные сведения об учреждении"
            text="Наименование, регистрационные данные и адреса собраны отдельно от способов связи — для договоров, заявлений и официальной корреспонденции."
          />
          <DetailGroupGrid groups={contactDetailGroups} />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Как добраться"
            title="Маршрут до санатория"
            text="Для маршрута используйте опубликованный адрес медицинской деятельности (с. Корекозево) и актуальные данные навигатора."
          />
          <div className="contact-route-grid">
            {contactRouteNotes.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Быстрые переходы"
            title="Документы и правила рядом с контактами"
            text="Переходите к официальным документам, списку справок перед заездом, ценам и правовым разделам."
          />
          <div className="contact-link-grid">
            {quickLinks.map((item, index) => (
              <AppLink
                key={item.path}
                className="contact-quick-link"
                to={item.path}
                onNavigate={onNavigate}
                animate
                style={getDelay(index)}
              >
                {item.label}
              </AppLink>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function formatPrice(value: number) {
  return `${value.toLocaleString('ru-RU')} ₽`;
}

function PriceGroupTable({ group }: { group: PriceGroup }) {
  return (
    <div className="table-wrap">
      <p className="table-scroll-hint" aria-hidden="true">
        Прокрутите таблицу по горизонтали →
      </p>
      <div className="table-scroll">
        <table>
          <caption className="visually-hidden">{group.title}</caption>
          <thead>
            <tr>
              {group.withCode ? (
                <th className="col-code" scope="col">
                  Код
                </th>
              ) : null}
              <th scope="col">Наименование</th>
              <th className="col-unit" scope="col">
                Ед. изм.
              </th>
              <th className="col-vat" scope="col">
                НДС
              </th>
              <th className="col-price" scope="col">
                Стоимость
              </th>
            </tr>
          </thead>
          <tbody>
            {group.rows.map((row, index) => (
              <tr key={`${row.code ?? ''}-${row.name}-${index}`}>
                {group.withCode ? <td className="col-code">{row.code}</td> : null}
                <td>{row.name}</td>
                <td className="col-unit">{row.unit}</td>
                <td className="col-vat">{row.vat ? `в т.ч. ${row.vat} ₽` : '—'}</td>
                <td className="col-price">{formatPrice(row.price)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function ScheduleTable({
  rows,
  caption,
  compact = false,
}: {
  rows: ScheduleRow[];
  caption: string;
  compact?: boolean;
}) {
  return (
    <div className="table-wrap">
      <p className="table-scroll-hint" aria-hidden="true">
        Прокрутите таблицу по горизонтали →
      </p>
      <div className={compact ? 'table-scroll schedule-table schedule-table-compact' : 'table-scroll schedule-table'}>
        <table>
          <caption className="visually-hidden">{caption}</caption>
          <thead>
            <tr>
              <th scope="col">Период заезда</th>
              <th className="col-days" scope="col">
                Дней
              </th>
              <th scope="col">Категория путёвок</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.period}>
                <td className="col-period">{row.period}</td>
                <td className="col-days">{row.days}</td>
                <td>{row.category}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function LegalPage({
  content,
  onNavigate,
  currentPath,
}: {
  content: LegalPageContent;
  onNavigate: (target: string) => void;
  currentPath: string;
}) {
  return (
    <>
      <PageHeader
        currentPath={currentPath}
        onNavigate={onNavigate}
        title={content.title}
        text={content.intro}
      />
      <section className="section">
        <div className="container legal-body">
          <h2 className="visually-hidden">Ключевые сведения</h2>
          <div className="legal-fact-grid">
            {content.facts.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
          {content.sections.map((section, index) => (
            <article className="legal-section" key={section.heading} data-animate style={getDelay(index)}>
              <h2>{section.heading}</h2>
              {section.paragraphs?.map((paragraph) => (
                <p key={paragraph}>{paragraph}</p>
              ))}
              {section.list ? (
                <ul>
                  {section.list.map((item) => (
                    <li key={item}>{item}</li>
                  ))}
                </ul>
              ) : null}
            </article>
          ))}
          <div className="legal-return-bar">
            <AppLink className="button button-primary" to="/official" onNavigate={onNavigate}>
              Все официальные сведения и документы
            </AppLink>
            <AppLink className="button button-secondary" to="/contacts" onNavigate={onNavigate}>
              Контакты и реквизиты учреждения
            </AppLink>
          </div>
        </div>
      </section>
    </>
  );
}

function NotFoundPage({ onNavigate }: PageProps) {
  return (
    <section className="section not-found">
      <div className="container">
        <span className="eyebrow">404</span>
        <h1>Страница не найдена</h1>
        <p>Вернитесь на главную или выберите нужный раздел в навигации.</p>
        <div className="inline-actions">
          <AppLink className="button button-primary" to="/" onNavigate={onNavigate}>
            На главную
          </AppLink>
          <AppLink className="button button-secondary" to="/prices" onNavigate={onNavigate}>
            Цены и график заездов
          </AppLink>
        </div>
      </div>
    </section>
  );
}

function SectionIntro({ eyebrow, title, text }: { eyebrow: string; title: string; text: string }) {
  return (
    <div className="section-intro" data-animate>
      <span className="eyebrow">{eyebrow}</span>
      <h2>{title}</h2>
      <p>{text}</p>
    </div>
  );
}

function InfoTile({
  item,
  animate = true,
  style,
}: {
  item: InfoCard;
  animate?: boolean;
  style?: CSSProperties;
}) {
  return (
    <article className="info-tile" data-animate={animate ? '' : undefined} style={style}>
      {item.meta ? <span className="tile-meta">{item.meta}</span> : null}
      <h3>{item.title}</h3>
      <p>{item.text}</p>
    </article>
  );
}

function JourneyList({ items }: { items: { title: string; text: string }[] }) {
  return (
    <div className="journey-list">
      {items.map((item, index) => (
        <article key={item.title} className="journey-item" data-animate style={getDelay(index)}>
          <span className="journey-num">{String(index + 1).padStart(2, '0')}</span>
          <div>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

function GuidedFlow({ items, label }: { items: InfoCard[]; label: string }) {
  return (
    <div className="guided-flow" aria-label={label}>
      {items.map((item, index) => (
        <article key={item.title} className="flow-card" data-animate style={getDelay(index)}>
          <span className="flow-num">{String(index + 1).padStart(2, '0')}</span>
          <div>
            {item.meta ? <em className="flow-meta">{item.meta}</em> : null}
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

function CardGrid({ items }: { items: InfoCard[] | { title: string; text: string }[] }) {
  return (
    <div className="card-grid">
      {items.map((item, index) => (
        <InfoTile key={item.title} item={item} animate style={getDelay(index)} />
      ))}
    </div>
  );
}

function Checklist({ title, items }: { title: string; items: string[] }) {
  return (
    <article className="checklist" data-animate>
      <h3>{title}</h3>
      <ul>
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </article>
  );
}

function GroupedChecklist({ groups, compact = false }: { groups: ChecklistGroup[]; compact?: boolean }) {
  return (
    <div className={compact ? 'grouped-checklist grouped-checklist-compact' : 'grouped-checklist'}>
      {groups.map((group, index) => (
        <article key={group.title} className="checklist" data-animate style={getDelay(index)}>
          <h3>{group.title}</h3>
          {group.text ? <p>{group.text}</p> : null}
          <ul>
            {group.items.map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
        </article>
      ))}
    </div>
  );
}

function DetailGroupGrid({ groups }: { groups: DetailGroup[] }) {
  return (
    <div className="detail-group-grid">
      {groups.map((group, index) => (
        <article key={group.title} className="detail-group" data-animate style={getDelay(index)}>
          <h3>{group.title}</h3>
          {group.text ? <p>{group.text}</p> : null}
          <dl>
            {group.rows.map((row) => (
              <div key={row.label}>
                <dt>{row.label}</dt>
                <dd>{row.value}</dd>
              </div>
            ))}
          </dl>
        </article>
      ))}
    </div>
  );
}

function Footer({ onNavigate }: { onNavigate: (target: string) => void }) {
  return (
    <footer className="footer">
      <div className="container footer-layout">
        <div className="footer-about">
          <p className="footer-heading">ГАУЗ Калужской области «Калужский санаторий «Звездный»</p>
          <ul className="footer-meta-list">
            <li>
              <strong>Бронирование:</strong> {BOOKING_PHONE} · {BOOKING_EMAIL}
            </li>
            <li>
              <strong>Приёмная:</strong> {contacts.phone} · {OFFICIAL_EMAIL}
            </li>
            <li>
              <strong>Почтовый адрес:</strong> 248912, Калужская область, г. Калуга, д. Андреевское
            </li>
            <li>
              <strong>Адрес меддеятельности:</strong> 249144, Калужская область, Перемышльский район, с. Корекозево
            </li>
            <li>
              <strong>Лицензия:</strong> Л041-01158-40/00355687 от 13.08.2020
            </li>
          </ul>
          <p className="footer-disclaimer">
            Информационный сайт учреждения. Имеются противопоказания, необходима консультация специалиста.
          </p>
        </div>

        {footerNavigation.map((group) => (
          <nav key={group.title} className="footer-links" aria-label={group.title}>
            <p className="footer-heading">{group.title}</p>
            <ul>
              {group.paths.map((path) => {
                const route = routes.find((item) => item.path === path);
                if (!route) return null;
                return (
                  <li key={route.path}>
                    <AppLink to={route.path} onNavigate={onNavigate}>
                      {route.label}
                    </AppLink>
                  </li>
                );
              })}
            </ul>
          </nav>
        ))}
      </div>
    </footer>
  );
}

const pages: Record<string, (props: PageProps) => ReactElement> = {
  '/': HomePage,
  '/about': AboutPage,
  '/treatment': TreatmentPage,
  '/procedures': ProceduresPage,
  '/doctors': DoctorsPage,
  '/stay': StayPage,
  '/prepare': PreparePage,
  '/prices': PricesPage,
  '/official': OfficialPage,
  '/news': NewsPage,
  '/contacts': ContactsPage,
  ...Object.fromEntries(
    legalPages.map((content) => [
      content.path,
      (props: PageProps) => <LegalPage content={content} onNavigate={props.onNavigate} currentPath={props.currentPath} />,
    ]),
  ),
};

export default App;
