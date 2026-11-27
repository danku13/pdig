# AGENTS.md — PDIG (Product Delivery Intelligence Graph)

This file defines the mandatory operating protocol for all AI coding agents (4 Cloud streams + 2 Local `dsh` streams) working in `danku13/pdig`.

---

## 1. Spec-Driven Development: OpenSpec Workflow

All non-trivial changes MUST follow the **OpenSpec** lifecycle before any implementation code is written.

### Directory Contract
- `openspec/specs/<domain>/spec.md` — **Source of Truth** for current behavior, contracts, and acceptance scenarios.
- `openspec/changes/<change-id>/` — Active change proposals (one folder per feature or architectural delta):
  - `proposal.md` — Problem, JTBD, scope, anti-scope, and Go/No-Go criteria.
  - `design.md` — Data model, API/Adapter contracts, trade-offs.
  - `tasks.md` — Atomic checklist mapped to packages (`shared`, `db`, `core`, `connectors/*`, `api`, `mcp`, `web`).
  - `specs/<domain>/spec.md` — Delta spec (`ADDED` / `MODIFIED` / `REMOVED` requirements).

### Mandatory Execution Loop
1. **Read first**: Read `docs/ARCHITECTURE_MVP.md`, relevant `openspec/specs/`, and this `AGENTS.md`.
2. **Propose**: Create or update `openspec/changes/<change-id>/` before touching `packages/`.
3. **Implement**: Execute tasks strictly within the scoped package(s). Do not modify unrelated domains.
4. **Verify**: Run typecheck, unit tests, and Drift Audit (`git diff` vs `openspec/changes/<change-id>/`).
5. **Archive**: On PR merge, fold spec deltas into `openspec/specs/` and archive the change folder.

---

## 2. Parallel Agent Protocol (4 Cloud + 2 Local `dsh`)

- **Branch naming**: `feat/<node-id>-<short-slug>` or `fix/<node-id>-<short-slug>` (used by PDIG Auto-Linker).
- **Pull Requests**: Cloud agents MUST open **Draft PRs** referencing `[node:<id>]` and the `openspec/changes/<change-id>/` path. Direct pushes to `main` are forbidden.
- **Package ownership per stream**: Do not edit `packages/shared` contracts and `packages/web` UI in the same uncoordinated PR unless explicitly scoped in `tasks.md`.
- **Local `dsh` Auditor role**: Every cloud PR must pass a Spec-to-Code Drift check against `openspec/specs/` and the invariants below before merge.

---

## 3. Architectural Invariants (Non-Negotiable)

1. **Multi-Tenant Isolation**: Every database table (except `users` and `workspaces`), API route, and WebSocket room MUST enforce `project_id` scoping and RBAC (`owner | editor | viewer`).
2. **Strict Adapter Boundary**: `packages/core` MUST ONLY depend on interfaces in `packages/shared` (`TrackerAdapter`, `RepoAdapter`, `DesignAdapter`). Never import concrete connectors (`github`, `agent-native`, `figma-mcp`) inside `core` or `web`.
3. **Dual-DB Compatibility**: `packages/db` (Drizzle ORM) MUST remain compatible with both local **SQLite** (Windows native, zero Docker) and **PostgreSQL** (multi-user B2B). Avoid DB-specific SQL unless abstracted.
4. **Layout Preservation**: Sync jobs from trackers, repos, or design tools MUST NEVER overwrite user-pinned `(x, y)` coordinates on existing `GraphNode` records. Auto-layout applies only to newly created nodes.
5. **No Canvas Noise**: Commits, PRs, CI runs, and design previews MUST be stored as `EvidenceItem` records (Layer 3 Drawer), never as top-level graph nodes.
6. **Optimistic Concurrency**: Node position and metadata updates MUST validate `version` to prevent silent overwrites in multi-user sessions.

---

## 4. Verification Gates (Before Marking PR Ready)

- `pnpm -r typecheck` passes with zero errors.
- `pnpm -r test` passes (especially `packages/core` Rollup Engine & Auto-Linker unit tests).
- No circular dependencies in DAG validation or package imports.
- Spec-to-Code Drift check confirms zero undocumented schema or contract changes.
