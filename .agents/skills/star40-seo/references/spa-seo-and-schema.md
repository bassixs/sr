# Справочник по SEO, SPA-индексации, Schema.org и Core Web Vitals `star40.ru`

Документ дополняет скилл `star40-seo` и фиксирует наблюдаемое состояние кодовой базы, матрицу 15 маршрутов, ограничения статического React SPA и целевые ориентиры без внесения самовольных изменений в код. По вопросам тона, медицинских оговорок, запрета ОМС, цен/НДС и открытых вопросов `А1–А8`, `Б1–Б5` применять `star40-content`. Дата сверки с репозиторием: `2026-11-27`.

## 1. Семантическая матрица 15 маршрутов и `sitemap.xml`

Все `15` маршрутов определены в `routes` (`src/content.ts`) и перечислены в `public/sitemap.xml` с доменом `https://star40.ru` без хвостового слэша (кроме корня `/`). В верхнее меню `primaryNavPaths` (`src/App.tsx`) входят `8` маршрутов; остальные `7` доступны через футер (`footerNavigation`), `homeTaskLinks` (`/`) и быстрые ссылки (`/contacts`, `/official`).

| Маршрут | Поисковое намерение | В шапке (`primaryNavPaths`) | `sitemap.xml` (`changefreq` / `priority`) | Ключевая семантика и ограничения |
| --- | --- | --- | --- | --- |
| `/` | Навигационное / обзорное | Да | `monthly` / `1.0` | Санаторий рядом с Калугой, лесной массив, путь гостя, мифы, дети с 4 лет |
| `/about` | Информационное (учреждение) | Да | `monthly` / `0.8` | История, преимущества, инфраструктура, фотогалерея (`SanatoriumGallery`) |
| `/treatment` | Информационное (медицина) | Да | `monthly` / `0.8` | Программы, профили, показания/противопоказания (без ОМС и обещаний излечения) |
| `/procedures` | Информационное (методики) | Да | `monthly` / `0.7` | ЛФК, водолечение, физиотерапия, массаж, правила назначения врачом |
| `/doctors` | Информационное (персонал) | Да | `monthly` / `0.7` | Роли специалистов и порядок приёма (персональные карточки ожидают `Б1`) |
| `/stay` | Информационное (быт) | Да | `monthly` / `0.7` | Распорядок дня, питание, досуг, галерея (детали номеров ожидают `Б2`) |
| `/prepare` | Практическое (чек-лист) | Да | `monthly` / `0.7` | Документы для взрослых/детей, СКК (`072/у`, `076/у`, 2 мес.), вещи (`А7`) |
| `/prices` | Транзакционно-справочное | **Нет** (только футер, кнопки и `/contacts`) | `monthly` / `0.7` | График 2026 (18 заездов), прейскурант (63 позиции), ссылки на PDF (`А1–А3`) |
| `/official` | Регуляторное / справочное | **Нет** (только `homeTaskLinks`, футер, `/contacts`) | `monthly` / `0.6` | Лицензия `Л041-01158-40/00355687`, устав, ЕГРЮЛ, администрация, права, PDF/XML (`А4–А5`) |
| `/news` | Событийное | Нет | `weekly` / `0.5` | Архивные записи 2021–2023 гг., обновление ожидает `Б5` |
| `/contacts` | Локальное / навигационное | Да | `monthly` / `0.6` | Телефоны/email текстом, адреса (Андреевское и Корекозево); въезд/часы — `А8` |
| `/privacy` | Правовое | Нет | `yearly` / `0.4` | Информационный сайт без веб-форм и счётчиков (политика ПДн и учёт серверных логов — по `star40-compliance`) |
| `/accessibility` | Правовое / доступность | Нет | `yearly` / `0.4` | Цифровой режим и каркас раздела (физический паспорт ожидает `Б3`) |
| `/quality` | Правовое / НОК | Нет | `yearly` / `0.4` | Каркас независимой оценки качества (материалы ожидают `Б4`) |
| `/anti-corruption` | Правовое / обращения | Нет | `yearly` / `0.4` | Каркас антикоррупционного раздела (документы ожидают `Б4`) |

## 2. Заголовки `H1–H3`, `title`, `description` и `canonical`

- **Шаблон `document.title` (`src/App.tsx`):**
  - для `/`: `Калужский санаторий Звездный — официальный информационный сайт`;
  - для внутренних страниц: `${route.label} — Калужский санаторий Звездный`;
  - для `NotFoundPage`: `document.title` берётся по `getRouteDescription` / базовому заголовку, так как `route` не найден.
- **Метаописание (`meta[name="description"]`):** задаётся статически для `/` в `index.html` и динамически из `routeDescriptions` в `src/App.tsx` (для правовых страниц используется `page.intro` из `legalPages`). Единый редакционный ориентир для сниппетов: ~50–65 символов для `title` и **~100–160 символов** для `description` (чёткий перечень сущностей страницы без штампов и ОМС). Эти диапазоны являются **редакционным ориентиром** для компактного сниппета, а **не обязательным требованием** Google или Яндекса (поисковые системы не ограничивают длину жёстким порогом и могут формировать сниппет из контента страницы).
- **Иерархия `H1–H3`:**
  - на каждом из 15 маршрутов присутствует ровно один `<h1>` (в `.hero-copy`, `PageHero` или `.legal-hero`);
  - смысловые разделы (`SectionIntro`, `Checklist`, `GroupedChecklist`, `ProcedureGroup`, `LegalPage`, `Footer`) используют `<h2>`, карточки (`InfoTile`, `PriceTables`, `DetailGroupGrid`, `NewsPage`) — `<h3>`. При правке компонентов не допускать появления второго `<h1>` или скачков `<h1>` → `<h4>`.
- **Канонический URL (`canonical`):** задаётся статически `<link rel="canonical" href="https://star40.ru/" />` в `index.html` и перезаписывается через `setCanonical(canonicalUrl)` в `useEffect`.

## 3. Технические ограничения статического React SPA (наблюдения для CTO)

Приведённые пункты зафиксированы по состоянию кода и конфигураций. Их устранение **не входит** в контентные задачи роли `20` и требует отдельного согласованного решения CTO:

| Наблюдаемое ограничение | Где в репозитории | Влияние на поиск и предпросмотр | Рекомендация на согласование CTO |
| --- | --- | --- | --- |
| **Client-side meta и `canonical`** | `index.html`, `useEffect` в `src/App.tsx` | Боты и парсеры соцсетей, не исполняющие JS, получают для всех URL `title`, `description`, `og:*` и `canonical` главной страницы (`/`) | Оценить статический пререндеринг (SSG) 15 маршрутов при сборке |
| **HTTP 200 soft-404 на неизвестных URL** | `public/.htaccess` (`RewriteRule ^ index.html [L]`), `NotFoundPage` в `src/App.tsx` | Любой несуществующий URL отдаёт код `200 OK` с оболочкой SPA; в `NotFoundPage` не добавляется `<meta name="robots" content="noindex" />` (в отличие от `public/404.html`) | Для неизвестных маршрутов выставлять `noindex` на клиенте или отдавать реальный HTTP `404` / `public/404.html` на уровне веб-сервера |
| **Перелинковка через `<button>`** | `src/App.tsx`: `homeTaskLinks` на `/`, кнопки в `Hero`, `legal-links` на `/official`, `contact-link-grid` на `/contacts` | Элементы `<button type="button" onClick={...}>` не имеют атрибута `href` и не распознаются поисковыми роботами как внутренние ссылки | Заменить навигационные кнопки на `<a href={getHref(...)}>` с `preventDefault()` по аналогии с `NavLink` и `Footer` |
| **Скрытие ключевых разделов из шапки** | `primaryNavPaths` в `src/App.tsx` | `/prices` и `/official` отсутствуют в основном меню `Header`, из-за чего уменьшается их заметность и ссылочный вес | Рассмотреть включение `/prices` и `/official` в `primaryNavPaths` (совместно с `star40-ux`) |
| **Неполный статический JSON-LD** | `index.html` | `MedicalOrganization` содержит только юр. адрес (`д. Андреевское`) и не включает адрес меддеятельности (`с. Корекозево`), площадку `– ДОЛ` и телефоны | Расширить JSON-LD после закрытия вопросов `А4` и `А8` и одобрения CTO |
| **Единый `og:image` для всех страниц** | `index.html`, `src/App.tsx` | В `useEffect` не обновляются `og:image` и `twitter:image` — везде отдаётся `https://star40.ru/og-cover.webp` | Допустимо как базовый вариант; при появлении пререндеринга можно дифференцировать по разделам |

## 4. Open Graph, Twitter Cards, Schema.org и `robots.txt`

- **Open Graph и Twitter Cards (`index.html`):**
  - статические поля: `og:type="website"`, `og:site_name`, `og:locale="ru_RU"`, `og:image="https://star40.ru/og-cover.webp"`, `twitter:card="summary_large_image"`, `twitter:image="https://star40.ru/og-cover.webp"`;
  - обновляемые в `src/App.tsx`: `og:title`, `og:description`, `og:url`, `twitter:title`, `twitter:description`.
- **Schema.org (`MedicalOrganization` в `index.html`):**
  - текущие подтверждённые свойства: `@type: "MedicalOrganization"`, `name`, `alternateName`, `url: "https://star40.ru/"`, `logo: "https://star40.ru/brand-emblem.png"`, `image: "https://star40.ru/og-cover.webp"`, `address` (`248912`, `Калужская область`, `Калуга`, `д. Андреевское`, `RU`), `taxID: "4027055653"`, `identifier` (ОГРН `1024001182138`);
  - запрещено добавлять в JSON-LD неподтверждённые часы работы (`openingHours`), фиктивный рейтинг (`AggregateRating`), `priceRange` с догадками и ОМС.
- **`public/robots.txt`:** содержит `User-agent: *`, `Allow: /`, `Sitemap: https://star40.ru/sitemap.xml`. Запрещено закрывать от краулеров `/assets/`, `/media/` и `/docs/`, иначе Google и Яндекс не смогут корректно отрисовать React SPA.

## 5. Локальное SEO и Core Web Vitals

- **Локальное продвижение (без счётчиков и виджетов):**
  - опора на официальные географические привязки: `Калужская область`, `г. Калуга, д. Андреевское` (юридический и почтовый адрес) и `Перемышльский район, с. Корекозево` (адрес осуществления медицинской деятельности санатория, плюс близлежащие топонимы `Ока`, `озеро Вырка`);
  - запрещено добавлять Яндекс.Метрику, Google Analytics, пиксели, онлайн-карты со сторонними трекерами без отдельного согласования и вносить спорный километраж (`12/15/16 км` по вопросу `А8`).
- **Целевые пороги Core Web Vitals (75-й перцентиль по web.dev):**
  - `LCP` (Largest Contentful Paint): `<= 2.5 s`;
  - `INP` (Interaction to Next Paint, заменил `FID` в марте 2024 г.): `<= 200 ms`;
  - `CLS` (Cumulative Layout Shift): `<= 0.1`.
- **Факторы CWV в текущем коде `star40.ru`:**
  - *Риск для `LCP`:* главный баннер `.hero-cover` (`photo/1.webp`) и `PageHero` на внутренних страницах выводят фото через inline CSS `style={{ backgroundImage: ... }}`, а не через `<img>` с `fetchpriority="high"` или `<link rel="preload">` — браузер обнаруживает изображение позже, после разбора JS/рендера;
  - *Плюсы для `CLS` и `LCP`:* шрифт `@fontsource-variable/inter` поставляется локально в бандле (нет задержек и сдвигов от внешних CDN-шрифтов), а миниатюры в `SanatoriumGallery` задают `width={image.width}` и `height={image.height}` с `loading="lazy"`;
  - *Фактор `CLS`/`INP` для контроля:* компонент `AnimatedStat` перерисовывает цифры от `0` до целевого значения в DOM при попадании в область видимости (проверять отсутствие сдвига ширины контейнера), а `Page` загружается единым бандлом без тяжёлых сторонних библиотек.

## 6. Реестр проверенных внешних источников

| Источник | URL | Редакция / статус | Дата проверки |
| --- | --- | --- | --- |
| Google Search Central — SEO Starter Guide | `https://developers.google.com/search/docs/fundamentals/seo-starter-guide` | Официальная документация, актуальная редакция | `2026-11-27` |
| Google Search Central — Understand JavaScript SEO Basics | `https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics` | Официальная документация, актуальная редакция | `2026-11-27` |
| Google Search Central — Consolidate Duplicate URLs | `https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls` | Официальная документация, актуальная редакция | `2026-11-27` |
| Google Search Central — Build and Submit a Sitemap | `https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap` | Официальная документация, актуальная редакция | `2026-11-27` |
| Google Search Central — Introduction to Robots.txt | `https://developers.google.com/search/docs/crawling-indexing/robots/intro` | Официальная документация, актуальная редакция | `2026-11-27` |
| web.dev — Core Web Vitals | `https://web.dev/articles/vitals` | Редакция с INP (март 2024 г., замена FID), 75-й перцентиль | `2026-11-27` |
| Яндекс Вебмастер — Отрисовка JavaScript / SPA | `https://yandex.ru/support/webmaster/ru/yandex-indexing/rendering.md` | Справка Яндекса, актуальная редакция | `2026-11-27` |
| Яндекс Вебмастер — Использование файла Sitemap | `https://yandex.ru/support/webmaster/ru/indexing-options/sitemap.md` | Справка Яндекса, актуальная редакция | `2026-11-27` |
| Яндекс Вебмастер — Использование robots.txt | `https://yandex.ru/support/webmaster/ru/controlling-robot/robots-txt.md` | Справка Яндекса, актуальная редакция | `2026-11-27` |
| Яндекс Вебмастер — Schema.org и JSON-LD | `https://yandex.ru/support/webmaster/ru/schema-org/intro-schema-org.md`, `https://yandex.ru/support/webmaster/ru/json-ld/about.md` | Справка Яндекса, актуальная редакция | `2026-11-27` |
| Schema.org — MedicalOrganization | `https://schema.org/MedicalOrganization` | Спецификация Schema.org, актуальная редакция | `2026-11-27` |
| The Open Graph Protocol | `https://ogp.me/` | Спецификация OGP, актуальная редакция | `2026-11-27` |
