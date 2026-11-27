# Tasks: 001-ux-prototype (Ready for Cloud Coding Agent)

Execute strictly inside `packages/web` (plus root `pnpm-workspace.yaml` / `package.json` if not yet initialized). Do NOT create backend or DB packages in this PR.

- [ ] **T1. Scaffold `packages/web`**: Initialize Vite + React 19 + TypeScript + Tailwind CSS + `@xyflow/react` + `lucide-react`.
- [ ] **T2. Mock Dataset (`src/data/mockGraph.ts`)**: Create typed mock data with 35 features across 4 domains (`onboarding`, `core`, `billing`, `analytics`), 3 shared platform services (`auth-core`, `db-layer`, `event-bus`), M:N `evidence_node_links` (12 overnight PRs/commits), dual readiness (`auto_level` vs `human_level`), `drift_status`, and 4 unmapped PR items for `Judgement Inbox`.
- [ ] **T3. Custom React Flow Nodes**:
  - `FeatureNode`: Title, dual readiness bar (`Auto L3` vs `Human L2` + Trust Gap badge), `drift` red border, active stream pill (`Cloud #2` / `dsh #5`), PR count badge, mini UI thumbnail indicator.
  - `DomainGroupNode`: Collapsible domain container (Ishikawa rib / USM stage).
  - `PlatformServiceNode`: Compact horizontal card for shared infra.
- [ ] **T4. Layout Mode Switcher (A / B / C)**:
  - `Mode A`: Unified graph showing all nodes and edges.
  - `Mode B`: Toggle between `Product Tree` (nested stages/domains, no cross-edges) and `Dependency Graph` (focused on `blocks` edges).
  - `Mode C`: Top area for Domains/Features + fixed bottom `Platform Dock` swimlane; edges to Platform Dock are hidden by default and revealed on node hover/select.
- [ ] **T5. Top Control Bar**: Project Switcher (mock: `Main SaaS` / `CanvasDesk`), `Overnight Digest` toggle filter, `Trust Gap Only` filter, `Drift Only` filter, `Judgement Inbox (4)` button, and compact **Adoption Metrics pill** (`Deterministic: 88% | Specs: 91%`).
- [ ] **T6. Layer 3 Side Drawer**: Clicking any `FeatureNode` opens a right drawer with tabs: `Spec` (renders mock YAML with `id`, `aliases`, `modules` + Markdown), `PR & Commits` (M:N list with blast-radius tags), `UI Preview` (mock screenshot + links to Board & Artboard), plus interactive `Set Human Level (L0–L5)` buttons.
- [ ] **T7. Judgement Inbox Modal/Drawer**: Displays 4 LLM-suggested PR-to-Node links with confidence % and working `Approve` (adds link to graph state & updates Adoption %) / `Reject` buttons.
- [ ] **T8. Verification**: Run `pnpm --filter web build` and `pnpm --filter web typecheck` with zero errors. Open a Draft PR with `[node:ux-prototype]`.
