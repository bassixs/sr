# Справочник по SEO, SSG-индексации, Schema.org и Core Web Vitals `star40.ru`

Документ дополняет скилл `star40-seo` и фиксирует актуальное состояние кодовой базы ветки `feature/star-seo-01` (переход к 15-маршрутному SSG), матрицу маршрутов и структурированных данных. По вопросам тона, медицинских оговорок, запрета ОМС, цен/НДС и открытых вопросов `А1–А8`, `Б1–Б5` применять `star40-content`.

## 1. Семантическая матрица 15 маршрутов и `sitemap.xml`

Все `15` маршрутов определены в `routes` (`src/content.ts`), пререндерятся в статический HTML (`dist/index.html` и 14 каталогов `dist/<route>/index.html`, плюс `dist/404.html`) и перечислены в `public/sitemap.xml` с доменом `https://star40.ru` без хвостового слэша (кроме корня `/`) и с проверяемыми `<lastmod>` (`2026-08-02`, `2026-10-26`, `2026-11-29`). Детальное распределение поисковых кластеров и оптимизированные `title`/`description` см. в `docs/seo/SEMANTIC_CORE.md` и `src/seo.ts`.

| Маршрут | Поисковое намерение | В шапке (`primaryNavPaths`) | `sitemap.xml` (`changefreq` / `priority`) | Ключевая семантика и ограничения |
| --- | --- | --- | --- | --- |
| `/` | Навигационное / обзорное | Да | `monthly` / `1.0` | Санаторий рядом с Калугой, лесной массив, путь гостя, мифы, дети с 4 лет |
| `/about` | Информационное (учреждение) | Да | `monthly` / `0.8` | История, преимущества, инфраструктура, фотогалерея (`SanatoriumGallery`) |
| `/treatment` | Информационное (медицина) | Да | `monthly` / `0.8` | Программы, профили, показания/противопоказания (без ОМС и обещаний излечения) |
| `/procedures` | Информационное (методики) | Да | `monthly` / `0.7` | ЛФК, водолечение, физиотерапия, массаж, правила назначения врачом |
| `/doctors` | Информационное (персонал) | Да | `monthly` / `0.7` | Роли специалистов и порядок приёма (персональные карточки ожидают `Б1`) |
| `/stay` | Информационное (быт) | Да | `monthly` / `0.7` | Распорядок дня, питание, досуг, галерея (детали номеров ожидают `Б2`) |
| `/prepare` | Практическое (чек-лист) | Да | `monthly` / `0.7` | Документы для взрослых/детей, СКК (`072/у`, `076/у`, 2 мес.), вещи (`А7`) |
| `/prices` | Транзакционно-справочное | **Нет** (только футер, кнопки и `/contacts`) | `monthly` / `0.8` | График 2027 (18 заездов), переходный график 2026 (`Europe/Moscow`), прейскурант (63 позиции), ссылки на PDF (`А1–А3`) |
| `/official` | Регуляторное / справочное | **Нет** (только `homeTaskLinks`, футер, `/contacts`) | `monthly` / `0.6` | Лицензия `Л041-01158-40/00355687`, устав, ЕГРЮЛ, администрация, права, PDF/XML (`А4–А5`) |
| `/news` | Событийное | Нет | `weekly` / `0.5` | Архивные записи 2021–2023 гг., обновление ожидает `Б5` |
| `/contacts` | Локальное / навигационное | Да | `monthly` / `0.6` | Телефоны/email текстом, адреса (Андреевское и Корекозево); въезд/часы — `А8` |
| `/privacy` | Правовое | Нет | `yearly` / `0.4` | Информационный сайт без веб-форм и счётчиков (политика ПДн и учёт серверных логов — по `star40-compliance`) |
| `/accessibility` | Правовое / доступность | Нет | `yearly` / `0.4` | Цифровой режим и каркас раздела (физический паспорт ожидает `Б3`) |
| `/quality` | Правовое / НОК | Нет | `yearly` / `0.4` | Каркас независимой оценки качества (материалы ожидают `Б4`) |
| `/anti-corruption` | Правовое / обращения | Нет | `yearly` / `0.4` | Каркас антикоррупционного раздела (документы ожидают `Б4`) |

## 2. Заголовки `H1–H3`, `title`, `description` и `canonical`

- **Единый источник метаданных (`src/seo.ts`):** `routeTitles` и `routeDescriptions` задают уникальные поисковые `<title>` и `<meta name="description">` для каждого из 15 маршрутов (без искусственного перенасыщения ключевыми словами), встраиваются в HTML на этапе SSG (`scripts/prerender.mjs`) и синхронизируются на клиенте в `src/App.tsx`.
- **Канонический URL (`canonical`):** задаётся фиксированно от `SITE_ORIGIN = 'https://star40.ru'` (`https://star40.ru/` для корня, `https://star40.ru<path>` для внутренних страниц, без `window.location.origin`), совпадая с `og:url` и `WebPage.url`. Для `404` удаляются `canonical` и `og:url` и выставляется `<meta name="robots" content="noindex" />`.
- **Иерархия `H1–H3`:** на каждом из 15 маршрутов присутствует ровно один `<h1>`; разделы используют `<h2>`, карточки и таблицы — `<h3>` без пропуска уровней.

## 3. Устранение прежних ограничений SPA (`STAR-SEO-01`)

| Бывшее ограничение SPA | Реализованное решение | Подтверждение |
|---|---|---|
| Client-side meta и пустой `#root` без JS | SSG всех 15 маршрутов (`src/entry-server.tsx`, `scripts/prerender.mjs`), видимость `[data-animate]` через `<noscript>` и `@media (scripting: none)`, `hydrateRoot` с `data-build-date` | Полный HTML без JS; `0` ошибок гидратации даже при смене даты графика `Europe/Moscow` без пересборки |
| HTTP `200` soft-404 | `public/.htaccess` с `ErrorDocument 404 /404.html` и `[R=404,L]` + `noindex` | Реальный HTTP `404` на несуществующих URL |
| `<button>` вместо `<a href>` | Все 6 навигационных групп переведены на `<a href>` с парным CSS | Полная перелинковка без визуальных изменений |
| Краткий JSON-LD | `MedicalOrganization` (два адреса, телефоны, email, лицензия `Л041-01158-40/00355687`, руководитель, направления), `WebSite`, `WebPage` и `BreadcrumbList` | Подтверждённые данные из `src/content.ts` |

## 4. Open Graph, Twitter Cards, Schema.org и `robots.txt`

- **Open Graph и Twitter Cards (`src/seo.ts`, `scripts/prerender.mjs`):** для всех 15 маршрутов генерируются уникальные `og:title`, `og:description`, `og:url`, `twitter:title`, `twitter:description` и `https://star40.ru/og-cover.webp`.
- **Schema.org:** `MedicalOrganization` + `WebSite` + помаршрутный `WebPage` (для 15 валидных маршрутов) + `BreadcrumbList` (для 14 внутренних страниц). Запрещено добавлять неподтверждённые часы работы (`openingHours`), рейтинги (`AggregateRating`) и ОМС.
- **`public/robots.txt`:** открыт для индексации (`Allow: /`, включая `/assets/`, `/media/`, `/docs/`), добавлена директива `Clean-param` для Яндекса и `Sitemap: https://star40.ru/sitemap.xml`.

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
