# Product Delivery Intelligence Graph (PDIG) — MVP Architecture (v2)

**Product Delivery Intelligence Graph (PDIG)** — операционный продукт для соло-фаундеров и продуктовых команд, работающих с параллельными AI-агентами (4 облачных + 2 локальных потока). PDIG связывает стратегию (USM + Исикава), архитектуру фич, UI-превью и реальные артефакты Git/CI в едином направленном ацикличном графе (DAG).

**Главный утренний сценарий (9:00 Aha-moment):** за 60 секунд увидеть, что за ночь реально сделали агенты (без иллюзий и «обманчивых отчётов»), где есть разрыв между авто-статусом и проверкой человеком, и сформировать план быстрой итерации до вечера.

**Критерий успеха (14 дней):** сокращение ненужных действий с агентами и нецелевых доработок минимум на **15–20%**.

---

## 1. Архитектурные решения (ADR)

Все агенты обязаны соблюдать ограничения, зафиксированные в ADR:
- [ADR-001: Multi-Tenant и Multi-User без накопления техдолга](adr/ADR-001-multi-tenant-and-multi-user.md)
- [ADR-002: Детерминированные гейты, двойная шкала L0–L5 и Auto-Linker](adr/ADR-002-deterministic-gates-and-auto-linker.md)
- [ADR-003: Модульная архитектура и CI-верификация графа зависимостей](adr/ADR-003-modular-architecture-and-ci-gates.md)
- [Конвенция для внешних агентов (шаблон `github.md`)](conventions/AGENT_GITHUB_CONVENTION.md)

---

## 2. Хранилище и модель данных (PGlite + PostgreSQL)

Используется **единая схема Drizzle ORM (`drizzle-orm/pg-core`)**:
- **Локально (Windows, без Docker):** **PGlite** (встроенный WASM PostgreSQL в процессе Node.js).
- **Облако / B2B:** стандартный **PostgreSQL** через `DATABASE_URL`.

### Ключевые таблицы
- `workspaces` (`id`, `name`) — в MVP один локальный `workspace_id = 'local'` (см. ADR-001).
- `projects` (`id`, `workspace_id`, `slug`, `name`, `settings_json`) — переключение проектов в UI работает с первого дня.
- `graph_nodes` (`id`, `project_id`, `type: goal | domain | feature | service`, `title`, `spec_path`, `auto_level: 0..5`, `human_level: 0..5`, `to_be_level: 0..5`, `drift_status: ok | warning | blocked`, `design_preview_url`, `design_board_url`, `design_artboard_url`, `pos_x`, `pos_y`, `version`, `updated_at`).
- `graph_edges` (`id`, `project_id`, `source_id`, `target_id`, `relation: blocks | depends_on | part_of`).
- `evidence_items` (`id`, `project_id`, `kind: issue | pr | commit | ci | test | design`, `external_id`, `url`, `status`, `payload_json`, `synced_at`).
- `evidence_node_links` (**Many-to-Many**: `evidence_id`, `node_id`, `project_id`, `link_source: deterministic | llm | manual`, `confidence`) — позволяет одному PR или коммиту затрагивать сразу несколько модулей и видеть реальный blast radius.

---

## 3. Двойная шкала готовности и детерминированные гейты

Чтобы исключить «обманчивую готовность» от AI-агентов, у каждой ноды есть **две независимые шкалы**:
1. **`auto_level` (L0–L5)** — вычисляется **только детерминированно** из фактов Git/CI (см. ADR-002):
   - `L0`: узел создан на графе.
   - `L1`: существует файл спеки (`spec_path`) в репозитории.
   - `L2`: открыт PR, привязанный к узлу (`[node:<id>]` или path-mapping).
   - `L3`: PR смержен в `main` и прошёл `typecheck`/build.
   - `L4`: в CI прошёл автотест/контракт с тегом `@node:<id>`.
   - `L5`: релизный тег / деплой в продакшен.
2. **`human_level` (L0–L5)** — выставляется **только человеком** после ручной проверки.

**Trust Gap:** если `auto_level > human_level`, карточка на графе подсвечивается бейджем «Ждёт проверки человеком». LLM-аудитор **никогда не повышает `auto_level`**, а выставляет только `drift_status = warning` с пояснением расхождений.

---

## 4. Универсальные интерфейсы адаптеров

Вся логика в `packages/core` зависит только от интерфейсов в `packages/shared`:
- `TrackerAdapter` — MVP: GitHub Projects v2 · v1: Linear, Jira.
- `RepoAdapter` — MVP: GitHub (PR, Commits, CI) · v1: GitLab, Local Git.
- `DesignAdapter` — MVP: **превью экрана + ссылки на доску и artboard** (приоритет: Builder.io Agent-Native; B2B: Figma Remote MCP). Редактирование UI внутри PDIG в MVP исключено.
- `AgentBridge` — встроенный MCP-сервер (`packages/mcp`) для `dsh`, Claude Code, Cursor.

---

## 5. UX-режим «Утренний срез» (Overnight Digest)

В React Flow (`packages/web`) поверх 3 слоёв (Стратегия -> Фичи/Зависимости -> Drawer доказательств) добавляется быстрый фильтр **«За ночь / с последнего визита»**:
- Подсвечивает только узлы, по которым были коммиты/PR за последние 12–24 часа.
- Показывает список `Trust Gap` (агент считает готовым, человек ещё не проверил) и `drift_status = warning`.
- Показывает заблокированные ветки (`blocks`), чтобы за 60 секунд выбрать приоритет на дневную итерацию.
