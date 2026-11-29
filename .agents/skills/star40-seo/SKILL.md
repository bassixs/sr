---
name: star40-seo
description: >-
  Регламент SEO, индексируемости и Core Web Vitals статического React SPA
  санатория «Звёздный» (star40.ru): поисковые намерения, семантика 15 маршрутов,
  title/description, H1–H3, перелинковка, canonical, sitemap.xml, robots.txt,
  Open Graph, Schema.org MedicalOrganization, локальное SEO и ограничения SPA.
---

# SEO и индексируемость сайта `star40.ru`

## 1. Название и назначение

`star40-seo` — прикладной скилл аудита, настройки и сопровождения поисковой видимости, метаданных, структурированных данных, индексируемости и показателей Core Web Vitals официального информационного сайта ГАУЗ КО «Калужский санаторий «Звездный» (`https://star40.ru`).

## 2. Условия применения

- При аудите или обновлении `index.html`, `public/sitemap.xml`, `public/robots.txt` и `routeDescriptions` в `src/App.tsx` (в рамках выданного `scope`).
- При проверке заголовков `H1–H3`, внутренней перелинковки, канонических URL, Open Graph / Twitter Cards и JSON-LD `MedicalOrganization`.
- При оценке индексируемости SPA-маршрутов в Google и Яндексе, локального поискового соответствия (Калужская область) и метрик Core Web Vitals (`LCP`, `INP`, `CLS`).
- При подготовке технических рекомендаций для CTO по ограничениям клиентского React SPA.

## 3. Границы ответственности

- **Входит в область скилла:** поисковые намерения и семантика 15 маршрутов, `title`/`description`, иерархия `H1–H3`, внутренняя перелинковка, `canonical`, `sitemap.xml`, `robots.txt`, Open Graph / Twitter Cards, Schema.org (`MedicalOrganization`), локальное SEO, индексируемость SPA и Core Web Vitals.
- **Не входит в область скилла:** редакционный тон, медицинские оговорки, запрет ОМС, правила цен/НДС и открытые вопросы `А1–А8`, `Б1–Б5` — по этим вопросам применять `star40-content`; сборку и проверки запускает роль `00` по `star40-checks`.
- **Ограничение действий:** без отдельного задания и одобрения CTO не изменять UI-компоненты в `src/`, `.htaccess` и не подключать веб-аналитику, счётчики или сторонние виджеты.

## 4. Проектный контекст

- Стек: статический React / TypeScript / Vite SPA с маршрутизацией на History API (`pushState`), на момент сверки включает `15` маршрутов в `routes` (`src/content.ts`) и `NotFoundPage` (`src/App.tsx`), плюс `public/404.html`. Количественные параметры архитектуры и контента являются срезом репозитория и обновляются в скилле при согласованных изменениях сайта, не выступая неизменяемыми требованиями.
- На хостинге Reg.ru `public/.htaccess` перенаправляет несуществующие пути на `index.html` (`RewriteRule ^ index.html [L]`).
- Поисковые метаданные в `index.html` статичны (описывают корень `/`), а при клиентском рендере в `src/App.tsx` (`useEffect`) перезаписываются `document.title`, `meta[name="description"]`, `og:title`, `og:description`, `og:url`, `twitter:title`, `twitter:description` и `<link rel="canonical">`. `og:image` и `twitter:image` всегда указывают на `https://star40.ru/og-cover.webp`.
- Аналитика (Яндекс.Метрика, GA4 и др.), пиксели, формы записи, ссылки `tel:` и `mailto:` отсутствуют и запрещены.

## 5. Профессиональные принципы

1. **Соответствие информационному намерению:** семантика и метатеги отражают реальный справочный контент санатория без кликбейта, обещаний ОМС и вымышленных услуг.
2. **Уникальность и целостность маршрутов:** каждый из 15 маршрутов решает отдельную поисковую задачу, имеет собственный `title`, `description`, `canonical` и ровно один `<h1>`.
3. **Честность к ограничениям SPA:** ограничения клиентского рендера не маскируются — они фиксируются как технические риски для отдельного согласования с CTO.
4. **Локальная точность без догадок:** Калуга, д. Андреевское (юр./почтовый адрес) и с. Корекозево Перемышльского района (адрес меддеятельности) разграничиваются строго по документам (`А4`, `А8`).
5. **Скорость без внешних зависимостей:** оптимизация Core Web Vitals опирается на локальные ресурсы (`@fontsource-variable/inter`, WebP, размеры изображений) без сторонних CDN и скриптов.

## 6. Пошаговая методика выполнения задачи

1. **Проверить намерения и семантику маршрута:** сопоставить целевую страницу с матрицей 15 маршрутов в `./references/spa-seo-and-schema.md`, исключить каннибализацию тем (например, `/treatment` vs `/procedures` vs `/prices`).
2. **Проверить `title`, `description` и `H1–H3`:** убедиться в уникальности `routeDescriptions`, согласованности шаблона `title` (`{route.label} — Калужский санаторий Звездный`), наличии одного `<h1>` и логичной вложенности `<h2>`/`<h3>`.
3. **Проверить перелинковку и индексируемость:** отличить реальные `<a href>` (`Header`, `Breadcrumbs`, `Footer`) от `<button>`-переходов (`homeTaskLinks`, Hero CTA, `legal-links`, `contact-link-grid`), сверить `robots.txt`, `sitemap.xml` и обработку 404.
4. **Проверить Open Graph и Schema.org:** сверить теги `og:*` / `twitter:*` в `index.html` и динамику в `src/App.tsx`, проверить поля `MedicalOrganization` на соответствие `public/docs/` и открытым вопросам `А4`, `А8`.
5. **Оценить локальное SEO и Core Web Vitals:** проверить геопривязку (Калужская область, с. Корекозево / д. Андреевское), отсутствие счётчиков, критические факторы `LCP` (фоновые изображения `.hero-cover` / `PageHero`), `INP` и `CLS`.
6. **Оформить отчёт:** отделить допустимые правки контента/SEO-файлов от рекомендаций CTO по коду SPA; запросить у роли `00` запуск `npm run check`.

## 7. Обязательные требования

- **Поисковые намерения:** охватывать информационные, навигационные и локальные запросы (лечение, процедуры, врачи, проживание, подготовка к заезду, цены 2026, официальные сведения) в тоне `star40-content`, без коммерческого нажима и обещаний ОМС.
- **Семантика страниц:** чётко разграничивать темы 15 маршрутов без каннибализации между `/treatment`, `/procedures`, `/prices`, `/stay` и `/official`.
- **`title` и `description`:** согласовывать `document.title` с шаблоном `{route.label} — Калужский санаторий Звездный` (редакционный ориентир длины `title` ~50–65 символов); тексты `routeDescriptions` оформлять конкретно, без штампов и ОМС (единый редакционный ориентир длины ~100–160 символов для читаемости сниппета — это рекомендация редакции, а не жёсткое требование поисковых систем).
- **Заголовки `H1–H3`:** на каждом маршруте ровно один `<h1>`; смысловые разделы оформляются `<h2>`, карточки и таблицы — `<h3>` без пропуска уровней.
- **Внутренняя перелинковка:** сохранять связность через `<a href>` в `Header`, `Breadcrumbs` и `Footer`, отслеживать доступность `/prices` и `/official` с основных сценариев.
- **`canonical`:** задавать единый канонический URL (`https://star40.ru` + путь без завершающего слэша, кроме `/`), совпадающий с `og:url` и `sitemap.xml`.
- **`sitemap.xml`:** перечислять все `15` публичных маршрутов из `routes` (`src/content.ts`) с каноническим доменом `https://star40.ru` (проверяется `scripts/check-site.mjs`).
- **`robots.txt`:** сохранять `Allow: /` без блокировки `/assets/`, `/media/` и `/docs/` (чтобы роботы могли рендерить SPA) и директиву `Sitemap: https://star40.ru/sitemap.xml`.
- **Open Graph и Twitter Cards:** поддерживать `og:type`, `og:site_name`, `og:title`, `og:description`, `og:url`, `og:image`, `og:locale="ru_RU"` и `twitter:card="summary_large_image"` с рабочим `https://star40.ru/og-cover.webp`.
- **Schema.org (`MedicalOrganization`):** публиковать в JSON-LD только документально подтверждённые реквизиты (`ИНН 4027055653`, `ОГРН 1024001182138`, юр. адрес), не добавляя фиктивных рейтингов и неподтверждённого графика.
- **Локальное SEO (без счётчиков):** использовать подтверждённые топонимы Калужской области (г. Калуга, д. Андреевское — юр. адрес; Перемышльский район, с. Корекозево — адрес меддеятельности); спорный километраж (`12/15/16 км`) и часы работы (`А8`) не добавлять до ответа заказчика; сторонние счётчики и пиксели запрещены.
- **Индексируемость страниц:** не препятствовать выполнению клиентского JS поисковыми ботами Google и Яндекса; контролировать риски `soft-404` и клиентских метатегов.
- **Производительность и Core Web Vitals:** ориентироваться на пороги 75-го перцентиля `LCP <= 2.5 s`, `INP <= 200 ms`, `CLS <= 0.1`; сохранять локальный `@fontsource-variable/inter`, `loading="lazy"` и явные `width`/`height` на миниатюрах галереи.

## 8. Типичные ошибки и антипаттерны

- **Ограничение SPA № 1 (client-side meta и `canonical`):** при прямом HTTP-запросе любого маршрута сервер отдаёт один и тот же `index.html` с `title`/`description`/`canonical` главной страницы. Роботы и превью мессенджеров, не выполняющие JS, видят только корневые метаданные.
- **Ограничение SPA № 2 (риск soft-404):** `public/.htaccess` переписывает несуществующие пути на `index.html` со статусом HTTP `200`, а клиентский `NotFoundPage` не выставляет `<meta name="robots" content="noindex">` (в отличие от `public/404.html`).
- **Ограничение SPA № 3 (`<button>` вместо `<a href>`):** в `homeTaskLinks` на `/`, кнопках `Hero`, `legal-links` на `/official` и `contact-link-grid` на `/contacts` используются `<button type="button" onClick={...}>`. Краулеры не переходят по таким элементам как по ссылкам внутренней перелинковки.
- **Ограничение SPA № 4 (навигация и меню):** разделы `/prices` и `/official` отсутствуют в верхнем меню `primaryNavPaths`, что снижает их внутренний ссылочный вес до уровня футера и боковых блоков.
- **Ограничение Schema.org (`MedicalOrganization`):** статический JSON-LD в `index.html` содержит только юридический адрес (`д. Андреевское`), без адреса медицинской деятельности (`с. Корекозево`), площадки `– ДОЛ` и телефонов (`А4`, `А8`).
- **Ограничения CWV в текущей вёрстке:** фоновые изображения в `.hero-cover` (`photo/1.webp`) и `PageHero` заданы через inline `backgroundImage` (позднее обнаружение ресурса для `LCP` без `<img>`/`<link rel="preload">`); `AnimatedStat` анимирует числовой текст в DOM (проверять стабильность ширины против `CLS`).
- **Рекомендуемые улучшения (только по отдельному решению CTO):** переход на пререндеринг/SSG для 15 маршрутов, замена навигационных `<button>` на `<a href>`, настройка серверного 404 или `noindex` для неизвестных маршрутов, расширение JSON-LD после закрытия `А4`/`А8`.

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
- [ ] Зафиксированы SPA-ограничения (`<button>`, client-side meta, soft-404, `.hero-cover` `backgroundImage`) без самовольного вмешательства в `src/` и `.htaccess`.
- [ ] Подтверждено отсутствие счётчиков, форм, `tel:`/`mailto:` и ОМС; запрошен `npm run check` у роли `00`.

## 12. Условия эскалации проблемы

Эскалировать Главному инженеру (`00`) / CTO при необходимости:
- внедрить пререндеринг/SSG, серверную отдачу HTTP `404` или динамический `noindex` в `NotFoundPage`;
- заменить навигационные `<button>` на `<a href>` в `src/App.tsx` или добавить `/prices` и `/official` в `primaryNavPaths`;
- изменить вёрстку `Hero`/`PageHero` (перевод `backgroundImage` в `<img>` / `fetchpriority="high"` для `LCP`) или обновить JSON-LD в `index.html`;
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
