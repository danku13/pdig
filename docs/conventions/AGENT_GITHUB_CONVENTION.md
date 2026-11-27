# AGENT_GITHUB_CONVENTION.md (шаблон `github.md` для внешних репозиториев)

Скопируйте этот файл в любой репозиторий, подключённый к **PDIG**, чтобы все AI-агенты (облачные и локальные) соблюдали детерминированную конвенцию трассировки.

---

## 1. Именование веток и Pull Requests

- **Ветка:** `<type>/<node-id>-<short-slug>`
  - Пример: `feat/billing-webhooks-stripe-retry`
- **Заголовок PR:** обязан содержать минимум один тег узла графа `[node:<id>]`.
  - Если PR затрагивает несколько модулей (Many-to-Many), укажите все:
    `feat: add webhook idempotency [node:billing-webhooks] [node:auth-limits]`
- **Описание PR:** добавьте блок:
  ```markdown
  ### PDIG Traceability
  - Nodes: `[node:billing-webhooks]`, `[node:auth-limits]`
  - Spec: `openspec/changes/<change-id>/proposal.md`
  - Target Gate: `L3` (or `L4` with `@node:billing-webhooks` tests)
  ```

## 2. Именование коммитов

- Используйте Conventional Commits с опциональным тегом узла для точной привязки:
  `feat(billing): handle invoice.payment_failed [node:billing-webhooks]`

## 3. Тегирование автотестов (для гейта L4)

- Чтобы PDIG автоматически поднял `auto_level` узла до **L4**, помечайте ключевые E2E/контрактные тесты тегом `@node:<id>` в названии `describe` или `it`:
  ```typescript
  it('handles duplicate Stripe webhook idempotently @node:billing-webhooks', async () => {
    // ...
  });
  ```

## 4. Правила маппинга путей (опционально)

- В корне целевого репозитория можно положить `pdig.mapping.json` для автоматической привязки по путям файлов:
  ```json
  {
    "packages/billing/**": ["billing-core"],
    "packages/auth/**": ["auth-core"]
  }
  ```
