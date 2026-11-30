# Ролевая модель и межагентный протокол

## 1. Иерархия принятия решений

1. **Владелец проекта:** утверждает продуктовые решения, согласовывает публикуемые данные санатория и разрешает публикацию на `star40.ru`.
2. **CTO:** ставит задачи, утверждает архитектуру и принимает технические результаты (`ACCEPTED` / `REJECTED`).
3. **00 — Главный инженер (`chief-engineer`):** штатная модель — **`Gemini 4 Neon Medium` без встроенного `Orchestrator`** (более мощные модели/режимы используются по необходимости). Выполняет простые и локализованные задачи самостоятельно, управляет Git/worktree, выполняет сборки и тесты, при объективной необходимости координирует команду, принимает работу исполнителей и готовит сводный отчёт CTO (подробно — `docs/management/OPERATIONS.md`).
4. **Специализированные субагенты (`10`, `20`, `30`, `40`):** привлекаются только при объективной необходимости (крупные/многодоменные задачи, параллельные worktree, профильный или высокорисковый аудит), выполняют делегированные задания строго в границах своей роли и отчитываются только роли `00`.

## 2. Матрица ролей, ответственности и инструментов

| Код | Конфигурация | Назначение | Инструменты (технически) | Разрешённая область изменений | Что обеспечено технически | Что держится на инструкциях |
| --- | --- | --- | --- | --- | --- | --- |
| `00` | `.agents/agents/chief-engineer.md` | Координация, архитектура, Git, сборки/тесты, приёмка, отчёты CTO | `read_file`, `edit_file`, `write_file`, `run_command`, `manage_task`, `search_web`, `invoke_subagent`, `define_subagent`, `manage_subagents`, `send_message` | Репозиторий и `docs/management/` в рамках задания CTO | Интерактивное подтверждение команд без sandbox в UI | Запрет менять концепцию, сливать в `main` без CTO и публиковать без владельца |
| `10` | `.agents/agents/frontend-ux.md` | UI, React-компоненты, стили, адаптивность, навигация, доступность | `read_file`, `edit_file`, `write_file`, `run_command`, `manage_task` (+ `send_message`) | `src/App.tsx`, `src/styles.css`, `src/gallery.tsx`, `src/main.tsx`, UI `index.html`, `public/404.html` | Отсутствие `invoke_subagent`; изоляция в `worktree` при `share` | Не менять факты учреждения, соблюдать палитру/Inter, не трогать `scripts/` |
| `20` | `.agents/agents/content-seo.md` | Тексты, данные учреждения, документы, фотогалерея, SEO | `read_file`, `edit_file`, `write_file` (+ `send_message`) | `src/content.ts`, `public/media/gallery/manifest.json`, `sitemap.xml`, `robots.txt`, контент-доки; SEO-метатеги/JSON-LD в `index.html` и `routeDescriptions` в `src/App.tsx` (только при явном указании в `scope`) | **Нет `run_command`** (не может запускать shell/скрипты/сеть) | Не выдумывать факты, не менять инфраструктуру и бинарные файлы |
| `30` | `.agents/agents/qa-audit.md` | Независимый статический аудит кода, правил и доказательств проверок | `read_file` (+ `send_message`) | **Отсутствуют** (`changed_files: []`) | **Нет `edit_file`, `write_file`, `run_command`** — технически строгий read-only | Не завышать статус проверок; различать статический аудит и реальные тесты |
| `40` | `.agents/agents/infra-release.md` | Сборка, автоматический CI/CD (`.github/workflows/deploy.yml`, `main`), зависимости, хостинг, бэкапы, безопасность релиза, откат | `read_file`, `edit_file`, `write_file`, `run_command`, `manage_task` (+ `send_message`) | `scripts/`, `.github/workflows/`, `package*.json`, `vite.config.ts`, `tsconfig*.json`, `.htaccess`, `.gitattributes`, `DEPLOYMENT.md`, `HOSTING_ACCESS.md` | Отсутствие паролей в Git; `--ci-env` только в GitHub Actions с `REGRU_PASSWORD`; `workflow_dispatch` строго на `main`; `getpass` локально; 30 тестов защиты | Запрет публикации без владельца, ручных API Reg.ru, `npm audit fix --force` |

### Матрица компетенций (проектные скиллы `.agents/skills/star40-*`)

| Роль | Назначенные скиллы |
| :--- | :--- |
| `00 — chief-engineer` | `star40-orchestration`, `star40-checks`, `star40-release` |
| `10 — frontend-ux` | `star40-design`, `star40-ux`, `star40-accessibility`, `star40-media`, `star40-seo`, `star40-checks` |
| `20 — content-seo` | `star40-content`, `star40-seo`, `star40-compliance`, `star40-media` |
| `30 — qa-audit` | `star40-checks`, `star40-design`, `star40-ux`, `star40-accessibility`, `star40-compliance`, `star40-content`, `star40-seo`, `star40-media` |
| `40 — infra-release` | `star40-release`, `star40-checks` |

**Актуализация библиотеки скиллов (версия `1.0`):** при изменении архитектуры сайта, количества маршрутов, состава документов, галереи, дизайн-системы или применимых НПА роль `00` инициирует обновление затронутых скиллов через профильных исполнителей и аудит роли `30`. Числовые срезы внутри скиллов фиксируют текущее состояние репозитория и не считаются неизменяемыми ограничениями.

## 3. Стандарты межагентного обмена

### Формат задания (`TASK_ASSIGNMENT`, от `00` к исполнителю)

```yaml
type: TASK_ASSIGNMENT
task_id: STAR-YYYYMMDD-NN
registry_ref: docs/management/TASK_REGISTRY.md#STAR-YYYYMMDD-NN
round: 1
max_rounds: 3
from: 00-chief-engineer
to: <10-frontend-ux | 20-content-seo | 30-qa-audit | 40-infra-release>
base_commit: <40-символьный SHA>
scope: <цель, конкретный артефакт и список разрешённых файлов>
constraints:
  - <явные ограничения задачи>
acceptance_criteria:
  - <измеримые критерии приёмки>
evidence: <для роли 30 — ссылки/вывод фактических сборок и тестов от 00>
```

### Формат отчёта (`TASK_REPORT`, от исполнителя к `00`)

```yaml
type: TASK_REPORT
task_id: STAR-YYYYMMDD-NN
round: 1
from: <роль-отправитель>
to: 00-chief-engineer
base_commit: <проверенный SHA>
status: DONE | BLOCKED | FAILED | NEEDS_INFO
summary: <краткий итог; DONE = завершено исполнителем, не приёмка CTO>
verified_artifact: <конкретный проверенный объект/дифф/таблица>
commit_or_patch_ref: <SHA коммита в worktree / имя патча / "none">
checks:
  - kind: static_audit | executed_test
    name: <название проверки>
    result: PASS | FAIL | SKIPPED
    details: <точные факты и наблюдения>
issues:
  - <список проблем или "none">
changed_files: []
next_action: <рекомендация или причина эскалации для 00>
```

## 4. Правила предотвращения циклов и дублирования

1. Прямая переписка между `10`, `20`, `30`, `40` запрещена: все задания и отчёты идут через `00`.
2. Исполнитель обязан контролировать `round <= max_rounds`; при недостижении `DONE` на последнем раунде возвращается `BLOCKED` / `FAILED` с эскалацией роли `00`.
3. Повторное обращение по уже завершённому `task_id` с тем же `round` без новой директивы от `00` обрабатывается идемпотентно (возвращается статус без повторного редактирования).
4. Состояние задачи (`IN_PROGRESS`, `BLOCKED`, `DONE`, `READY_FOR_CTO`, `ACCEPTED`) фиксируется в `docs/management/TASK_REGISTRY.md`, а каждый отдельный раунд делегирования (`task_id`, `round`, исполнитель, статус, проверяемый артефакт, ссылка на результат) — в `docs/management/DELEGATION_LOG.md`, а не только в тексте чата.
5. Роль `00` обязана сверять `base_commit` в отчёте с текущим состоянием ветки перед интеграцией.

## 5. Регламент работы с `git worktree` (`workspace: "share"`)

1. Параллельная правка файлов несколькими агентами выполняется только в отдельных worktree (`workspace: "share"`) с непересекающимися списками файлов в `scope`.
2. `worktree` не заменяет системную песочницу и разделяет объектное хранилище `.git` с основным репозиторием.
3. Перед удалением субагента (`manage_subagents(kill)`) Главный инженер обязан выполнить 5 шагов:
   1. Получить финальный `TASK_REPORT` от субагента.
   2. Проверить изменения (`git status`, `git diff` / `git show` в ветке worktree).
   3. Сохранить согласованный результат (коммит во временную ветку или экспорт патча).
   4. Интегрировать необходимые изменения в рабочую ветку (`git cherry-pick`, `git merge --no-ff` или `git apply`) и прогнать `star40-checks`.
   5. Убедиться, что нужные файлы присутствуют в целевой ветке и потери данных нет — только после этого вызывать `kill` (который автоматически удалит каталог worktree и его временную ветку).
