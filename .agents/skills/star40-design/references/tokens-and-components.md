# Справочник дизайн-токенов и компонентов `star40.ru`

Источник фактов: `src/styles.css`, `src/App.tsx`, `src/gallery.tsx`, `src/main.tsx`. Данные отражают состояние кода на момент аудита; изменение значений токенов допускается только по отдельному решению CTO.

## 1. CSS-токены `:root` и режим `.accessible-mode`

| Токен | Значение `:root` | Переопределение `.accessible-mode` | Назначение в интерфейсе | Наблюдения и риски |
| --- | --- | --- | --- | --- |
| `--bg` | `#f7f8f5` | `#ffffff` | Базовый фон документа (`body`) | В обычном режиме вверху `body` накладывается градиент `#fbfcf8 -> #f7f8f5` |
| `--surface` | `#ffffff` | не переопределён | Карточки, панели, таблицы, кнопки | Чистый белый фон с контрастной границей `--line` |
| `--surface-soft` | `#eef4ee` | `#f3f3f3` | Мягкие секции `.section-muted`, шапки таблиц, бейджи | В обычном режиме `--muted` на `--surface-soft` даёт пониженный запас контраста (~4.2–4.3:1, требует инструментального замера и внимания CTO) |
| `--surface-warm` | `#faf3e8` | не переопределён | Фон `.source-note` | В сочетании с `color: var(--amber)` даёт критически низкий контраст |
| `--ink` | `#16322e` | `#000000` | Основной цвет заголовков и важного текста | Высокий контраст на `--surface` и `--bg` |
| `--muted` | `#64736d` | `#1f1f1f` | Второстепенный текст `p`, метаданные, ячейки таблиц | В обычном режиме на `--surface` находится вблизи порога 4.5:1; на `--surface-soft` может опускаться ниже 4.5:1 |
| `--line` | `rgba(22, 50, 46, 0.14)` | `#000000` | Границы карточек, таблиц, шапки, футера | В обычном режиме низкоконтрастный декоративный разделитель |
| `--green` | `#0f6d58` | `#005a38` | Акцентный цвет (`eyebrow`, маркеры списков, hover-ссылки) | Также задан в `<meta name="theme-color" content="#0f6d58">` (`index.html`) |
| `--green-dark` | `#0a4338` | `#003d25` | Основные кнопки `.button-primary`, активная навигация, маркеры шагов | Высокий контраст с белым текстом |
| `--blue` | `#235d7a` | `#003c73` | Вспомогательные метки карточек, `.utility-button`, контур фокуса | Используется с прозрачностью `0.38` в `focus-visible` |
| `--berry` | `#8b3f55` | не переопределён | Метка `.program-audience`, подписи в `.document-grid small`, `.contact-panel` | Не переопределяется в `.accessible-mode` (рекомендация: проверить необходимость тёмного аналога) |
| `--amber` | `#b9852b` | не переопределён | Акцентная левая граница `.editorial-note`, `.customer-zone`, `.legal-note`, текст `.source-note` | Как декоративная полоса приемлем; как цвет текста в `.source-note` на `--surface-warm` не проходит WCAG AA |
| `--shadow` | `0 20px 60px rgba(20, 48, 43, 0.1)` | отключается (`* { box-shadow: none !important; }`) | Токен базовой тени | В `src/styles.css` чаще используются локальные `box-shadow` с меньшим радиусом |
| `--asset-revision` | `"star40-20260802"` | не переопределён | Служебный маркер ревизии ресурсов | Не влияет на отображение |

### Дополнительные наблюдения по CSS-переменным и цветам
1. **Необъявленная переменная `--page`:** в `.prepare-roadmap article > span` (`src/styles.css`, строки 1650 и 3235) указано `border: 7px solid var(--page)` и `border-color: var(--page)`. Переменная `--page` отсутствует в `:root` (видимо, подразумевалась `--bg` или `--surface-soft`). Рекомендуется передать CTO на уточнение.
2. **Непоследовательные жёлтые предупреждения:** `.editorial-note`, `.customer-zone` и `.legal-note` используют высококонтрастные цвета `#4e3b15` / `#6f4c0d` на `#fff7d8`, тогда как `.source-note` на `/prices` использует `color: var(--amber)` (`#b9852b`) на `var(--surface-warm)` (`#faf3e8`), что существенно снижает читаемость примечания к прейскуранту для людей старшего возраста и пользователей с ослабленным зрением.
3. **Непереопределённые классы в `.accessible-mode`:** фон `.about-gallery` (`#f4f7f2`), тёмные оверлеи `.hero-cover`, `.image-band`, `.prepare-rules-safety`, а также `--berry` и `--amber` не имеют специальных правил в `.accessible-mode`. При включении `.accessible-mode` устанавливается `font-size: 112%` на `html` и `background: #ffffff` на `.site-header`.

## 2. Типографика и правила переносов

- **Шрифт:** `@fontsource-variable/inter` (локальная поставка в `src/main.tsx`, без CDN). Стек: `"Inter Variable", Inter, ui-sans-serif, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif`.
- **Рендеринг:** `font-synthesis: none; text-rendering: optimizeLegibility; -webkit-font-smoothing: antialiased;`.
- **Защита от разрыва слов:** `body, button, input, textarea` используют `word-break: normal; overflow-wrap: normal;`; заголовки `h1, h2, h3, .brand strong, .button, .nav-row a, .visit-flow button strong, .visit-flow button em` фиксируют `hyphens: none; overflow-wrap: normal; word-break: keep-all;`.
- **Пропорции заголовков:**
  - `.hero-copy h1`: `clamp(3rem, 4.6vw, 5rem)` (на `<=1040px`: `clamp(2.45rem, 6.2vw, 3.75rem)`, на `<=720px`: `clamp(2rem, 8vw, 2.75rem)`).
  - `.page-hero h1`: `clamp(3rem, 5vw, 5.25rem)` (на `<=720px`: `clamp(2rem, 8vw, 2.75rem)`).
  - `.section-intro h2`: `clamp(2rem, 3.1vw, 3.25rem)`.
  - `.legal-hero h1`: `clamp(2rem, 3.4vw, 3.25rem)`.
- **Табличные цифры:** `font-variant-numeric: tabular-nums` применён в `.stat-ribbon strong`, `.col-code`, `.col-price`, `.schedule-table td:first-child`.

## 3. Брейкпоинты и адаптивные перестройки

| Брейкпоинт | Ключевые изменения раскладки |
| --- | --- |
| `> 1040px` (десктоп) | `.container` `min(1180px, calc(100% - 40px))`; сетки на 3–4 колонки (`.task-link-grid`, `.audience-grid`, `.stat-ribbon` по 4; `.wide-grid`, `.document-grid`, `.staff-grid` по 3); `sticky` шапка; 5-шаговая горизонтальная `.prepare-roadmap`; зигзаг `.treatment-thread` с SVG-линией. |
| `<= 1040px` (планшет) | `.hero-layout`, `.split-layout`, `.procedure-group`, `.stay-meal-layout`, `.prepare-rules-layout`, `.official-license-layout`, `.official-service-grid`, `.program-grid`, `.footer-layout` переходят в 1 колонку; многоколоночные сетки карточек и `.stat-ribbon` сжимаются до 2 колонок; `.prepare-roadmap` — 2 колонки без соединительной линии; `.about-gallery-all-grid` — 3 колонки. |
| `<= 720px` (мобильный) | `.container` `min(100% - 24px, 1180px)`; `.site-header` перестаёт быть `sticky` (`position: static`); навигация скрывается за `.menu-toggle` (`.nav-grid` / `.nav-grid.is-open`, внутри 2 колонки); все карточные и табличные сетки переходят в 1 колонку; `.page-hero-detail` скрыт; `.treatment-thread-line` заменяется вертикальной линией; `.about-gallery-mosaic` превращается в горизонтальную ленту `scroll-snap-type: x mandatory`; `.lightbox` сужает боковые кнопки до `38px`. |
| `<= 640px` (узкий мобильный) | Уменьшаются отступы и шрифт ячеек в таблицах `.table-scroll th, .table-scroll td` (`padding: 10px 12px; font-size: 0.9rem;`). |

## 4. Каталог ключевых UI-компонентов (`src/App.tsx` и `src/gallery.tsx`)

- **Навигация и оглавление:** `Header` (логотип `.brand`, `.menu-toggle`, `.utility-button` переключения `.accessible-mode`, текстовый телефон `.phone-link-muted`, 8 ссылок `primaryNavPaths`), `Breadcrumbs` (отображается на всех известных страницах, кроме `/`), `Footer` (3 колонки групп ссылок).
- **Герой-блоки:** `HomePage` `.hero-cover` (с боковой заметкой `.hero-scene-note` и двумя кнопками-действиями), `PageHero` (`.page-hero-cover` на контентных страницах), `.legal-hero` (градиентный без фото на 4 правовых страницах).
- **Сетки и карточки:** `InfoTile` (`.info-tile`), `CardGrid`, `DetailGroupGrid` (`.detail-group` со списком `<dl>`), `Checklist` / `GroupedChecklist` (`.checklist`), `PriceTables` / `ScheduleTable` (внутри `.table-scroll`), `ImageBand` (полноширинная фотополоса с затемняющим градиентом), `NotFoundPage`.
- **Потоки и процессы:** `JourneyList` (вертикальная лента шагов), `DocumentFlow` (3 шага с горизонтальной линией), `GuidedFlow` (вертикальные карточки с номерами), `TreatmentThread` (зигзагообразная линия процесса на десктопе), `.prepare-roadmap` (5 шагов подготовки к заезду).
- **Галерея (`SanatoriumGallery`):** пресеты `about`, `procedures`, `stay`; фильтры-пилюли `.about-gallery-filters`; мозаика из 5 превью `.about-gallery-mosaic`; раскрываемая сетка `.about-gallery-all-grid`; модальный лайтбокс `.lightbox`.

## 5. Анимации и `prefers-reduced-motion`

- **`[data-animate]`:** начальное состояние `opacity: 0; transform: translateY(22px)`, переход `620ms` с каскадной задержкой `getDelay(index)` (до `480ms`). Активируется классом `.is-visible` через `IntersectionObserver` (`threshold: 0.12`, `rootMargin: 0px 0px -12% 0px`) либо сразу, если `IntersectionObserver` отсутствует.
- **Фоновое движение:** `@keyframes sceneDrift` (`24s alternate`) в `.hero` / `.page-hero` и `@keyframes imageDrift` (`26s alternate`) на `<img>` в `.image-band`.
- **Счётчики `AnimatedStat`:** плавная анимация цифр (`1150ms`, cubic ease-out) при попадании в область видимости (`threshold: 0.45`). При `prefers-reduced-motion: reduce` анимация не запускается.
- **Системная защита (`@media (prefers-reduced-motion: reduce)`):** `scroll-behavior: auto`, принудительное сокращение всех анимаций и переходов до `0.001ms`, немедленное отображение `[data-animate]` (`opacity: 1; transform: none`). В `App.tsx` при смене `currentPath` `window.scrollTo` также переключает `behavior` с `'smooth'` на `'auto'`.

## 6. Источники
- Репозиторий `star40.ru`: `src/styles.css`, `src/App.tsx`, `src/gallery.tsx`, `src/main.tsx`, `index.html`, `AGENTS.md`.
- W3C WCAG 2.2 — W3C Recommendation от 05.10.2023 (ред. 12.12.2024), `https://www.w3.org/TR/WCAG22/`, проверено 2026-11-27.
- W3C WAI: Older Users and Web Accessibility — материалы W3C WAI, `https://www.w3.org/WAI/older-users/`, проверено 2026-11-27.
- MDN Web Docs (`prefers-reduced-motion`) — документация MDN Web Docs, `https://developer.mozilla.org/en-US/docs/Web/CSS/@media/prefers-reduced-motion`, проверено 2026-11-27.
