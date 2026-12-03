# Карта сопоставления URL: `санаторий-звездный.рф` → `star40.ru`

Документ подготовлен в рамках задачи `STAR-SEO-01` для планируемого переноса поисковых сигналов и настройки `301`-редиректов со старого сайта `санаторий-звездный.рф` (`xn----7sbajkfmcekg2bjf4alu7o.xn--p1ai`, WordPress, хостинг Beget) на новый официальный сайт `https://star40.ru`.

> **Важно (справочный опциональный материал):** в рамках `STAR-SEO-01` никакие изменения на старый сайт не вносятся; по решению владельца и CTO восстановление доступа к Beget **не является обязательным условием** поискового продвижения `https://star40.ru` (см. [WEBMASTER_SETUP_GUIDE.md](./WEBMASTER_SETUP_GUIDE.md) и [OLD_WP_NOTICE_GUIDE.md](./OLD_WP_NOTICE_GUIDE.md)). Ниже приведены результаты аудита `211` URL из `wp-sitemap.xml` и рекомендуемые правила на случай, если позднее будет принято решение о настройке серверных редиректов без массового склеивания в корень `/`.

## Сводка аудита старого сайта

| Подкарта `wp-sitemap.xml` | Количество URL | Рекомендуемая стратегия |
|---|---:|---|
| `/wp-sitemap-posts-page-1.xml` | 70 | Точечные `301` для совпадающих разделов (Группа A); миграция или `404`/`410` (Группа B); `410` для служебных и тестовых страниц (Группа C) |
| `/wp-sitemap-posts-post-1.xml` | 58 | Новости прошлых лет (2020–2024): `410 Gone` либо выборочная публикация актуальных памяток в `/news` с точечным `301` |
| `/wp-sitemap-posts-mphb_room_type-1.xml` | 4 | Типы номеров → `301` на `/stay` |
| `/wp-sitemap-posts-mphb_room_service-1.xml` | 10 | Описания лечебных услуг → `301` на `/procedures` |
| `/wp-sitemap-posts-service-1.xml` | 8 | Процедуры и общие вопросы → `301` на `/procedures` и `/prepare` |
| `/wp-sitemap-posts-doctor-1.xml` | 3 | Карточки специалистов → ждать утверждённого списка врачей от заказчика (`ЗАПРОС_ДАННЫХ_У_ЗАКАЗЧИКА.md`) или `404`/`410` |
| `/wp-sitemap-posts-gallery-item-1.xml` | 8 | Вложения галереи темы → `410 Gone` |
| `/wp-sitemap-posts-mailpoet_page-1.xml` | 2 | Служебные страницы подписки MailPoet → `410 Gone` |
| `wp-sitemap-taxonomies-*` и `wp-sitemap-users-1.xml` (9 подкарт) | 48 | Архивы рубрик, тегов, FAQ-групп, удобств и автора (`category`: 4, `post_tag`: 16, `mphb_room_type_category`: 4, `mphb_room_type_facility`: 8, `style_category`: 3, `department`: 1, `faq-group`: 3, `gallery-item-type`: 8, `users`: 1) → `410 Gone` |
| **Итого в `wp-sitemap.xml`** | **211** | — |

---

## Группа A — Прямое смысловое соответствие (`301 Redirect` на `https://star40.ru`)

Для страниц с прямым содержательным аналогом настраивается постоянный редирект `301 Moved Permanently` на конкретный целевой раздел:

| Старый URL (`санаторий-звездный.рф`) | Новый URL (`https://star40.ru`) | Обоснование |
|---|---|---|
| `/`, `/home/` | `/` | Главная страница санатория |
| `/information/` | `/about` | Общие сведения о санатории, территории и инфраструктуре |
| `/services/` | `/treatment` | Лечебные программы и профили учреждения |
| `/balneolechenie/`, `/halotherapy-add/`, `/mechanoterapiya/`, `/massazh-elastichnym-psevdokipyashhim-sloem/`, `/limfodrenazh-pressoterapiya/`, `/elektrolechenie/`, `/gryazevoe-i-teplovoe-lechenie/`, `/ultrarubrum-sauna/`, `/neurodance-est-vertebra/`, `/gas-balneis/`, `/aromoionotherapy/`, `/inspiratio-illic/`, `/physica-educationis-therapeutica/`, `/aromatherapia/`, `/quod-involuti-sumus-procedure/`, `/phytobar/`, `/hydrolaser-imber/` | `/procedures` | Описания медицинских процедур и лечебных кабинетов |
| `/services/services-ultrarubrum-sauna/`, `/services/services-neurodance-est-vertebra/`, `/services/service-massazh-kipyashhim-sloem/`, `/services/service-halotherapy/`, `/services/service-gryazevoe-i-teplovoe-lechenie/`, `/services/service-limfodrenazh-pressoterapiya/`, `/services/service-mechanoterapiya/`, `/services/service-gas-balneis/`, `/services/service-elektrolechenie/`, `/services/service-balneolechenie/` | `/procedures` | Карточки услуг размещения (процедуры) |
| `/services/halotherapy/`, `/services/lymphatic-drainage/`, `/services/kinesotherapy/`, `/services/бальнеотерапия/`, `/services/electrotherapy/`, `/services/mud-and-heat-treatment/`, `/services/massage-with-an-elastic-pseudo-boiling-layer/` | `/procedures` | Отдельные карточки процедур |
| `/our-team/`, `/our-team-2023/`, `/our-team-2024/` | `/doctors` | Состав команды, администрация и принципы медицинского сопровождения |
| `/number-of-rooms/`, `/варианты-размещения/`, `/accommodation/rooms-of-the-star-suite-type/`, `/accommodation/rooms-of-the-star-comfort-type/`, `/accommodation/rooms-of-the-star-standard-plus-type/`, `/accommodation/rooms-of-the-star-standard-type/`, `/cultural-star-activities/` | `/stay` | Номерной фонд, проживание и досуг в санатории |
| `/et-ingressus-notitia/`, `/faqs/`, `/full-width-faqs/`, `/services/general-questions/` | `/prepare` | Информация к заезду и ответы на организационные вопросы |
| `/our-documents/`, `/legislation/`, `/infostand/` | `/official` | Официальные документы, лицензия, устав и законодательные сведения |
| `/privacy-policy/` | `/privacy` | Политика и сведения по обработке персональных данных |
| `/questionnaire-for-the-analysis-of-the-quality-of-services-provided/` | `/quality` | Оценка качества условий оказания услуг |
| `/news/`, `/healthy-lifestyle/`, `/зож/` | `/news` | Новости, памятки и материалы о профилактике |
| `/contact/` | `/contacts` | Контакты, реквизиты и проезд |

> **Примечание по `/prices`:** в выгрузке `wp-sitemap-posts-page-1.xml` отдельной страницы `/prices/` нет — на `star40.ru` прейскурант 2026 года и график заездов 2027 года выделены на страницу `/prices` и также индексируются через `/sitemap.xml`.

---

## Группа B — Страницы без прямого аналога на `star40.ru`

**Правило:** такие страницы **запрещено** массово перенаправлять `301` на `/` (поисковые системы классифицируют это как Soft-404 и не передают вес). Варианта два: либо предварительно перенести подтверждённый контент на `star40.ru` отдельным этапом, либо отдавать по этим адресам честный `410 Gone` / `404 Not Found`.

| Старый URL | Тематика на старом сайте | Рекомендация |
|---|---|---|
| `/dol-zvezdniy/` | ДОЛ «Звёздный» (детский оздоровительный лагерь, второй адрес в лицензии) | **Перенести контент или `404`/`410`.** Если направление ДОЛ актуально, после согласования материалов с заказчиком выделить раздел на `star40.ru` и затем поставить `301`. Иначе отдавать `404`/`410`. |
| `/svo/` | Информация/условия для участников СВО | **Дождаться подтверждения от заказчика (`ЗАПРОС_ДАННЫХ_У_ЗАКАЗЧИКА.md`) или `404`/`410`.** На новом сайте текст по СВО не публикуется без официального подтверждения. |
| `/vacansies/` | Вакансии санатория | **`410 Gone` или перенос на отдельную страницу/блок в `/official`** при наличии актуальных вакансий от заказчика. |
| `/weekend-tour/` | Тур выходного дня | **`410 Gone`**, если продукт больше не предлагается, либо перенос подтверждённых условий на `/treatment` / `/prices` перед настройкой `301`. |
| `/specialists/борисова-елена-васильевна/`, `/specialists/markin-vladimir-dmitrievich/`, `/specialists/antonov-viktor-viktorovich/` | Персональные страницы врачей | **`404`/`410` до получения подтверждённого актуального состава врачей** от заказчика; после подтверждения (если специалисты работают и согласованы к публикации) — перенос в `/doctors` и `301` на `/doctors`. |
| `/covid-19/`, `/coronavirus/`, `/about-covid/` | Материалы периода COVID-19 | **`410 Gone`** как утратившие актуальность. |
| `/mediaedition/` и 58 записей `wp-sitemap-posts-post-1.xml` | Архивные новости и объявления прошлых лет (2020–2024) | **По умолчанию `410 Gone`.** Для единичных актуальных публикаций (если заказчик подтвердит перенос в `/news`) допускается точечный `301` на `/news`. |

---

## Группа C — Служебные, коммерческие, тестовые и таксономические URL (`410 Gone`)

Эти страницы не содержат полезного контента и не должны редиректиться ни на главную, ни на разделы нового сайта. Рекомендуемый HTTP-код — **`410 Gone`**:

- **WooCommerce / бронирование / формы (не применимы к статическому информационному сайту):**
  `/shop/`, `/cart/`, `/checkout/`, `/my-account/`, `/мой-аккаунт/`, `/make-an-appointment/`, `/проверить-наличие-мест/`, `/результаты-поиска/`, `/отмена-бронирования/`, `/подтверждение-бронирования/`, `/подтверждение-бронирования/бронирование-подтверждено/`, `/подтверждение-бронирования/бронирование-отменено/`, `/подтверждение-бронирования/бронирование-получено/`, `/подтверждение-бронирования/сбой-транзакции/`, `/thanks/`, `/confirmation/`, `/wp-sitemap-posts-mailpoet_page-1.xml` (2 URL).
- **Демо-страницы темы WordPress и тестовые черновики:**
  `/columns/`, `/shortcodes/`, `/aliquam/`, `/1972-2/`, `/226520-22/`, `/4345-2/`, `/testoborn/`.
- **Служебные карточки галереи и таксономии WordPress:**
  8 URL `/gallery-item/*`, а также все 48 URL из `category`, `post_tag`, `mphb_room_type_category`, `mphb_room_type_facility`, `style_category`, `department`, `faq-group`, `gallery-item-type` и `users`.

---

## Черновик `.htaccess` для старого домена `санаторий-звездный.рф` (Beget)

> **ЧЕРНОВИК — НЕ ПРИМЕНЯТЬ ДО ВЫПОЛНЕНИЯ ПРЕДУСЛОВИЙ:**
> 1. На `https://star40.ru` уже опубликована SSG-версия сайта, обновлён `public/.htaccess`, все 15 разделов отдают `200 OK`, а несуществующие URL — `404`.
> 2. Права на `https://star40.ru` подтверждены в Яндекс Вебмастере и Google Search Console, а `sitemap.xml` отправлен.
> 3. Владелец проекта утвердил список переносимых/удаляемых разделов (включая `/dol-zvezdniy/` и `/svo/`).

```apache
# ЧЕРНОВИК для старого сайта на Beget (санаторий-звездный.рф)
# Применять ТОЛЬКО после публикации SSG на star40.ru и согласования с владельцем.
RewriteEngine On

# Защита системных и подтверждающих файлов (robots.txt и файлы верификации Вебмастера должны быть доступны при необходимости)
RewriteRule ^(yandex_[0-9a-f]+\.html|google[0-9a-f]+\.html)$ - [L]

# --- ГРУППА A: точечные 301-редиректы на совпадающие разделы star40.ru ---
RewriteRule ^$ https://star40.ru/ [R=301,L]
RewriteRule ^home/?$ https://star40.ru/ [R=301,L]
RewriteRule ^information/?$ https://star40.ru/about [R=301,L]
RewriteRule ^services/?$ https://star40.ru/treatment [R=301,L]

RewriteRule ^(balneolechenie|halotherapy-add|mechanoterapiya|massazh-elastichnym-psevdokipyashhim-sloem|limfodrenazh-pressoterapiya|elektrolechenie|gryazevoe-i-teplovoe-lechenie|ultrarubrum-sauna|neurodance-est-vertebra|gas-balneis|aromoionotherapy|inspiratio-illic|physica-educationis-therapeutica|aromatherapia|quod-involuti-sumus-procedure|phytobar|hydrolaser-imber)/?$ https://star40.ru/procedures [R=301,L]
RewriteRule ^services/(services-|service-).+/?$ https://star40.ru/procedures [R=301,L]
RewriteRule ^services/(halotherapy|lymphatic-drainage|kinesotherapy|electrotherapy|mud-and-heat-treatment|massage-with-an-elastic-pseudo-boiling-layer|бальнеотерапия)/?$ https://star40.ru/procedures [R=301,L]

RewriteRule ^(our-team|our-team-2023|our-team-2024)/?$ https://star40.ru/doctors [R=301,L]
RewriteRule ^(number-of-rooms|варианты-размещения|cultural-star-activities)/?$ https://star40.ru/stay [R=301,L]
RewriteRule ^accommodation/rooms-of-the-star-.*-type/?$ https://star40.ru/stay [R=301,L]

RewriteRule ^(et-ingressus-notitia|faqs|full-width-faqs)/?$ https://star40.ru/prepare [R=301,L]
RewriteRule ^services/general-questions/?$ https://star40.ru/prepare [R=301,L]

RewriteRule ^(our-documents|legislation|infostand)/?$ https://star40.ru/official [R=301,L]
RewriteRule ^privacy-policy/?$ https://star40.ru/privacy [R=301,L]
RewriteRule ^questionnaire-for-the-analysis-of-the-quality-of-services-provided/?$ https://star40.ru/quality [R=301,L]
RewriteRule ^(news|healthy-lifestyle|зож)/?$ https://star40.ru/news [R=301,L]
RewriteRule ^contact/?$ https://star40.ru/contacts [R=301,L]

# --- ГРУППЫ B и C: страницы без аналога, архив, формы и таксономии -> 410 Gone ---
RewriteRule ^(dol-zvezdniy|svo|vacansies|weekend-tour|mediaedition|covid-19|coronavirus|about-covid|shop|cart|checkout|my-account|мой-аккаунт|make-an-appointment|проверить-наличие-мест|результаты-поиска|отмена-бронирования|thanks|confirmation|columns|shortcodes|aliquam|1972-2|226520-22|4345-2|testoborn)/?$ - [G,L]
RewriteRule ^подтверждение-бронирования(/.*)?$ - [G,L]
RewriteRule ^(specialists|gallery-item|category|tag|accommodation-category|accommodation-facility|style_category|department|faq-group|gallery-item-type|author)/.*$ - [G,L]
```
