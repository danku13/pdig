# Product Delivery Intelligence Graph (PDIG) — MVP Architecture

**Product Delivery Intelligence Graph (PDIG)** — это многослойная визуальная система управления разработкой (Node.js + React Flow), которая объединяет продуктовую стратегию (Исикава + USM), архитектуру фич (уровни `L0–L5`), UI-редакторы и реальный статус кода (PR, CI, коммиты) в едином направленном графе (DAG).

В архитектуру с первого дня заложены **мультипроектность, многопользовательский режим (RBAC)** и универсальные TypeScript-интерфейсы адаптеров для масштабирования от соло-фаундера до B2B-команд.

## 1. Обзор и карта архитектуры

```plantuml
@startmindmap
* Product Delivery Intelligence Graph (MVP)
** Мультиарендность (Multi-Tenant)
*** Workspace (Организация / Соло-профиль)
*** Project (Изолированный продукт + коннекторы)
*** RBAC (Owner, Editor, Viewer)
** 3 слоя графа (React Flow + Semantic Zoom)
*** Слой 1: Стратегия (Хребет USM / Ветки Исикавы)
*** Слой 2: Фичи и зависимости (L0-L5, Блокеры, Дрифт)
*** Слой 3: Исполнение (Drawer: PR, Коммиты, CI, Дизайн)
** Универсальные адаптеры (Core Interfaces)
*** TrackerAdapter (MVP: GitHub Projects; v1: Linear, Jira)
*** RepoAdapter (MVP: GitHub; v1: GitLab, Local Git)
*** DesignAdapter (MVP: Builder.io Agent-Native; B2B: Figma MCP)
*** AgentBridge (MCP-сервер для dsh, Claude Code, Cursor)
@endmindmap
```

## 2. Модель данных и мультипроектность

Для одинакового запуска локально (Windows, соло-фаундер) и в облаке (B2B-команда) используется **Drizzle ORM** с единой схемой: **SQLite** для локального режима и **PostgreSQL** для многопользовательского сервера.

Ключевые сущности и изоляция данных:
- `Workspace` (`id`, `name`, `plan`) и `WorkspaceMember` (`workspace_id`, `user_id`, `role: owner | editor | viewer`) — контур авторизации и командного доступа.
- `Project` (`id`, `workspace_id`, `slug`, `name`, `settings_json`) — единица переключения в UI; все узлы, рёбра, коннекторы и зашифрованные токены строго привязаны к `project_id`.
- `GraphNode` (`id`, `project_id`, `type: goal | domain | feature | service`, `title`, `as_is: 0..5`, `to_be: 0..5`, `drift_status`, `spec_path`, `design_ref`, `pos_x`, `pos_y`, `version`) — смысловой узел с оптимистичной блокировкой (`version`) для многопользовательского редактирования.
- `GraphEdge` (`id`, `project_id`, `source_id`, `target_id`, `relation: blocks | depends_on | part_of`) — направленная связь с проверкой ацикличности (DAG).
- `EvidenceItem` (`id`, `project_id`, `node_id`, `kind: issue | pr | commit | ci | design`, `external_id`, `url`, `status`, `payload_json`) — привязанные факты из внешних систем, которые не засоряют холст и открываются на Слое 3.

## 3. Универсальные интерфейсы расширений

Вся бизнес-логика в `packages/core` работает только через контракты адаптеров. Добавление Jira, GitLab или Figma сводится к реализации одного класса без правки ядра и UI.

```typescript
export interface ProjectContext {
  workspaceId: string;
  projectId: string;
  credentials: Record<string, string>;
}

export interface TrackerAdapter {
  readonly provider: 'github_projects' | 'linear' | 'jira';
  syncWorkItems(ctx: ProjectContext): Promise<NormalizedWorkItem[]>;
}

export interface RepoAdapter {
  readonly provider: 'github' | 'gitlab' | 'local_git';
  syncPullRequests(ctx: ProjectContext): Promise<NormalizedPR[]>;
  getDiffForAudit(ctx: ProjectContext, prId: string): Promise<string>;
}

export interface DesignAdapter {
  readonly provider: 'agent_native' | 'figma_mcp';
  getPreview(ctx: ProjectContext, designRef: string): Promise<{ imageUrl: string; editorUrl: string }>;
  checkDesignParity(ctx: ProjectContext, designRef: string, repoPath: string): Promise<DriftReport>;
}
```

| Интерфейс | Реализация в MVP | Расширение в v1 / B2B | Протокол / Основа |
| :--- | :--- | :--- | :--- |
| `TrackerAdapter` | GitHub Projects v2 | Linear, Jira | GraphQL / REST API |
| `RepoAdapter` | GitHub (PR, Commits, CI) | GitLab, Local Git | REST / Octokit + Auto-Linker |
| `DesignAdapter` | Builder.io Agent-Native Design | Figma Remote MCP + Code Connect | MCP / A2A |
| `AgentBridge` | Встроенный MCP-сервер PDIG | Webhook / Headless Runner (`dsh`) | Model Context Protocol |

## 4. Стек, структура репозитория и компромиссы

Рекомендуемая структура монорепозитория (`pnpm workspaces`, Node.js 22+, TypeScript):

```text
pdig/
├── docs/ARCHITECTURE_MVP.md
├── packages/
│   ├── shared/              # Общие типы, схемы Zod, интерфейсы адаптеров
│   ├── db/                  # Drizzle ORM (SQLite / Postgres), миграции, RBAC
│   ├── core/                # DAG Rollup Engine, Auto-Linker, Drift Auditor
│   ├── connectors/
│   │   ├── github/          # TrackerAdapter + RepoAdapter (MVP)
│   │   ├── agent-native/    # DesignAdapter (MVP)
│   │   └── figma-mcp/       # DesignAdapter (B2B v1)
│   ├── api/                 # Fastify/Hono REST + WebSocket (live sync по project_id)
│   ├── mcp/                 # MCP-сервер для dsh, Claude Code, Cursor
│   └── web/                 # React + React Flow + Tailwind (Project Switcher + 3 Layers)
└── pnpm-workspace.yaml
```

Ключевые компромиссы:
- **Реалтайм**: WebSocket-комнаты по `project_id` + оптимистичная блокировка (`version`) вместо тяжёлого CRDT (Yjs) в MVP.
- **Авто-привязка кода (`Auto-Linker`)**: жёсткий маппинг по тегу ветки/PR (`[node:id]`) и путям папок (`src/domain/*`), LLM-классификатор — только как фолбэк.
- **Чистота графа**: коммиты, PR и дизайн-превью хранятся как `EvidenceItem` и раскрываются в Side Drawer (Слой 3), не перегружая холст.

## 5. План запуска MVP

### 7 дней (Каркас и мультипроектность)
1. Инициализировать `pnpm` монорепо, описать схему Drizzle (`Workspace`, `Project`, `GraphNode`, `GraphEdge`, `EvidenceItem`) и базовый RBAC.
2. Зафиксировать интерфейсы `TrackerAdapter`, `RepoAdapter`, `DesignAdapter` в `packages/shared` и поднять Fastify/Hono + WebSocket по `project_id`.
3. Собрать в `packages/web` переключатель проектов (`Project Switcher`) и базовый React Flow с сохранением координат `(x, y)`.

### 30 дней (Живой MVP)
1. Неделя 2: Реализовать `packages/connectors/github` + `Auto-Linker` + `Rollup Engine` (авто-расчёт `L0–L5` вверх по DAG).
2. Неделя 3: Подключить `packages/connectors/agent-native` (превью экрана + вкладка UI в Drawer) и `packages/mcp` для связи с `dsh`.
3. Неделя 4: Прогнать многопользовательский тест (2 роли + 2 проекта), обкатать на основном сервисе и подготовить `FigmaAdapter`.
