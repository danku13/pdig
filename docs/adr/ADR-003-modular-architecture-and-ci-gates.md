# ADR-003: Модульная архитектура и CI-верификация графа зависимостей

- **Статус:** Принято
- **Контекст:** При разработке силами 4+2 AI-агентов кодовая база быстро накапливает скрытые циклические зависимости и нарушения слоёв (например, `core` начинает импортировать конкретный коннектор `github` или `web` лезет напрямую в `db`).

## Решение

Зафиксировать строгую модульную иерархию пакетов и сделать **скрипты архитектурной верификации обязательным тестом в CI (GitHub Actions)** на каждый PR.

## Матрица разрешённых зависимостей (DAG пакетов)

- `packages/shared` -> **0 внутренних зависимостей** (только типы, Zod-схемы, интерфейсы адаптеров).
- `packages/db` -> только `packages/shared`.
- `packages/core` -> только `packages/shared` (запрещён импорт `db`, `api`, `web` и любых `connectors/*`).
- `packages/connectors/*` -> только `packages/shared` (коннекторы не знают друг о друге).
- `packages/api` -> `shared`, `db`, `core`, `connectors/*` (точка сборки Dependency Injection).
- `packages/mcp` -> `shared`, `db`, `core`, `connectors/*`.
- `packages/web` -> только `packages/shared` (никаких импортов серверного кода).

## Обязательные скрипты верификации (в `package.json` и CI)

Каждый PR обязан проходить 4 автоматических архитектурных гейта:
1. `pnpm arch:cycles` — поиск циклических зависимостей внутри и между пакетами (инструмент: **`dpdm`** или **`madge --circular`**). Падает с кодом 1 при любом цикле.
2. `pnpm arch:boundaries` — проверка соблюдения матрицы слоёв (инструмент: **`dependency-cruiser`** с конфигом `.dependency-cruiser.cjs`). Блокирует любые запрещённые импорты (например, `core -> connectors/github`).
3. `pnpm -r typecheck` — строгая проверка типов TypeScript across workspace.
4. `pnpm test:dag` — unit-тесты ядра (`packages/core`), проверяющие, что `Rollup Engine` блокирует циклы в пользовательском графе и детерминированно считает `auto_level`.

## Интеграция в GitHub Actions

В `.github/workflows/ci.yml` джоба `architecture-gates` запускается на каждый `pull_request` и `push` в `main`. PR не может быть смержен при падении `arch:cycles` или `arch:boundaries`.
