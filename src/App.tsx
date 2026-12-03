import { useEffect, useMemo, useRef, useState, type CSSProperties, type MouseEvent, type ReactElement, type ReactNode } from 'react';
import heroImage from '../photo/1.webp';
import forestImage from '../photo/2.webp';
import treatmentImage from '../photo/3.webp';
import roomImage from '../photo/4.webp';
import familyImage from '../photo/5.webp';
import staffImage from '../photo/6.webp';
import documentsImage from '../photo/7.webp';
import {
  administrationDepartment,
  administrationMembers,
  advantages,
  arrivalDocumentGroups,
  arrivalFlow,
  arrivalTips,
  audienceCards,
  contacts,
  contactChannels,
  contactDetailGroups,
  contactRouteNotes,
  careTeamFlow,
  doctorCardTemplate,
  doctorProfiles,
  documentFlow,
  externalResources,
  guestJourney,
  homeTaskLinks,
  infrastructure,
  institutionDetails,
  keyStats,
  leisureCards,
  licensedWorkGroups,
  licenseDetails,
  mealDetails,
  news,
  officialFacts,
  officialSections,
  oversightContacts,
  paidServiceRules,
  patientRightsGroups,
  procedureGroups,
  procedureAssignmentFlow,
  procedureDayFlow,
  procedureHighlights,
  procedurePurposeDetails,
  procedureRules,
  procedureSafetyGroups,
  packingList,
  roomCategoryDetails,
  roomNotes,
  routes,
  staffRequests,
  staffRoleGroups,
  staffPublicationRules,
  stayInfrastructureGroups,
  stayQuestions,
  stayRoutine,
  stayRules,
  stayComfort,
  teamPrinciples,
  treatmentMyths,
  treatmentAudience,
  treatmentPrinciples,
  treatmentProfileDetails,
  treatmentProgramDetails,
  treatmentPrograms,
  treatmentSafetyGroups,
  legalPages,
  activeSchedule,
  currentPricelist,
  getOfficialDocuments,
  transitionalSchedule,
  type ChecklistGroup,
  type DetailGroup,
  type InfoCard,
  type LegalPageContent,
  type ScheduleRow,
} from './content';
import { SanatoriumGallery } from './gallery';
import { getActiveScheduleRows, getMoscowDateKey, getMsUntilNextMoscowMidnight } from './schedule';
import { getBreadcrumbJsonLd, getCanonicalHref, getRouteMeta, getWebPageJsonLd } from './seo';

const basePath = import.meta.env.BASE_URL.replace(/\/$/, '');
const primaryNavPaths = ['/', '/about', '/treatment', '/procedures', '/doctors', '/stay', '/prepare', '/contacts'];
const heroFacts = ['40+ лет опыта', '150 коек', 'дети с 4 лет'];
const footerNavigation = [
  {
    title: 'Санаторий',
    paths: ['/', '/about', '/treatment', '/procedures', '/doctors'],
  },
  {
    title: 'Поездка',
    paths: ['/stay', '/prepare', '/prices', '/contacts'],
  },
  {
    title: 'Официально',
    paths: ['/official', '/privacy', '/accessibility', '/quality', '/anti-corruption', '/news'],
  },
];

function setMetaByName(name: string, content: string) {
  let element = document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`);

  if (!element) {
    element = document.createElement('meta');
    element.name = name;
    document.head.appendChild(element);
  }

  element.content = content;
}

function removeMetaByName(name: string) {
  document.querySelector<HTMLMetaElement>(`meta[name="${name}"]`)?.remove();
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

function removeMetaByProperty(property: string) {
  document.querySelector<HTMLMetaElement>(`meta[property="${property}"]`)?.remove();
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

function removeCanonical() {
  document.querySelector<HTMLLinkElement>('link[rel="canonical"]')?.remove();
}

function setBreadcrumbJsonLd(path: string) {
  const existing = document.querySelector<HTMLScriptElement>('script[data-seo-breadcrumbs]');
  const breadcrumb = getBreadcrumbJsonLd(path);

  if (!breadcrumb) {
    existing?.remove();
    return;
  }

  const script = existing ?? document.createElement('script');
  script.type = 'application/ld+json';
  script.setAttribute('data-seo-breadcrumbs', '1');
  script.textContent = JSON.stringify(breadcrumb);
  if (!existing) {
    document.head.appendChild(script);
  }
}

function setWebPageJsonLd(path: string) {
  const existing = document.querySelector<HTMLScriptElement>('script[data-seo-webpage]');
  const webPage = getWebPageJsonLd(path);

  if (!webPage) {
    existing?.remove();
    return;
  }

  const script = existing ?? document.createElement('script');
  script.type = 'application/ld+json';
  script.setAttribute('data-seo-webpage', '1');
  script.textContent = JSON.stringify(webPage);
  if (!existing) {
    document.head.appendChild(script);
  }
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

function getHref(path: string) {
  return getCanonicalHref(path, basePath);
}

function handleInternalLinkClick(
  event: MouseEvent<HTMLAnchorElement>,
  path: string,
  onNavigate: (path: string) => void,
) {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.button !== 0) {
    return;
  }

  event.preventDefault();
  onNavigate(path);
}

function useMoscowDateKey(initialDateKey?: string) {
  const [moscowDateKey, setMoscowDateKey] = useState(() => initialDateKey || getMoscowDateKey());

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

export type AppProps = {
  initialPath?: string;
  initialDateKey?: string;
};

function App({ initialPath, initialDateKey }: AppProps = {}) {
  const [currentPath, setCurrentPath] = useState(() =>
    normalizePath(initialPath ?? (typeof window !== 'undefined' ? window.location.pathname : '/')),
  );
  const moscowDateKey = useMoscowDateKey(initialDateKey);
  const [accessible, setAccessible] = useState(false);
  const [accessibleReady, setAccessibleReady] = useState(false);

  useEffect(() => {
    const onPopState = () => setCurrentPath(normalizePath(window.location.pathname));
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  useEffect(() => {
    try {
      if (localStorage.getItem('accessible') === '1') {
        setAccessible(true);
      }
    } catch {
      /* localStorage может быть недоступен — игнорируем */
    } finally {
      setAccessibleReady(true);
    }
  }, []);

  useEffect(() => {
    if (!accessibleReady) {
      return;
    }
    document.documentElement.classList.toggle('accessible-mode', accessible);
    try {
      localStorage.setItem('accessible', accessible ? '1' : '0');
    } catch {
      /* localStorage может быть недоступен — игнорируем */
    }
  }, [accessible, accessibleReady]);

  useEffect(() => {
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    window.scrollTo({ top: 0, behavior: prefersReducedMotion ? 'auto' : 'smooth' });
  }, [currentPath]);

  useEffect(() => {
    const meta = getRouteMeta(currentPath);

    document.title = meta.title;
    setMetaByName('description', meta.description);
    setMetaByName('twitter:title', meta.title);
    setMetaByName('twitter:description', meta.description);
    setMetaByProperty('og:title', meta.title);
    setMetaByProperty('og:description', meta.description);

    if (meta.isNotFound) {
      setMetaByName('robots', 'noindex');
      removeMetaByProperty('og:url');
      removeCanonical();
    } else {
      removeMetaByName('robots');
      setMetaByProperty('og:url', meta.canonicalUrl);
      setCanonical(meta.canonicalUrl);
    }

    setWebPageJsonLd(currentPath);
    setBreadcrumbJsonLd(currentPath);
  }, [currentPath]);

  useEffect(() => {
    const elements = Array.from(document.querySelectorAll<HTMLElement>('[data-animate]'));

    if (!('IntersectionObserver' in window)) {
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
      { rootMargin: '0px 0px -12% 0px', threshold: 0.12 },
    );

    elements.forEach((element) => observer.observe(element));

    return () => observer.disconnect();
  }, [currentPath]);

  const activeRoute = useMemo(
    () => routes.find((route) => route.path === currentPath) ?? routes[0],
    [currentPath],
  );
  const isKnownPage = currentPath in pages;

  const navigate = (path: string) => {
    window.history.pushState({}, '', getHref(path));
    setCurrentPath(path);
  };

  const Page = pages[currentPath] ?? NotFoundPage;

  return (
    <div className="page">
      <a className="skip-link" href="#main-content">
        Перейти к содержимому
      </a>
      <Header
        activePath={isKnownPage ? activeRoute.path : undefined}
        accessible={accessible}
        onToggleAccessible={() => setAccessible((value) => !value)}
        onNavigate={navigate}
      />
      {currentPath !== '/' && isKnownPage ? <Breadcrumbs currentPath={currentPath} onNavigate={navigate} /> : null}
      <main id="main-content" tabIndex={-1}>
        <Page onNavigate={navigate} moscowDateKey={moscowDateKey} />
      </main>
      <Footer onNavigate={navigate} />
    </div>
  );
}

function Breadcrumbs({ currentPath, onNavigate }: { currentPath: string; onNavigate: (path: string) => void }) {
  const currentRoute = routes.find((route) => route.path === currentPath);

  if (!currentRoute) {
    return null;
  }

  return (
    <nav className="breadcrumbs" aria-label="Хлебные крошки">
      <div className="container breadcrumbs-inner">
        <a
          href={getHref('/')}
          onClick={(event) => handleInternalLinkClick(event, '/', onNavigate)}
        >
          Главная
        </a>
        <span aria-hidden="true">/</span>
        <span aria-current="page">{currentRoute.label}</span>
      </div>
    </nav>
  );
}

type NavigationProps = {
  activePath?: string;
  accessible?: boolean;
  onToggleAccessible?: () => void;
  onNavigate: (path: string) => void;
};

function Header({ activePath, accessible, onToggleAccessible, onNavigate }: NavigationProps) {
  const mainRoutes = routes.filter((route) => primaryNavPaths.includes(route.path));
  const [menuOpen, setMenuOpen] = useState(false);

  return (
    <header className="site-header">
      <div className="container header-top">
        <a
          className="brand"
          href={getHref('/')}
          onClick={(event) => handleInternalLinkClick(event, '/', onNavigate)}
          aria-label="Калужский санаторий Звездный"
        >
          <img className="brand-mark" src={`${basePath}/brand-emblem.png`} alt="" />
          <span>
            <strong>Звездный</strong>
            <small>Калужский санаторий</small>
          </span>
        </a>

        <div className="header-actions">
          <button
            className="menu-toggle"
            type="button"
            aria-expanded={menuOpen}
            aria-controls="primary-navigation"
            onClick={() => setMenuOpen((value) => !value)}
          >
            <span aria-hidden="true">{menuOpen ? '×' : '☰'}</span>
            {menuOpen ? 'Закрыть' : 'Меню'}
          </button>
          <button
            className="utility-button"
            type="button"
            onClick={onToggleAccessible}
            aria-pressed={!!accessible}
          >
            {accessible ? 'Обычная версия' : 'Версия для слабовидящих'}
          </button>
          <span className="phone-link phone-link-muted">{contacts.phone}</span>
        </div>
      </div>

      <nav id="primary-navigation" className={`container nav-grid${menuOpen ? ' is-open' : ''}`} aria-label="Основная навигация">
        <div className="nav-row">
          {mainRoutes.map((item) => (
            <NavLink key={item.path} item={item} activePath={activePath} onNavigate={(path) => { setMenuOpen(false); onNavigate(path); }} />
          ))}
        </div>
      </nav>
    </header>
  );
}

function NavLink({
  item,
  activePath,
  onNavigate,
}: {
  item: { label: string; path: string };
  activePath?: string;
  onNavigate: (path: string) => void;
}) {
  return (
    <a
      className={item.path === activePath ? 'is-active' : undefined}
      href={getHref(item.path)}
      aria-current={item.path === activePath ? 'page' : undefined}
      onClick={(event) => handleInternalLinkClick(event, item.path, onNavigate)}
    >
      {item.label}
    </a>
  );
}

type PageProps = {
  onNavigate: (path: string) => void;
  moscowDateKey: string;
};

function getDelay(index: number): CSSProperties {
  return { '--delay': `${Math.min(index, 6) * 80}ms` } as CSSProperties;
}

function AnimatedStat({ value, delay = 0 }: { value: string; delay?: number }) {
  const elementRef = useRef<HTMLElement | null>(null);
  const [displayValue, setDisplayValue] = useState(value);

  useEffect(() => {
    const element = elementRef.current;
    const numberMatch = value.match(/\d+/u);

    if (!element || !numberMatch) {
      setDisplayValue(value);
      return;
    }

    const target = Number(numberMatch[0]);
    const prefix = value.slice(0, numberMatch.index);
    const suffix = value.slice((numberMatch.index ?? 0) + numberMatch[0].length);
    const prefersReducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReducedMotion || !('IntersectionObserver' in window)) {
      setDisplayValue(value);
      return;
    }

    let frame = 0;
    let start = 0;
    let timeout = 0;
    let started = false;

    const animate = (timestamp: number) => {
      if (!start) {
        start = timestamp;
      }

      const progress = Math.min((timestamp - start) / 1150, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      const current = Math.round(target * eased);
      setDisplayValue(`${prefix}${current}${suffix}`);

      if (progress < 1) {
        frame = window.requestAnimationFrame(animate);
      } else {
        setDisplayValue(value);
      }
    };

    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting && !started) {
          started = true;
          timeout = window.setTimeout(() => {
            frame = window.requestAnimationFrame(animate);
          }, delay);
          observer.disconnect();
        }
      },
      { threshold: 0.45 },
    );

    observer.observe(element);

    return () => {
      observer.disconnect();
      window.clearTimeout(timeout);
      window.cancelAnimationFrame(frame);
    };
  }, [delay, value]);

  return <strong ref={elementRef}>{displayValue}</strong>;
}

function HomePage({ onNavigate }: PageProps) {
  const taskPaths = ['/treatment', '/procedures', '/prepare', '/official'];

  return (
    <>
      <section className="hero hero-cover" style={{ backgroundImage: `url(${heroImage})` }}>
        <div className="container hero-layout">
          <div className="hero-copy">
            <span className="eyebrow">Калужский санаторий Звездный</span>
            <h1>Восстановление и отдых в санатории рядом с Калугой, в лесном массиве</h1>
            <p>
              Здесь можно спокойно разобраться, кому подходит санаторий, какие есть программы,
              какие процедуры назначают врачи и что подготовить перед заездом.
            </p>
            <div className="hero-facts" aria-label="Ключевые факты">
              {heroFacts.map((fact) => (
                <span key={fact}>{fact}</span>
              ))}
            </div>
            <div className="hero-actions">
              <a
                className="button button-primary"
                href={getHref('/treatment')}
                onClick={(event) => handleInternalLinkClick(event, '/treatment', onNavigate)}
              >
                Посмотреть программы
              </a>
              <a
                className="button button-secondary"
                href={getHref('/prepare')}
                onClick={(event) => handleInternalLinkClick(event, '/prepare', onNavigate)}
              >
                Документы перед заездом
              </a>
            </div>
          </div>
          <aside className="hero-scene-note" aria-label="Ключевая особенность санатория">
            <span>Лесной массив</span>
            <strong>Лечебная база для профилактики, восстановления и семейного отдыха</strong>
          </aside>
        </div>
      </section>

      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Быстрый выбор"
            title="Что вы хотите узнать в первую очередь"
            text="Если вы родитель, пациент, сопровождающий или ищете документы, начните отсюда: каждый вход ведет к практическому разделу без лишнего поиска по меню."
          />
          <div className="task-link-grid">
            {homeTaskLinks.map((item, index) => (
              <a
                key={item.title}
                href={getHref(taskPaths[index])}
                onClick={(event) => handleInternalLinkClick(event, taskPaths[index], onNavigate)}
                aria-label={`${item.title}: перейти в раздел ${item.meta}`}
                data-animate
                style={getDelay(index)}
              >
                {item.meta ? <span>{item.meta}</span> : null}
                <strong>{item.title}</strong>
                <em>{item.text}</em>
              </a>
            ))}
          </div>
        </div>
      </section>

      <section className="section section-stats">
        <div className="container stat-ribbon" data-animate>
          {keyStats.map((item, index) => (
            <article key={item.title}>
              <AnimatedStat value={item.title} delay={index * 120} />
              <span>{item.text}</span>
            </article>
          ))}
        </div>
      </section>

      <section className="section section-muted">
        <div className="container split-layout">
          <SectionIntro
            eyebrow="Как это устроено"
            title="Путь гостя от подготовки до рекомендаций"
            text="Сначала вы готовите документы и санаторно-курортную карту, в день заезда проходите первичный прием, а затем получаете индивидуальное расписание процедур."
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
            eyebrow="Живой раздел"
            title="Мифы о санаторном лечении"
            text="Короткие ответы помогают заранее снять типовые сомнения: санаторий подходит не только после болезни, а курс строится вокруг спокойного режима, процедур и наблюдения врача."
          />
          <div className="myth-list">
            {treatmentMyths.map((item) => (
              <article key={item.myth} data-animate>
                <h3>{item.myth}</h3>
                <p>{item.reality}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <ImageBand image={forestImage} title="Природа как часть восстановления" text="Ока, озеро Вырка и лесная территория помогают сделать лечение не только медицинским, но и спокойным, человеческим опытом." />
    </>
  );
}

function AboutPage() {
  return (
    <>
      <PageHero
        eyebrow="О санатории"
        title={
          <>
            Лечебная база,<br />
            лесная территория<br />
            <span className="about-title-line">и опыт санаторного</span><br />
            восстановления
          </>
        }
        text="Раздел собирает историю, преимущества, инфраструктуру и то, что отличает Звездный от обычного места отдыха."
        image={getHref('/media/gallery/grounds/01.webp')}
      />
      <section className="section">
        <div className="container split-layout">
          <SectionIntro
            eyebrow="Преимущества"
            title="Чем санаторий отличается по содержанию"
            text="Во время курса вы живете в спокойной природной среде, проходите назначения врача, придерживаетесь режима и пользуетесь инфраструктурой для восстановления."
          />
          <div>
            <CardGrid items={advantages} />
          </div>
        </div>
      </section>
      <section className="section section-muted">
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
      <SanatoriumGallery />
    </>
  );
}

function TreatmentPage() {
  return (
    <>
      <PageHero
        eyebrow="Лечение"
        title="Программы и профили лечения под разные задачи восстановления"
        text="Назначения зависят от санаторно-курортной карты, диагноза, показаний и противопоказаний. До заезда стоит подготовить документы и уточнить, какой формат курса вам подходит."
        image={getHref('/media/gallery/procedure-1/01.webp')}
      />
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Кому подходит"
            title="Санаторный курс начинается с задачи гостя"
            text="Начните не с выбора процедуры, а со своей задачи: восстановиться после нагрузки, пройти профилактику, поддержать ребенка или подобрать спокойный режим."
          />
          <div className="audience-grid treatment-audience">
            {treatmentAudience.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Как собирается курс"
            title="Лечение складывается из врача, режима, процедур и среды"
            text="Процедуры не выбирают как отдельные услуги из меню: врач собирает курс вокруг вашего состояния, допустимой нагрузки и целей восстановления."
          />
          <TreatmentThread items={treatmentPrinciples} />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Программы"
            title="Форматы пребывания"
            text="Выберите формат, который ближе к вашей ситуации: полный заезд с проживанием, восстановительный курс или лечение без круглосуточного пребывания."
          />
          <div className="program-grid">
            {treatmentPrograms.map((program, index) => (
              <article className="program-card" key={program.title} data-animate style={getDelay(index)}>
                <span>{program.duration}</span>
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
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Что внутри программы"
            title="Чем отличаются форматы лечения"
            text="Сравните форматы лечения: полный заезд с проживанием, восстановительный курс или курсовка без круглосуточного пребывания."
          />
          <DetailGroupGrid groups={treatmentProgramDetails} />
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Профили лечения"
            title="Основные медицинские направления"
            text="Профили помогают понять, с какими задачами чаще обращаются в санаторий и какие направления восстановления можно обсудить с врачом до заезда."
          />
          <DetailGroupGrid groups={treatmentProfileDetails} />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Безопасность"
            title="Показания, осторожность и вопросы до заезда"
            text="Процедуры назначает врач. При остром состоянии, температуре или обострении поездку лучше отложить до стабилизации состояния и получить рекомендации специалиста."
          />
          <GroupedChecklist groups={treatmentSafetyGroups} />
        </div>
      </section>
      <ImageBand image={treatmentImage} title="Лечение здесь собрано вокруг спокойного режима" text="Восстановление складывается из врачебного наблюдения, процедур, питания, движения, прогулок и отдыха, а не из одной отдельной методики." />
    </>
  );
}

function ProceduresPage() {
  return (
    <>
      <PageHero
        eyebrow="Процедуры"
        title="Каталог лечебных методик и восстановительных процедур"
        text="Познакомьтесь с процедурами санатория заранее, но учитывайте: итоговый набор назначает врач после осмотра и изучения карты."
        image={getHref('/media/gallery/pool/01.webp')}
      />
      <section className="section">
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
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Как назначают"
            title="От карты и осмотра к расписанию процедур"
            text="Сначала врач изучает карту и ограничения, затем подбирает процедуры и составляет расписание с учетом переносимости нагрузки."
          />
          <GuidedFlow items={procedureAssignmentFlow} label="Порядок назначения процедур" />
        </div>
      </section>
      <section className="section">
        <div className="container procedure-list">
          {procedureGroups.map((group, index) => (
            <article className="procedure-group" key={group.title} data-animate style={getDelay(index)}>
              <div>
                <span className="eyebrow">Направление</span>
                <h2>{group.title}</h2>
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
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Зачем назначают"
            title="Что дают разные группы процедур"
            text="Одна и та же процедура может быть полезной или лишней в зависимости от диагноза. Поэтому здесь объяснен смысл групп, а не обещан результат."
          />
          <DetailGroupGrid groups={procedurePurposeDetails} />
        </div>
      </section>
      <section className="section">
        <div className="container split-layout">
          <SectionIntro
            eyebrow="Ритм дня"
            title="Между процедурами обязательно остается время на восстановление"
            text="Санаторный курс не должен ощущаться марафоном. Паузы, прогулки, питание и сон так же важны, как аппаратные методики."
          />
          <div className="day-flow">
            {procedureDayFlow.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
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

function DoctorsPage() {
  return (
    <>
      <PageHero
        eyebrow="Врачи и персонал"
        title="Как устроено медицинское сопровождение во время курса"
        text="Справочная информация о ролях специалистов и порядке медицинского сопровождения во время санаторного курса."
        image={getHref('/media/gallery/exercise-therapy/01.webp')}
      />
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Как устроено сопровождение"
            title="Роли специалистов в санаторном курсе"
            text="Ниже описаны типовые задачи специалистов. Фактический состав персонала и график работы публикуются учреждением отдельно."
          />
          <div className="team-principles">
            {teamPrinciples.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
          <div className="staff-grid">
            {doctorProfiles.map((profile, index) => (
              <article className="staff-card" key={profile.specialty} data-animate style={getDelay(index)}>
                <h3>{profile.specialty}</h3>
                <span>{profile.role}</span>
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
            title="Типовой маршрут медицинского сопровождения"
            text="Маршрут показывает общую логику курса: первичный прием, назначения, процедуры и рекомендации по его завершении."
          />
          <GuidedFlow items={careTeamFlow} label="Маршрут сопровождения гостя" />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Команда"
            title="Что делают специалисты"
            text="Распределение задач зависит от программы, состояния гостя и назначений врача."
          />
          <GroupedChecklist groups={staffRoleGroups} />
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Консультация"
            title="Что происходит на приеме"
            text="Порядок приема и состав документов зависят от программы и определяются учреждением при оформлении путевки."
          />
          <DetailGroupGrid groups={doctorCardTemplate} />
        </div>
      </section>
      <section className="section">
        <div className="container split-layout">
          <SectionIntro
            eyebrow="Порядок приема"
            title="Как устроен прием"
            text="Порядок первичного и повторного приема зависит от программы лечения и определяется врачом во время курса."
          />
          <div className="staff-request-grid">
            {staffRequests.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Подготовка к приему"
            title="Что поможет врачу точнее оценить состояние"
            text="Возьмите медицинские документы, расскажите о самочувствии и сообщите обо всех ограничениях до назначения процедур."
          />
          <GroupedChecklist groups={staffPublicationRules} />
        </div>
      </section>
    </>
  );
}

function StayPage() {
  return (
    <>
      <PageHero
        eyebrow="Проживание и питание"
        title="Спокойный режим дня, номера и лечебное питание"
        text="Узнайте, где проходит проживание, как организовано питание, что предусмотрено для детей и чем заняться после процедур."
        image={getHref('/media/gallery/room-1/01.webp')}
      />
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Как устроено пребывание"
            title="Санаторный день держится на простых вещах: сон, питание, процедуры и отдых"
            text="Санаторий — это не только номер: день складывается из процедур, питания, отдыха, прогулок и спокойного восстановления между назначениями."
          />
          <div className="stay-grid">
            {stayComfort.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Режим дня"
            title="Как проходит день между лечением, питанием и отдыхом"
            text="Заранее посмотрите, как устроен день: когда проходят процедуры, где остаются паузы, как встроены питание, прогулки и отдых."
          />
          <div className="stay-routine-grid">
            <JourneyList items={stayRoutine} />
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container split-layout">
          <SectionIntro
            eyebrow="Номера и стоимость"
            title="Номера и стоимость понятны до заезда"
            text="Перед выбором путевки проверьте формат размещения, состав услуг и официальный прейскурант."
          />
          <div className="room-grid">
            {roomNotes.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
            <a className="price-card" href={getHref(currentPricelist.href)} target="_blank" rel="noreferrer" data-animate>
              <span>PDF</span>
              <strong>{currentPricelist.buttonLabel}</strong>
              <em>стоимость путевок, проживания и услуг</em>
            </a>
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Карточки размещения"
            title="Что будет видно по номерам и путевке"
            text="Сравните категории номеров по вместимости и оснащению, проверьте возможность размещения с ребенком и состав услуг в путевке."
          />
          <DetailGroupGrid groups={roomCategoryDetails} />
        </div>
      </section>
      <section className="section">
        <div className="container stay-meal-layout">
          <figure className="stay-meal-visual" data-animate>
            <img src={getHref('/media/gallery/dining-room/01.webp')} alt="Обеденный зал санатория" />
            <figcaption>
              <span>Столовая санатория</span>
              <strong>Питание по распорядку дня</strong>
            </figcaption>
          </figure>
          <div className="stay-meal-content">
            <SectionIntro
              eyebrow="Питание"
              title="Питание в ритме санаторного дня"
              text="Учитывайте время питания при планировании процедур. Если вам или ребенку нужен особый рацион, уточните доступные условия до оформления путевки."
            />
            <div className="stay-meal-facts">
              {mealDetails[0].rows.map((row, index) => (
                <article key={row.label} data-animate style={getDelay(index)}>
                  <span>{String(index + 1).padStart(2, '0')}</span>
                  <h3>{row.label}</h3>
                  <p>{row.value}</p>
                </article>
              ))}
            </div>
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Инфраструктура"
            title="Что есть на территории и как этим пользоваться"
            text="Инфраструктура разделена по задачам: лечение, питание, отдых, движение и условия для семей с детьми."
          />
          <GroupedChecklist groups={stayInfrastructureGroups} />
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Отдых после процедур"
            title="Свободное время тоже часть восстановления"
            text="Свободное время помогает спокойно провести день между назначениями: подвигаться, отдохнуть, почитать, провести время с семьей."
          />
          <div className="leisure-grid">
            {leisureCards.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Перед выбором"
            title="Что стоит уточнить заранее"
            text="Перед бронированием уточните бытовые детали: номер, питание, условия для детей, доступную среду и ограничения по процедурам."
          />
          <GroupedChecklist groups={stayQuestions} compact />
        </div>
      </section>
      <SanatoriumGallery preset="stay" />
      <ImageBand image={familyImage} title="После процедур остается место для отдыха" text="Бассейн, библиотека, видеозал, бильярд, настольные игры и прогулки помогают удерживать санаторный режим без ощущения больницы." />
    </>
  );
}

function PreparePage({ moscowDateKey }: PageProps) {
  const remaining2026Rows = transitionalSchedule
    ? getActiveScheduleRows(transitionalSchedule.rows, moscowDateKey)
    : [];

  return (
    <>
      <PageHero
        eyebrow="Перед заездом"
        title="Документы, санаторно-курортная карта и правила процедур"
        text="Подготовьте документы и санаторно-курортную карту заранее. Здесь вы найдете списки для взрослых и детей, порядок заезда и правила прохождения процедур."
        image={getHref('/media/gallery/lobby/03.webp')}
      />
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Порядок подготовки"
            title="Пять шагов до спокойного курса"
            text="До поездки проверьте даты, подготовьте документы, оформите санаторно-курортную карту и заранее разберитесь, что вас ждет в первый день."
          />
          <div className="prepare-roadmap" role="list" aria-label="Пять шагов подготовки к заезду">
            {arrivalFlow.map((item, index) => (
              <article key={item.title} role="listitem" data-animate style={getDelay(index)}>
                <span>{String(index + 1).padStart(2, '0')}</span>
                <div>
                  <h3>{item.title}</h3>
                  <p>{item.text}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Документы"
            title="Что подготовить взрослым, детям и сопровождающим"
            text="Проверьте основные документы для взрослого, ребенка и сопровождающего, чтобы на заезде не пришлось срочно что-то досылать или оформлять."
          />
          <DocumentFlow items={documentFlow} />
          <GroupedChecklist groups={arrivalDocumentGroups} />
        </div>
      </section>
      <section className="section">
        <div className="container split-layout">
          <SectionIntro
            eyebrow="Важно"
            title="Санаторно-курортная карта действует 2 месяца"
            text="Карта содержит сведения о состоянии здоровья, основном и сопутствующих заболеваниях. Чем точнее карта, тем безопаснее и полезнее назначенный курс."
          />
          <Checklist title="Правила приема процедур" items={procedureRules} />
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Правила пребывания"
            title="Санаторный режим, безопасность и медицинские ограничения"
            text="Во время пребывания важно соблюдать назначения, сообщать о самочувствии и помнить, что процедуры проходят только по медицинскому решению."
          />
          <div className="prepare-rules-layout">
            <article className="prepare-rules-main" data-animate>
              <div className="prepare-rule-heading">
                <span>01</span>
                <div>
                  <h2>{stayRules[0].title}</h2>
                  <p>{stayRules[0].text}</p>
                </div>
              </div>
              <ul>
                {stayRules[0].items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </article>
            <article className="prepare-rules-safety" data-animate style={getDelay(1)}>
              <div className="prepare-rule-heading">
                <span>02</span>
                <div>
                  <h2>{stayRules[1].title}</h2>
                  <p>{stayRules[1].text}</p>
                </div>
              </div>
              <ul>
                {stayRules[1].items.map((item) => <li key={item}>{item}</li>)}
              </ul>
            </article>
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container split-layout">
          <Checklist title="Что взять с собой" items={packingList} />
          <div>
            <SectionIntro
              eyebrow="Практические подсказки"
              title="Перед поездкой стоит проверить не только документы"
              text="Проверьте связь, одежду для процедур, лекарства, документы и бытовые мелочи до выезда, чтобы на месте не отвлекаться от курса."
            />
            <div className="arrival-tips">
              {arrivalTips.map((item, index) => (
                <InfoTile key={item.title} item={item} style={getDelay(index)} />
              ))}
            </div>
            <div className="inline-actions prepare-actions" data-animate>
              <a className="button button-primary" href={getHref(activeSchedule.href)} target="_blank" rel="noreferrer">
                {activeSchedule.shortLabel}
              </a>
              <a className="button button-secondary" href={getHref(currentPricelist.href)} target="_blank" rel="noreferrer">
                {currentPricelist.shortTitle}
              </a>
              {transitionalSchedule && remaining2026Rows.length > 0 ? (
                <a className="button button-secondary" href={getHref(transitionalSchedule.href)} target="_blank" rel="noreferrer">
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

function PricesPage({ moscowDateKey }: PageProps) {
  const remaining2026Rows = transitionalSchedule
    ? getActiveScheduleRows(transitionalSchedule.rows, moscowDateKey)
    : [];

  return (
    <>
      <PageHero
        eyebrow="Цены и программы"
        title="Путевки, платные услуги и график заездов"
        text="Здесь собраны официальный прейскурант, график заездов и основные сведения о платных услугах санатория."
        image={getHref('/media/gallery/lobby/05.webp')}
      />
      <section className="section">
        <div className="container two-panels">
          <article data-animate>
            <span className="eyebrow">Путевки</span>
            <h2>Формат пребывания и стоимость</h2>
            <p>
              Выберите подходящий формат: санаторно-курортное лечение с проживанием, семейное
              оздоровление, курсовку или тур выходного дня.
            </p>
            <p>
              Состав услуг и стоимость зависят от выбранной программы, длительности заезда и назначений врача.
            </p>
          </article>
          <article data-animate style={getDelay(1)}>
            <span className="eyebrow">Платные услуги</span>
            <h2>{currentPricelist.shortTitle} и условия оплаты</h2>
            <p>
              Действующий {currentPricelist.shortTitle.toLowerCase()} доступен PDF-файлом, а основные позиции уже вынесены ниже в HTML-таблицы для быстрого просмотра. Стоимость путёвок и платных услуг на 2027 год будет добавлена отдельно после утверждения нового прейскуранта.
            </p>
            <p>
              Рядом собраны правила предоставления платных услуг, порядок оплаты и сведения о том,
              какие процедуры могут оплачиваться дополнительно.
            </p>
            <div className="inline-actions">
              <a className="button button-primary" href={getHref(currentPricelist.href)} target="_blank" rel="noreferrer">
                {currentPricelist.buttonLabel}
              </a>
              <a className="button button-secondary" href={getHref(activeSchedule.href)} target="_blank" rel="noreferrer">
                {activeSchedule.shortLabel}
              </a>
            </div>
          </article>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow={`График заездов ${activeSchedule.year}`}
            title={activeSchedule.title}
            text={activeSchedule.note}
          />
          <ScheduleTable rows={activeSchedule.rows} caption={activeSchedule.title} />
          <div className="inline-actions" data-animate>
            <a className="button button-secondary" href={getHref(activeSchedule.href)} target="_blank" rel="noreferrer">
              Официальный график {activeSchedule.year} (PDF)
            </a>
          </div>
          {transitionalSchedule && remaining2026Rows.length > 0 ? (
            <details className="schedule-transition" data-animate>
              <summary>
                Завершающие заезды {transitionalSchedule.year} года (до 27 декабря {transitionalSchedule.year})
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
                  <a className="button button-secondary" href={getHref(transitionalSchedule.href)} target="_blank" rel="noreferrer">
                    Официальный график {transitionalSchedule.year} (PDF)
                  </a>
                </div>
              </div>
            </details>
          ) : null}
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow={currentPricelist.shortTitle}
            title={currentPricelist.title}
            text={currentPricelist.approved}
          />
          <p className="source-note" data-animate>{currentPricelist.note}</p>
          <PriceTables />
          <div className="inline-actions" data-animate>
            <a className="button button-primary" href={getHref(currentPricelist.href)} target="_blank" rel="noreferrer">
              Официальный прейскурант {currentPricelist.year} (PDF)
            </a>
          </div>
        </div>
      </section>
    </>
  );
}

function OfficialPage({ onNavigate, moscowDateKey }: PageProps) {
  const documents = getOfficialDocuments(moscowDateKey);

  return (
    <>
      <PageHero
        eyebrow="Официальная информация"
        title="Документы и сведения о санатории"
        text="Здесь доступны лицензия, реквизиты учреждения, права пациента, сведения о доступной среде, оценке качества и обработке персональных данных."
        image={getHref('/media/gallery/lobby/07.webp')}
      />
      <section className="section">
        <div className="container">
          <div className="official-summary">
            {officialFacts.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
          <SectionIntro
            eyebrow="Основные сведения"
            title="Что можно узнать в официальном разделе"
            text="Проверьте сведения об учреждении, медицинской деятельности, документах, услугах и порядке обращений."
          />
          <div className="wide-grid">
            {officialSections.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Сведения об учреждении"
            title="Основные сведения об учреждении"
            text="Название учреждения, реквизиты, адреса, контакты, руководитель и режим работы собраны в одном месте без необходимости открывать PDF."
          />
          <DetailGroupGrid groups={institutionDetails} />
        </div>
      </section>
      <section className="section" id="administration" aria-label="Администрация">
        <div className="container">
          <SectionIntro
            eyebrow="Руководство"
            title="Администрация"
            text={administrationDepartment}
          />
          <div className="card-grid">
            {administrationMembers.map((member) => (
              <article className="staff-card" key={member.name}>
                <h3>{member.name}</h3>
                <p>{member.role}</p>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container official-license-layout">
          <div>
            <SectionIntro
              eyebrow="Лицензия"
              title="Сведения о медицинской деятельности"
              text="Ключевые сведения можно посмотреть на странице, а полные версии лицензии доступны в PDF и XML."
            />
            <DetailGroupGrid groups={licenseDetails} />
          </div>
          <div>
            <SectionIntro
              eyebrow="Перечень работ"
              title="Что указано в лицензии"
              text="Посмотрите, какие направления медицинской деятельности указаны в лицензии учреждения."
            />
            <GroupedChecklist groups={licensedWorkGroups} compact />
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Документы"
            title="Официальные документы"
            text="Откройте устав, лицензию, выписку, прейскурант или график заездов в удобном формате."
          />
          <div className="document-grid">
            {documents.map((document, index) => (
              <article key={document.href} data-animate style={getDelay(index)}>
                <div className="document-head">
                  <h3>{document.title}</h3>
                  <span>{document.fileType}</span>
                </div>
                <p>{document.text}</p>
                <small>{document.source}</small>
                <a className="document-link" href={getHref(document.href)} target="_blank" rel="noreferrer">
                  Открыть файл
                </a>
              </article>
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container official-service-grid">
          <div>
            <SectionIntro
              eyebrow="Пациенту"
              title="Права, обязанности и обращения"
              text="Здесь собраны права пациента, обязанности во время пребывания и контакты для обращений."
            />
            <GroupedChecklist groups={patientRightsGroups} compact />
          </div>
          <div>
            <GroupedChecklist groups={oversightContacts} compact />
            <GroupedChecklist groups={paidServiceRules} compact />
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Полезные ресурсы"
            title="Официальные ссылки"
            text="Внешние государственные и информационные ресурсы открываются в новой вкладке."
          />
          <div className="external-link-grid">
            {externalResources.map((resource, index) => (
              <a key={resource.href} href={resource.href} target="_blank" rel="noreferrer" data-animate style={getDelay(index)}>
                <strong>{resource.title}</strong>
                <span>{resource.text}</span>
              </a>
            ))}
          </div>
        </div>
      </section>
      <section className="section section-muted">
        <div className="container">
          <SectionIntro
            eyebrow="Правовые разделы"
            title="Права гостей и открытость учреждения"
            text="Перейдите к информации о персональных данных, доступной среде, оценке качества и обращениях граждан."
          />
          <div className="legal-links">
            {legalPages.map((page, index) => (
              <a
                key={page.path}
                href={getHref(page.path)}
                onClick={(event) => handleInternalLinkClick(event, page.path, onNavigate)}
                data-animate
                style={getDelay(index)}
              >
                <strong>{page.label}</strong>
                <span>{page.title}</span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}

function NewsPage() {
  return (
    <>
      <PageHero
        eyebrow="Новости и ЗОЖ"
        title="Жизнь санатория, объявления и полезные материалы"
        text="Новости собраны как спокойная лента: события, графики, профилактика, изменения в документах и памятки для гостей."
        image={getHref('/media/gallery/event-hall/02.webp')}
      />
      <section className="section">
        <div className="container news-grid">
          {news.map((item, index) => (
            <article className="news-card" key={item.title} data-animate style={getDelay(index)}>
              <time>{item.date}</time>
              <h3>{item.title}</h3>
              <p>{item.text}</p>
            </article>
          ))}
        </div>
      </section>
    </>
  );
}

function ContactsPage({ onNavigate }: PageProps) {
  return (
    <>
      <PageHero
        eyebrow="Контакты"
        title="Контактная информация санатория"
        text="Здесь собраны справочные контакты, адреса и быстрые ссылки на официальные разделы."
        image={getHref('/media/gallery/grounds/06.webp')}
      />
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Связь"
            title="Контактные данные"
            text="Телефоны, электронные адреса и почтовый адрес приведены только для справки. Сайт не принимает обращения, заявки или документы."
          />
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
            text="Для маршрута используйте опубликованный адрес медицинской деятельности и актуальные данные навигатора."
          />
          <div className="contact-route-grid">
            {contactRouteNotes.map((item, index) => (
              <InfoTile key={item.title} item={item} style={getDelay(index)} />
            ))}
          </div>
        </div>
      </section>
      <section className="section">
        <div className="container">
          <SectionIntro
            eyebrow="Быстрые ссылки"
            title="Документы и правила рядом с контактами"
            text="Рядом с контактами доступны документы, правила заезда, цены и правовые разделы."
          />
          <div className="contact-link-grid">
            {[
              { label: 'Документы', path: '/official' },
              { label: 'Перед заездом', path: '/prepare' },
              { label: 'Цены и программы', path: '/prices' },
              { label: 'Конфиденциальность сайта', path: '/privacy' },
              { label: 'Обращения граждан', path: '/anti-corruption' },
              { label: 'Доступная среда', path: '/accessibility' },
            ].map((item, index) => (
              <a
                key={item.path}
                href={getHref(item.path)}
                onClick={(event) => handleInternalLinkClick(event, item.path, onNavigate)}
                data-animate
                style={getDelay(index)}
              >
                {item.label}
              </a>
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

function PriceTables() {
  return (
    <div className="price-tables">
      {currentPricelist.groups.map((group) => (
        <article className="price-block" key={group.title} data-animate>
          <h3>{group.title}</h3>
          <div className="table-scroll">
            <table>
              <caption className="visually-hidden">{group.title}</caption>
              <thead>
                <tr>
                  {group.withCode ? <th className="col-code" scope="col">Код</th> : null}
                  <th scope="col">Наименование</th>
                  <th className="col-unit" scope="col">Ед. / период</th>
                  <th className="col-price" scope="col">Стоимость</th>
                </tr>
              </thead>
              <tbody>
                {group.rows.map((row, index) => (
                  <tr key={`${row.code ?? ''}-${row.name}-${index}`}>
                    {group.withCode ? <td className="col-code">{row.code}</td> : null}
                    <td>{row.name}</td>
                    <td className="col-unit">{row.unit}</td>
                    <td className="col-price">
                      {formatPrice(row.price)}
                      {row.vat ? <small>в т.ч. НДС {row.vat} ₽</small> : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </article>
      ))}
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
    <div
      className={compact ? 'table-scroll schedule-table schedule-table-compact' : 'table-scroll schedule-table'}
      data-animate={compact ? undefined : ''}
    >
      <table>
        <caption className="visually-hidden">{caption}</caption>
        <thead>
          <tr>
            <th scope="col">Период заезда</th>
            <th className="col-days" scope="col">Дней</th>
            <th scope="col">Категория путёвок</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={row.period}>
              <td>{row.period}</td>
              <td className="col-days">{row.days}</td>
              <td>{row.category}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function LegalPage({ content }: { content: LegalPageContent }) {
  return (
    <>
      <section className="legal-hero">
        <div className="container">
          <span className="eyebrow">{content.eyebrow}</span>
          <h1>{content.title}</h1>
          <p>{content.intro}</p>
        </div>
      </section>
      <section className="section">
        <div className="container legal-body">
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
        <h1>Такой страницы пока нет</h1>
        <p>Вернитесь на главную или выберите нужный раздел в навигации.</p>
        <a
          className="button button-primary"
          href={getHref('/')}
          onClick={(event) => handleInternalLinkClick(event, '/', onNavigate)}
        >
          На главную
        </a>
      </div>
    </section>
  );
}

function PageHero({
  eyebrow,
  title,
  text,
  image,
}: {
  eyebrow: string;
  title: ReactNode;
  text: string;
  image: string;
}) {
  return (
    <section className="page-hero page-hero-cover" style={{ backgroundImage: `url(${image})` }}>
      <div className="container page-hero-layout">
        <div className="page-hero-card">
          <span className="eyebrow">{eyebrow}</span>
          <h1>{title}</h1>
          <p>{text}</p>
          <div className="page-hero-detail" aria-hidden="true">
            <span>Звездный</span>
            <span>санаторно-курортное лечение</span>
            <span>Калужская область</span>
          </div>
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
      {item.meta ? <span>{item.meta}</span> : null}
      <h3>{item.title}</h3>
      <p>{item.text}</p>
    </article>
  );
}

function TreatmentThread({ items }: { items: InfoCard[] }) {
  return (
    <div className="treatment-thread" aria-label="Маршрут санаторного курса">
      <svg className="treatment-thread-line" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <path d="M 23 12 C 72 10 82 23 77 35 C 71 50 29 42 23 58 C 15 79 65 72 77 88" />
      </svg>
      {items.map((item, index) => (
        <article
          className={`treatment-thread-step treatment-thread-step-${index + 1}`}
          key={item.title}
          data-animate
          style={getDelay(index)}
        >
          <div className="treatment-thread-marker" aria-hidden="true">
            {String(index + 1).padStart(2, '0')}
          </div>
          <div className="treatment-thread-copy">
            {item.meta ? <span>{item.meta}</span> : null}
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

function JourneyList({ items }: { items: { title: string; text: string }[] }) {
  return (
    <div className="journey-list">
      {items.map((item, index) => (
        <article key={item.title} data-animate style={{ '--delay': `${index * 80}ms` } as CSSProperties}>
          <span>{String(index + 1).padStart(2, '0')}</span>
          <div>
            <h3>{item.title}</h3>
            <p>{item.text}</p>
          </div>
        </article>
      ))}
    </div>
  );
}

function DocumentFlow({ items }: { items: InfoCard[] }) {
  return (
    <div className="document-flow" aria-label="Порядок подготовки документов">
      {items.map((item, index) => (
        <article key={item.title} data-animate style={getDelay(index)}>
          <span>{String(index + 1).padStart(2, '0')}</span>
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
        <article key={item.title} data-animate style={getDelay(index)}>
          <span>{String(index + 1).padStart(2, '0')}</span>
          <div>
            {item.meta ? <em>{item.meta}</em> : null}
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
      <h2>{title}</h2>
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
          <h2>{group.title}</h2>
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

function ImageBand({ image, title, text }: { image: string; title: string; text: string }) {
  return (
    <section className="image-band">
      <img src={image} alt="" />
      <div className="container image-band-copy" data-animate>
        <h2>{title}</h2>
        <p>{text}</p>
      </div>
    </section>
  );
}

function Footer({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <footer className="footer">
      <div className="container footer-layout">
        <div className="footer-about">
          <strong>ГАУЗ Калужской области "Калужский санаторий "Звездный"</strong>
          <p>Информационный сайт санаторно-курортного учреждения.</p>
        </div>
        <div className="footer-nav" aria-label="Разделы сайта">
          {footerNavigation.map((group) => (
            <nav key={group.title} className="footer-links" aria-label={group.title}>
              <h2>{group.title}</h2>
              {group.paths.map((path) => {
                const route = routes.find((item) => item.path === path);

                if (!route) {
                  return null;
                }

                return (
                  <a
                    key={route.path}
                    href={getHref(route.path)}
                    onClick={(event) => handleInternalLinkClick(event, route.path, onNavigate)}
                  >
                    {route.label}
                  </a>
                );
              })}
            </nav>
          ))}
        </div>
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
    legalPages.map((content) => [content.path, () => <LegalPage content={content} />]),
  ),
};

export default App;
