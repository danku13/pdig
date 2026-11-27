# AGENTS.md — PDIG (Product Delivery Intelligence Graph)

This file defines the mandatory operating protocol for all AI coding agents (4 Cloud streams + 2 Local `dsh` streams) working in `danku13/pdig`.

---

## 1. Mandatory Reading & ADRs

Before writing any code, every agent MUST read:
- `docs/ARCHITECTURE_MVP.md`
- `docs/adr/ADR-001-multi-tenant-and-multi-user.md`
- `docs/adr/ADR-002-deterministic-gates-and-auto-linker.md`
- `docs/adr/ADR-003-modular-architecture-and-ci-gates.md`
- `docs/adr/ADR-004-openspec-capability-dag-and-preset.md`
- `docs/conventions/AGENT_GITHUB_CONVENTION.md`

---

## 2. Spec-Driven Development: OpenSpec Workflow (Compiled Capability DAG)

All non-trivial changes MUST follow the **OpenSpec** lifecycle before any implementation code is written:
- `openspec/specs/<domain>/<feature>.md` — Source of Truth for current behavior and contracts. Every spec file MUST include the 6-field YAML frontmatter (`id`, `stage`, `domain`, `depends_on`, `modules`, `to_be`) per ADR-004 so the product graph compiles deterministically.
- `openspec/changes/<change-id>/` — Active change proposal (`proposal.md`, `design.md`, `tasks.md`, `specs/<domain>/spec.md`).
- Loop: **Read -> Propose -> Implement (scoped package only) -> Verify (CI + Drift Audit) -> Archive**.

---

## 3. Parallel Agent Protocol (4 Cloud + 2 Local `dsh`)

- Follow `docs/conventions/AGENT_GITHUB_CONVENTION.md` for branch names (`feat/<node-id>-<slug>`), PR tags (`[node:<id>]`), and test tags (`@node:<id>`).
- Cloud agents MUST open **Draft PRs**. Direct pushes to `main` are forbidden.
- Every cloud PR must pass a local `dsh` Spec-to-Code Drift check before merge.

---

## 4. Non-Negotiable Architectural Invariants

1. **Multi-Tenant Guardrails (ADR-001):** Every domain table, API route, core function (`ctx: RequestContext`), and WebSocket room (`project:<id>`) MUST be scoped by `project_id`. No global singleton project state.
2. **Single Postgres Schema (PGlite + PostgreSQL):** `packages/db` uses **Drizzle `pg-core`** only (PGlite locally on Windows, PostgreSQL in cloud). Never introduce SQLite-specific schemas.
3. **Many-to-Many Evidence & Dual Readiness (ADR-002):** Link evidence via `evidence_node_links` (M:N). `auto_level` (L0–L5) is computed strictly deterministically from Git/CI artifacts; `human_level` is set only by humans; LLM only flags `drift_status`.
4. **OpenSpec-Compiled DAG & Judgement Inbox (ADR-004):** Graph topology is compiled from `openspec/specs/` YAML frontmatter and `pdig.mapping.json`. Unmapped PRs/commits classified by background Batch API / CPU LLM MUST go to the **Judgement Inbox** (`link_source = 'llm'`) for human approval, never silently overwriting deterministic links.
5. **Strict Modular Boundaries (ADR-003):** `packages/shared` has 0 internal deps; `packages/core` imports ONLY `packages/shared`; `packages/web` imports ONLY `packages/shared`.
6. **Layout Preservation:** Sync jobs MUST NEVER overwrite user-pinned `(x, y)` coordinates on existing `graph_nodes`.
7. **MVP Design Scope:** `DesignAdapter` provides preview thumbnails + deep links to board/artboard only. No embedded UI editor in MVP.

---

## 5. Mandatory Verification Gates (CI & Local)

Every PR MUST pass before review:
- `pnpm arch:cycles` — zero circular dependencies (`dpdm` / `madge`).
- `pnpm arch:boundaries` — zero layer violations (`dependency-cruiser`).
- `pnpm -r typecheck` — zero TypeScript errors.
- `pnpm -r test` — all unit tests pass (including `test:dag` and deterministic gate tests).
