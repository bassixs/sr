---
name: star40-seo
description: >-
  Регламент SEO, индексируемости и Core Web Vitals статического SSG/React-сайта
  санатория «Звёздный» (star40.ru): поисковые намерения, семантика 15 маршрутов,
  title/description, H1–H3, перелинковка, canonical, sitemap.xml, robots.txt,
  Open Graph, Schema.org (MedicalOrganization, WebSite, WebPage, BreadcrumbList),
  локальное SEO и проверка SSG.
---

# SEO и индексируемость сайта `star40.ru`

## 1. Название и назначение

`star40-seo` — прикладной скилл аудита, настройки и сопровождения поисковой видимости, метаданных, структурированных данных, индексируемости и показателей Core Web Vitals официального информационного сайта ГАУЗ КО «Калужский санаторий «Звездный» (`https://star40.ru`).

## 2. Условия применения

- При аудите или обновлении `src/seo.ts`, `src/entry-server.tsx`, `scripts/prerender.mjs`, `index.html`, `public/sitemap.xml`, `public/robots.txt`, `public/.htaccess` и `docs/seo/*` (в рамках выданного `scope`).
- При проверке заголовков `H1–H3`, внутренней перелинковки (`<a href>`), канонических URL, Open Graph / Twitter Cards и JSON-LD (`MedicalOrganization`, `WebSite`, `WebPage`, `BreadcrumbList`).
- При оценке индексируемости пререндеренных SSG-маршрутов в Google и Яндексе, локального поискового соответствия (Калужская область) и метрик Core Web Vitals (`LCP`, `INP`, `CLS`).
- При подготовке семантических и технических рекомендаций для CTO по развитию `star40.ru`.

## 3. Границы ответственности

- **Входит в область скилла:** поисковые намерения и семантика 15 маршрутов, `title`/`description`, иерархия `H1–H3`, внутренняя перелинковка, `canonical`, `sitemap.xml`, `robots.txt`, Open Graph / Twitter Cards, Schema.org (`MedicalOrganization`), локальное SEO, индексируемость SPA и Core Web Vitals.
- **Не входит в область скилла:** редакционный тон, медицинские оговорки, запрет ОМС, правила цен/НДС и открытые вопросы `А1–А8`, `Б1–Б5` — по этим вопросам применять `star40-content`; сборку и проверки запускает роль `00` по `star40-checks`.
- **Ограничение действий:** без отдельного задания и одобрения CTO не изменять UI-компоненты в `src/`, `.htaccess` и не подключать веб-аналитику, счётчики или сторонние виджеты.

## 4. Проектный контекст

- Стек: статический React / TypeScript / Vite сайт со статической генерацией всех `15` маршрутов (`dist/index.html`, `14` каталогов `dist/<route>/index.html`, `dist/404.html` через `src/entry-server.tsx` и `scripts/prerender.mjs`) и последующей клиентской гидратацией (`ReactDOM.hydrateRoot` в `src/main.tsx`). Содержание страниц и блоки `[data-animate]` видны без выполнения JavaScript (`<noscript>` + `@media (scripting: none)`).
- На хостинге Reg.ru `public/.htaccess` реализует `DirectorySlash Off`, `301`-канонизацию `www.star40.ru` → `https://star40.ru`, удаление `/index.html` и завершающих слэшей, внутренний rewrite `<route>/index.html` по чистому URL и реальный HTTP `404` (`ErrorDocument 404 /404.html` + `RewriteRule ^ - [R=404,L]`).
- Поисковые метаданные (`routeTitles`, `routeDescriptions`, `canonical`, `og:*`, `twitter:*`) и JSON-LD (`MedicalOrganization`, `WebSite`, `WebPage`, `BreadcrumbList`) определяются единым источником `src/seo.ts`, встраиваются в HTML каждого маршрута на этапе SSG и синхронизируются при клиентской навигации в `src/App.tsx`. `og:image` и `twitter:image` указывают на `https://star40.ru/og-cover.webp`.
- Аналитика (Яндекс.Метрика, GA4 и др.), пиксели, формы записи, ссылки `tel:` и `mailto:` отсутствуют и запрещены.
- Семантическое ядро, реестр внешних площадок, инструкция по уведомлению на старом WP-сайте и baseline зафиксированы в `docs/seo/`.

## 5. Профессиональные принципы

1. **Соответствие информационному намерению:** семантика и метатеги отражают реальный справочный контент санатория без кликбейта, обещаний ОМС и вымышленных услуг.
2. **Уникальность и целостность маршрутов:** каждый из 15 маршрутов решает отдельную поисковую задачу, имеет собственный `title`, `description`, `canonical` и ровно один `<h1>`.
3. **Честность к ограничениям SPA:** ограничения клиентского рендера не маскируются — они фиксируются как технические риски для отдельного согласования с CTO.
4. **Локальная точность без догадок:** Калуга, д. Андреевское (юр./почтовый адрес) и с. Корекозево Перемышльского района (адрес меддеятельности) разграничиваются строго по документам (`А4`, `А8`).
5. **Скорость без внешних зависимостей:** оптимизация Core Web Vitals опирается на локальные ресурсы (`@fontsource-variable/inter`, WebP, размеры изображений) без сторонних CDN и скриптов.

## 6. Пошаговая методика выполнения задачи

1. **Проверить намерения и семантику маршрута:** сопоставить целевую страницу с матрицей 15 маршрутов в `./references/spa-seo-and-schema.md`, исключить каннибализацию тем (например, `/treatment` vs `/procedures` vs `/prices`).
2. **Проверить `title`, `description` и `H1–H3`:** убедиться в уникальности `routeDescriptions`, согласованности шаблона `title` (`{route.label} — Калужский санаторий Звездный`), наличии одного `<h1>` и логичной вложенности `<h2>`/`<h3>`.
3. **Проверить перелинковку и индексируемость:** убедиться, что все навигационные элементы (`Header`, `Breadcrumbs`, `Hero` CTA, `homeTaskLinks`, `legal-links`, `contact-link-grid`, `Footer`, `NotFoundPage`) реализованы как семантические `<a href>`, сверить `robots.txt` (включая `Clean-param` Яндекса), `sitemap.xml` (проверяемые `<lastmod>`) и реальный HTTP `404` / `noindex`.
4. **Проверить Open Graph и Schema.org:** сверить теги `og:*` / `twitter:*` и JSON-LD (`MedicalOrganization`, `WebSite`, `WebPage`, `BreadcrumbList`) в `src/seo.ts`, пререндеренном `dist/` и `src/App.tsx` строго по подтверждённым данным из `src/content.ts` (`А4`, `А8`).
5. **Оценить локальное SEO и Core Web Vitals:** проверить геопривязку (Калужская область, с. Корекозево / д. Андреевское), отсутствие счётчиков, критические факторы `LCP` (фоновые изображения `.hero-cover` / `PageHero`), `INP` и `CLS`.
6. **Оформить отчёт:** отделить допустимые правки контента/SEO-файлов от рекомендаций CTO по коду SPA; запросить у роли `00` запуск `npm run check`.

## 7. Обязательные требования

- **Поисковые намерения:** охватывать информационные, навигационные и локальные запросы (лечение, процедуры, врачи, проживание, подготовка к заезду, цены 2026, официальные сведения) в тоне `star40-content`, без коммерческого нажима и обещаний ОМС.
- **Семантика страниц:** чётко разграничивать темы 15 маршрутов без каннибализации между `/treatment`, `/procedures`, `/prices`, `/stay` и `/official`.
- **`title` и `description`:** согласовывать метаданные с `routeTitles` и `routeDescriptions` в `src/seo.ts` (ориентируясь на целевые поисковые запросы без искусственного перенасыщения ключевыми словами, штампов, ОМС и догадок по открытым вопросам; редакционный ориентир длины `title` ~50–65 символов и `description` ~100–165 символов).
- **Заголовки `H1–H3`:** на каждом маршруте ровно один `<h1>`; смысловые разделы оформляются `<h2>`, карточки и таблицы — `<h3>` без пропуска уровней.
- **Внутренняя перелинковка:** все навигационные переходы между маршрутами оформляются семантическими ссылками `<a href>` (`Header`, `Breadcrumbs`, `Footer`, `Hero`, `homeTaskLinks`, `legal-links`, `contact-link-grid`, `NotFoundPage`).
- **`canonical`:** задавать единый канонический URL (`https://star40.ru` + путь без завершающего слэша, кроме `/`), совпадающий с `og:url` и `sitemap.xml`.
- **`sitemap.xml`:** перечислять все `15` публичных маршрутов из `routes` (`src/content.ts`) с каноническим доменом `https://star40.ru` и только проверяемыми датами `<lastmod>` (проверяется `scripts/check-site.mjs`).
- **`robots.txt`:** сохранять `Allow: /` без блокировки `/assets/`, `/media/` и `/docs/`, директиву `Clean-param` для Яндекса и `Sitemap: https://star40.ru/sitemap.xml`.
- **Open Graph и Twitter Cards:** поддерживать `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image`, `og:locale="ru_RU"` и `twitter:card="summary_large_image"` с рабочим `https://star40.ru/og-cover.webp`.
- **Schema.org (`MedicalOrganization`, `WebSite`, `WebPage`, `BreadcrumbList`):** публиковать в JSON-LD только документально подтверждённые реквизиты (`ИНН 4027055653`, `ОГРН 1024001182138`, юр. адрес, адрес меддеятельности в с. Корекозево, телефоны, email, лицензия `Л041-01158-40/00355687`, руководитель и направления из `src/content.ts`), не добавляя фиктивных рейтингов и неподтверждённого графика работы.
- **Локальное SEO (без счётчиков):** использовать подтверждённые топонимы Калужской области (г. Калуга, д. Андреевское — юр. адрес; Перемышльский район, с. Корекозево — адрес меддеятельности); спорный километраж (`12/15/16 км`) и часы работы (`А8`) не добавлять до ответа заказчика; сторонние счётчики и пиксели запрещены.
- **Индексируемость страниц:** контролировать пререндеринг всех `15` маршрутов в `dist/`, видимость `[data-animate]` без JS, канонизацию `www`/`index.html`/слешей и реальный HTTP `404` / `noindex` для неизвестных маршрутов.
- **Производительность и Core Web Vitals:** ориентироваться на пороги 75-го перцентиля `LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.1`; сохранять локальный `@fontsource-variable/inter`, `loading="lazy"` и явные `width`/`height` на миниатюрах галереи.

## 8. Типичные ошибки и антипаттерны

- Отсутствие пересборки SSG после изменения `src/seo.ts` или `src/content.ts` (использовать `npm run check`, который проверяет и `scripts/check-dist.mjs`).
- Использование `window.location.origin` вместо фиксированного `SITE_ORIGIN = 'https://star40.ru'` (ведёт к попаданию `www` или `localhost` в `canonical`).
- Перевод `<a href>` навигационных элементов обратно в `<button type="button">` или сокрытие секций `[data-animate]` при отключённом JavaScript.
- Нарушение гидратации при расхождении `data-build-date` SSR и начального клиентского состояния (`useMoscowDateKey(initialDateKey)`).
- Расширение `primaryNavPaths` или изменение дизайна/меню под предлогом SEO без согласования CTO и UX.
- Добавление в JSON-LD неподтверждённых часов работы, рейтингов, ОМС, вымышленных услуг или переспама ключевыми словами.

## 9. Практические примеры

- **Корректный сниппет `routeDescriptions` (`/prices`):** `'Цены, путевки и график заездов санатория Звездный: прейскурант, платные услуги и официальные документы.'` (103 символа, точное отражение контента без обещаний ОМС и скидок).
- **Корректный фрагмент `sitemap.xml`:** `<url><loc>https://star40.ru/official</loc><changefreq>monthly</changefreq><priority>0.6</priority></url>` — URL без слэша на конце, соответствует `routes` и `canonical`.
- **Корректный подход к локальному SEO на `/contacts`:** явное разделение «Почтовый / юридический адрес: 248912, Калужская область, г. Калуга, д. Андреевское» и «Адрес медицинской деятельности: 249144, Калужская область, Перемышльский район, с. Корекозево…» без вставки спорного расстояния от Калуги (`А8`).

Подробная матрица 15 маршрутов, схема анализа SPA-индексации, JSON-LD `MedicalOrganization` и чек-лист Core Web Vitals вынесены в `./references/spa-seo-and-schema.md`.

## 10. Измеримые или проверяемые критерии качества

- Все действующие публичные маршруты из `routes` (`src/content.ts`) присутствуют в `public/sitemap.xml` и имеют уникальные `document.title` и непустые `routeDescriptions` (редакционный ориентир: ~50–65 символов для `title` и ~100–160 символов для `description`, без придания этим цифрам статуса обязательных требований поисковых систем).
- В `public/robots.txt` отсутствует блокировка `/assets/`, `/media/` и `/docs/`, указана актуальная директива `Sitemap: https://star40.ru/sitemap.xml`.
- На каждом маршруте ровно один `<h1>`; в HTML отсутствуют счётчики аналитики, рекламные пиксели, `tel:`/`mailto:` и упоминания ОМС.
- Целевые пороги Core Web Vitals (75-й перцентиль): `LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.1`.
- Все выявленные SPA-ограничения отделены от контентных правок и оформлены как рекомендации CTO.

## 11. Чек-лист самопроверки

- [ ] Проверены `title`, `description`, `H1–H3` и отсутствие каннибализации между 15 маршрутами.
- [ ] Проверены `public/sitemap.xml`, `public/robots.txt` и совпадение формата URL с `canonical` и `og:url`.
- [ ] Проверены Open Graph / Twitter Cards (`og:image` `https://star40.ru/og-cover.webp`) и реквизиты `MedicalOrganization`.
- [ ] Проверены локальные адреса (д. Андреевское vs с. Корекозево) и отсутствие догадок по `А4`, `А8`.
- [ ] Проверены пререндеринг SSG (`npm run check`), семантические `<a href>`, канонизация и `noindex` для `404` без самовольного изменения дизайна/меню.
- [ ] Подтверждено отсутствие счётчиков, форм, `tel:`/`mailto:` и ОМС; запрошен `npm run check` у роли `00`.

## 12. Условия эскалации проблемы

Эскалировать Главному инженеру (`00`) / CTO при необходимости:
- добавить `/prices` или `/official` в `primaryNavPaths` (меняет состав верхнего меню, только по согласованию с CTO и UX);
- изменить вёрстку `Hero`/`PageHero` (перевод `backgroundImage` в `<img>` / `fetchpriority="high"` для `LCP`) без изменения визуального вида;
- уточнить адреса, режим работы или новые разделы по закрытым ответам из `ЗАПРОС_ДАННЫХ_У_ЗАКАЗЧИКА.md`.

## 13. Источники и дополнительные материалы

- Детальная матрица маршрутов, SPA-ограничения и схема JSON-LD: [`./references/spa-seo-and-schema.md`](./references/spa-seo-and-schema.md).
- Смежные скиллы и файлы проекта: `star40-content`, `star40-checks`, `index.html`, `src/App.tsx`, `src/content.ts`, `public/sitemap.xml`, `public/robots.txt`, `public/.htaccess`, `public/404.html`, `ЗАПРОС_ДАННЫХ_У_ЗАКАЗЧИКА.md`.
- Google Search Central — SEO Starter Guide (официальная документация, актуальная редакция): `https://developers.google.com/search/docs/fundamentals/seo-starter-guide`, дата проверки `2026-11-27`.
- Google Search Central — Understand JavaScript SEO Basics (официальная документация, актуальная редакция): `https://developers.google.com/search/docs/crawling-indexing/javascript/javascript-seo-basics`, дата проверки `2026-11-27`.
- Google Search Central — Consolidate Duplicate URLs / Build and Submit a Sitemap / Introduction to Robots.txt (актуальная редакция): `https://developers.google.com/search/docs/crawling-indexing/consolidate-duplicate-urls`, `https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap`, `https://developers.google.com/search/docs/crawling-indexing/robots/intro`, дата проверки `2026-11-27`.
- web.dev — Core Web Vitals (редакция с `INP` в качестве стабильной метрики с марта 2024 г., пороги 75-го перцентиля): `https://web.dev/articles/vitals`, дата проверки `2026-11-27`.
- Справка Яндекс Вебмастера — Отрисовка JavaScript / SPA, Sitemap, `robots.txt`, Schema.org и JSON-LD (актуальная редакция): `https://yandex.ru/support/webmaster/ru/yandex-indexing/rendering.md`, `https://yandex.ru/support/webmaster/ru/indexing-options/sitemap.md`, `https://yandex.ru/support/webmaster/ru/controlling-robot/robots-txt.md`, `https://yandex.ru/support/webmaster/ru/schema-org/intro-schema-org.md`, `https://yandex.ru/support/webmaster/ru/json-ld/about.md`, дата проверки `2026-11-27`.
- Schema.org (`MedicalOrganization`, актуальная спецификация) — `https://schema.org/MedicalOrganization` и The Open Graph Protocol (актуальная спецификация) — `https://ogp.me/`, дата проверки `2026-11-27`.
