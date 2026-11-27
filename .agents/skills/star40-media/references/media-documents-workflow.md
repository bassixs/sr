# Регламент работы с медиаактивами, документами и публикацией `star40.ru`

Справочник дополняет скилл `star40-media` и систематизирует инвентарь графики и документов, правила проверки целостности (`MEDIA_DOCUMENT_AUDIT.md`), работу `SanatoriumGallery`, права на изображения и технические ограничения `scripts/deploy_hosting.py`. Дата сверки с репозиторием: `2026-11-27`.

## 1. Инвентарь графики, фото и документов в репозитории

| Категория активов | Расположение | Состав и форматы | Особенности использования в коде |
| --- | --- | --- | --- |
| **Корневые фото (ассеты Vite)** | `photo/1.webp`–`7.webp` | `7` файлов WebP | Импортированы в `src/App.tsx`: `1` (`.hero-cover` на `/`), `2` (`ImageBand` на `/`), `3` (`ImageBand` на `/treatment`), `5` (`ImageBand` на `/stay`); `4`, `6`, `7` импортированы, но не переданы в JSX |
| **Публичные брендовые и OG-файлы** | `public/` | `og-cover.webp`, `brand-emblem.png`, `favicon.png`, `favicon.svg` | `og-cover.webp` задаётся статически в `index.html` для `og:image`, `twitter:image` и JSON-LD `image`; `brand-emblem.png` используется в шапке (`alt=""`) и JSON-LD `logo` |
| **Фотогалерея** | `public/media/gallery/` + `manifest.json` | `153` полноразмерных `.webp` + `153` миниатюры `*-thumb.webp` (`306` файлов) | Загружается клиентом через `fetch('/media/gallery/manifest.json')` в `src/gallery.tsx` |
| **Обложки `PageHero` и встроенные фото** | `public/media/gallery/...` | Ссылки через `getHref(...)` на кадры из `grounds`, `procedure-1`, `pool`, `exercise-therapy`, `room-1`, `dining-room`, `lobby`, `event-hall` | Передаются как фоновые `backgroundImage` в `PageHero` и как `<img alt="Обеденный зал санатория" />` на `/stay` (`dining-room/01.webp`) |
| **Официальные документы** | `public/docs/` | `9` файлов (`7` PDF, `1` DOC, `1` XML) | Побайтово защищены `.gitattributes` (`-text`); ссылки открываются с `target="_blank" rel="noreferrer"` |

## 2. Фотогалерея (`SanatoriumGallery`) и `manifest.json`

### 2.1. Схема `manifest.json` и пресеты

`public/media/gallery/manifest.json` хранит массив категорий `GalleryCategory[]`:

```json
{
  "id": "procedure-6",
  "title": "Лечебные кабинеты — подборка 6",
  "images": [
    {
      "src": "/media/gallery/procedure-6/02.webp",
      "thumb": "/media/gallery/procedure-6/02-thumb.webp",
      "width": 853,
      "height": 1280
    }
  ]
}
```

- **Пропорции кадров:** большинство фото имеют `1280×960` (горизонтальные) или `960×1280` (вертикальные), однако встречаются и нестандартные пропорции (например, `853×1280` у `procedure-6/02.webp`). Поля `width` и `height` должны соответствовать реальным пиксельным размерам полноразмерного кадра и согласовываться с миниатюрой `*-thumb.webp` (например, `540×720` / `720×540`), чтобы исключить искажение и `CLS`.
- **Пресеты `SanatoriumGallery` (`src/gallery.tsx`):**
  - `about` (страница `/about`): 6 фильтров (`all`, `grounds`, `rooms`, `treatment`, `food`, `leisure`), мозаика превью из `5` плиток через `interleaveImages`.
  - `procedures` (страница `/procedures`): 5 фильтров (`all`, `exercise`, `massage`, `pool`, `sauna`).
  - `stay` (страница `/stay`): 5 фильтров (`all`, `rooms`, `grounds`, `food`, `leisure`).

### 2.2. Альтернативные описания (`alt`) и права использования (`Б1`, `Б5`)

- **Текущее состояние кода:** тип `GalleryImage` содержит только `src`, `thumb`, `width`, `height`. Из-за этого в `SanatoriumGallery` всем фотографиям одной категории присваивается одинаковый `alt={image.category}` (а в `.about-gallery-all-grid` — одинаковый `aria-label="Открыть фото: ${image.category}"`).
- **Декоративные элементы:** `.brand-mark` и `ImageBand` намеренно используют пустой `alt=""`.
- **Целевой порядок доработки:**
  1. Получить от санатория привязанные к именам файлов подписи к кабинетам, территории и номерам, а также подтверждение прав на снимки и согласий на публикацию лиц (`Б5` и `Б1` в `ЗАПРОС_ДАННЫХ_У_ЗАКАЗЧИКА.md`).
  2. Без письменных согласий не публиковать новые портретные фото врачей/сотрудников и не придумывать подписи к снимкам.
  3. Расширить схему `manifest.json` и компонент `SanatoriumGallery` под индивидуальные `alt` только отдельной согласованной задачей CTO (совместно с `star40-accessibility`).

## 3. Официальные документы (`public/docs/`) и правила их обработки

| Файл в `public/docs/` | Формат | Страниц | Наблюдения аудита (`MEDIA_DOCUMENT_AUDIT.md`) |
| --- | --- | ---: | --- |
| `preyskurant-2026.pdf` | PDF | 3 | Все 3 страницы проверены; стр. 3 содержит 3 строки и подпись — это норма, не пустая страница; `А2–А3` |
| `grafik-zaezdov-2026.pdf` | PDF | 2 | Все 18 периодов (по 14 дней) сверены с `/prices`; пропуск 19.08–05.10 есть в оригинале; `А1` |
| `ustav.pdf` | PDF | 13 | Редакция 2014 г. без изменений 2019/2022/2023 гг. (из ЕГРЮЛ); стр. 8–12 размыты у левого края; стр. 13 — оборот с отметкой о прошивке; `А5` |
| `egrul-vypiska.pdf` | PDF | 26 | Выписка от 19.05.2026; все 26 страниц читаются, стр. 26 — отметка ЭП |
| `prikaz-direktor.pdf` | PDF | 1 | Приказ от 04.12.2024 № 900-лс (М.А. Власова); скан читается |
| `license/uvedomlenie.pdf` | PDF | 2 | Приказ № 370 от 02.04.2026; предупреждение `pypdf` о `XRef` (`object at 160397`); стр. 2 — штамп ЭП; Poppler рендерит чисто |
| `license/vypiska-iz-reestra-licenziy.pdf` | PDF | 3 | Лицензия `Л041-01158-40/00355687` на `02.04.2026`; предупреждение `pypdf` о `XRef` (`at 100040`); стр. 3 — подпись министра и ЭП; `А4` |
| `rekvizity.doc` | DOC | — | Устаревший бинарный `.doc`; компенсируется HTML-сводками на `/contacts` и `/official` |
| `license/license-l041-01158-40-00355687.xml` | XML | — | Соответствует выписке PDF по площадкам и работам; в `.gitattributes` нет `-text` для `.xml`, поэтому локально возможно CRLF/LF-расхождение (5029 vs 5027 байт) |

**Правила сохранности оригиналов:**
- Никогда не переэкспортировать и не «чинить» официальные PDF (включая предупреждения `XRef`), чтобы не нарушить исходные байты и визуальные штампы электронной подписи.
- Не удалять последние страницы PDF с отметками ЭП, подписями или 3 строками таблицы.
- Постоянно сохранять `-text` в `.gitattributes` для `*.pdf`, `*.doc`, `*.docx`, `*.webp`, `*.png`, `*.jpg`, `*.jpeg`, `*.gif`, `*.ico`, `*.woff`, `*.woff2`, `*.zip`, `*.tar`, `*.gz`, `*.tgz`, `*.7z`. При подозрении на искажение локальных байтов (как в инциденте с `ustav.pdf` при `core.autocrlf=true`) восстанавливать файл из Git бинарно.

## 4. Контроль целостности медиафайлов и документов

1. **Автоматическая проверка при сборке (`scripts/check-site.mjs`):**
   - проверяет наличие обязательных файлов (`manifest.json`, `preyskurant-2026.pdf`, `grafik-zaezdov-2026.pdf` и др.);
   - для каждого `src` и `thumb` в `manifest.json` проверяет существование файла и вызывает `webpStructureError()`: заголовок `RIFF` + `WEBP` и точное равенство `bytes.length === bytes.readUInt32LE(4) + 8`. Это надёжно ловит обрезанные при передаче префиксы (инцидент `library/04.webp` и `room-5/01.webp`), но не выполняет декодирование пикселей.
2. **Полный релизный аудит (`MEDIA_DOCUMENT_AUDIT.md`):**
   - **4-слойная сверка по SHA-256:** Git blobs ↔ рабочая `public/` ↔ сборка `dist/` ↔ скачанные по HTTPS файлы `star40.ru`;
   - **Изображения:** полное декодирование всех `.webp` через Pillow (а не только чтение заголовков) + браузерная проверка `naturalWidth`/`naturalHeight` в лайтбоксе;
   - **PDF:** постраничный рендер через Poppler (например, `180 DPI`) с визуальным просмотром текстов, сумм, дат, полей сканов и штампов;
   - **HTML-сверка:** сопоставление HTML-таблиц `/prices` и реквизитов `/official` с визуально прочитанными страницами PDF.

## 5. Ограничения `scripts/deploy_hosting.py` при обновлении медиа и документов

Перед планированием публикации новых фотографий, `manifest.json` или документов через `scripts/deploy_hosting.py` обязательно проверять следующие технические ограничения кода публикации (`Deployer.publish()`):

| Ограничение `scripts/deploy_hosting.py` | Поведение скрипта | Последствие для медиа-обновлений |
| --- | --- | --- |
| **Белый список расширений** | Разрешены только `.html`, `.js`, `.css`, `.png`, `.svg`, `.webp`, `.jpg`, `.jpeg`, `.woff2`, `.pdf`, `.doc`, `.docx`, `.xml`, `.txt`, `.zip`; запрещены имена, начинающиеся с `.` | Загрузка `public/media/gallery/manifest.json` (`.json`) и `.htaccess` (dot-файл) **отклоняется** с `SafetyError` |
| **Плоские имена в staging** | В непубличный staging файл кладётся под `filename(local.name)` без подкаталогов и проверяется `name not in self._owned_files` | Нельзя за один запуск `--publish` опубликовать два одноимённых файла из разных папок (например, `grounds/01.webp` и `pool/01.webp` или два `01-thumb.webp`) — потребуется разбивка по отдельным запускам |
| **Запрет создания новых каталогов на сайте** | `file.new` разрешён только в `/` для `/star40-stage-*` и `/star40-backup-*`; `file.copyto` копирует только в существующую `parent`-папку | Новую категорию в `public/media/gallery/<new-id>/` нельзя создать через `scripts/deploy_hosting.py` без отдельного решения CTO и доработки инструмента публикации |
| **Обязательная бинарная верификация** | Загрузка идёт как `application/octet-stream` через staging с проверкой SHA-256 до и после `file.copyto`, затем публичным HTTPS-запросом | Гарантирует защиту от обрезанных префиксов, но не допускает ручных `file.delete` или прямых API-вызовов в `/www/star40.ru` |

## 6. Источники и дополнительные материалы

- Внутренние документы и код: `MEDIA_DOCUMENT_AUDIT.md`, `ЗАПРОС_ДАННЫХ_У_ЗАКАЗЧИКА.md`, `DEPLOYMENT.md`, `.gitattributes`, `src/gallery.tsx`, `src/App.tsx`, `public/media/gallery/manifest.json`, `scripts/check-site.mjs`, `scripts/deploy_hosting.py`.
- MDN Web Docs — Image file type and format guide (WebP, официальная документация, актуальная редакция): `https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Formats/Image_types`, дата проверки `2026-11-27`.
- Google Search Central — SEO Starter Guide (актуальная редакция): `https://developers.google.com/search/docs/fundamentals/seo-starter-guide`, дата проверки `2026-11-27`.
