# PDIG `packages/web` — Interactive UX Prototype

Standalone frontend prototype for `openspec/changes/001-ux-prototype` (ADR-004.5):
validating the morning "9:00 Overnight Digest" scenario on an interactive React Flow
graph before building the backend. No backend, no DB, no real GitHub calls — all mock.

## Stack

Vite · React 19 · TypeScript · Tailwind CSS · `@xyflow/react` · `lucide-react`

## Run

```bash
pnpm install
pnpm --filter web dev       # http://localhost:5173
pnpm --filter web typecheck # tsc --noEmit
pnpm --filter web build     # production build
```

## What is inside

- **Mock dataset** (`src/data/mockGraph.ts`): Main SaaS — 35 features / 4 domains /
  3 platform services / 12 overnight PR & commits (M:N `evidence_node_links`) /
  4 unmapped Judgement Inbox PRs; CanvasDesk — compact second project.
- **Custom nodes** (T3): `FeatureNode` (dual readiness bars, Trust Gap / Drift,
  active stream pill, PR count, UI thumbnail), collapsible `DomainGroupNode`,
  `PlatformServiceNode` + Mode C dock lane.
- **Layout modes** (T4): A — unified canvas; B — Product Tree ↔ Dependency Graph;
  C — Platform Dock with hover-revealed platform edges.
- **Top bar** (T5): project switcher, Overnight Digest / Trust Gap / Drift filters,
  Adoption Metrics pill (Deterministic Link Rate · Spec Coverage, ADR-004.3).
- **Layer 3 Side Drawer** (T6): Spec (mock YAML), PR & Commits (M:N + blast radius),
  UI Preview (thumbnail + board/artboard links), Set Human Level (L0–L5).
- **Judgement Inbox** (T7): approve/reject LLM-suggested links; approvals update the
  graph state and the Adoption pill.

Dragged node positions are preserved across filter/toggle recomputes
(AGENTS.md invariant 6 — pinned coordinates are never overwritten).
