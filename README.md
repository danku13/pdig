# PDIG — Product Delivery Intelligence Graph

**Visual multi-layer Control Panel for solo founders and product teams running parallel AI coding agents.**

PDIG (Node.js + TypeScript + React Flow) connects **product strategy** (User Story Map + Ishikawa domains), **feature architecture** (readiness `L0–L5`, blockers, drift), **UI editors** (Builder.io Agent-Native, Figma MCP), and **live code execution** (GitHub Projects, PRs, Commits, CI) into a single directed acyclic graph (DAG).

---

## Architecture Overview

![PDIG MVP Architecture](docs/architecture/pdig-architecture.svg)

- **Archify IR source**: [`docs/architecture/pdig.architecture.json`](docs/architecture/pdig.architecture.json) (Archify v3.3 `architecture` schema — render interactive HTML locally via `node <archify>/bin/archify.mjs finalize architecture docs/architecture/pdig.architecture.json docs/architecture/pdig-architecture.html --quality showcase`)
- **Full MVP Architecture Spec**: [`docs/ARCHITECTURE_MVP.md`](docs/ARCHITECTURE_MVP.md)

---

## Key Capabilities

- **3-Layer Semantic Zoom**:
  - **Layer 1 (Strategy)**: Release backbone (USM) and functional branches (Ishikawa domains).
  - **Layer 2 (Architecture & Features)**: Feature cards with live `L0–L5` readiness rollup, typed dependencies (`blocks` / `depends_on`), active AI stream badges, and drift alerts.
  - **Layer 3 (Execution Evidence)**: Side Drawer displaying linked Issues, Pull Requests, Commits, CI checks, and UI design previews without cluttering the canvas.
- **Multi-Tenant & Project Switching**: Built-in `Workspace -> Project` isolation (`project_id`) with RBAC (`Owner`, `Editor`, `Viewer`) and dual-DB support via Drizzle ORM (SQLite local-first on Windows / PostgreSQL for B2B).
- **Universal Adapter Interfaces**:
  - `TrackerAdapter` — MVP: GitHub Projects v2 · v1: Linear, Jira
  - `RepoAdapter` — MVP: GitHub (PR, Commits, CI) · v1: GitLab, Local Git
  - `DesignAdapter` — Priority: Builder.io Agent-Native Design (MCP/A2A) · B2B: Figma Remote MCP + Code Connect
  - `AgentBridge` — Built-in MCP server for `dsh` (DeepSeek Harness), Claude Code, Cursor, and Codex

---

## Planned Monorepo Structure

```text
pdig/
├── docs/
│   ├── ARCHITECTURE_MVP.md
│   └── architecture/
│       ├── pdig.architecture.json   # Archify IR source
│       └── pdig-architecture.svg    # Rendered SVG for README
├── packages/
│   ├── shared/                      # Zod schemas & Adapter interfaces
│   ├── db/                          # Drizzle ORM (SQLite / Postgres) + RBAC
│   ├── core/                        # DAG Rollup Engine, Auto-Linker, Drift Auditor
│   ├── connectors/
│   │   ├── github/                  # TrackerAdapter + RepoAdapter (MVP)
│   │   ├── agent-native/            # DesignAdapter (Priority MVP)
│   │   └── figma-mcp/               # DesignAdapter (B2B v1)
│   ├── api/                         # Fastify/Hono REST + WebSocket (project_id rooms)
│   ├── mcp/                         # MCP Server for AI coding agents
│   └── web/                         # React + React Flow + Tailwind Control Panel
└── pnpm-workspace.yaml
```

---

## Roadmap

- **Phase 1 (Days 1–7)**: Monorepo scaffold, Drizzle schema (`Workspace`, `Project`, `GraphNode`, `GraphEdge`, `EvidenceItem`), RBAC, Fastify/Hono + WS, React Flow canvas with Project Switcher.
- **Phase 2 (Weeks 2–4)**: `GitHubAdapter` + `Auto-Linker` + `Rollup Engine`, `AgentNativeAdapter` (UI preview & parity), `packages/mcp` bridge for `dsh`.
- **Phase 3 (B2B v1)**: `FigmaAdapter` (Remote MCP + Code Connect), Linear/Jira adapters, PostgreSQL cloud deployment.
