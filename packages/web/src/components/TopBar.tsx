import { FileCheck2, Inbox, MoonStar, ShieldAlert, TrendingUp, TriangleAlert, Workflow } from "lucide-react";
import type { ReactNode } from "react";
import type { ModeBView, Project, ProjectId, UiMode } from "../types";
import type { LayoutFilters } from "../lib/layout";
import type { Adoption } from "../lib/selectors";

interface TopBarProps {
  projects: Project[];
  activeProject: Project;
  onSelectProject: (id: ProjectId) => void;
  mode: UiMode;
  onSelectMode: (mode: UiMode) => void;
  view: ModeBView;
  onSelectView: (view: ModeBView) => void;
  filters: LayoutFilters;
  onToggleFilter: (filter: keyof LayoutFilters) => void;
  adoption: Adoption;
  inboxCount: number;
  onOpenInbox: () => void;
}

const MODES: Array<{ id: UiMode; label: string; hint: string }> = [
  { id: "A", label: "A · Единый холст", hint: "Режим A (Unified Canvas): все домены, фичи и сквозные сервисы на одном графе" },
  { id: "B", label: "B · 2 вида", hint: "Режим B (2 Views): Product Tree ↔ Dependency Graph" },
  { id: "C", label: "C · Платформенный док", hint: "Режим C (Platform Dock): сервисы в нижнем доке, связи видны при hover" },
];

function FilterChip({ active, label, icon, onClick, title }: { active: boolean; label: string; icon: ReactNode; onClick: () => void; title: string }) {
  return (
    <button
      title={title}
      onClick={onClick}
      className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-medium transition-colors ${
        active ? "border-slate-900 bg-slate-900 text-white" : "border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50"
      }`}
    >
      {icon}
      {label}
    </button>
  );
}

export function TopBar({
  projects,
  activeProject,
  onSelectProject,
  mode,
  onSelectMode,
  view,
  onSelectView,
  filters,
  onToggleFilter,
  adoption,
  inboxCount,
  onOpenInbox,
}: TopBarProps) {
  return (
    <header className="z-30 border-b border-slate-200 bg-white">
      <div className="flex h-12 items-center gap-3 px-4">
        <div className="flex items-center gap-2">
          <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Workflow size={16} />
          </span>
          <div className="leading-none">
            <div className="text-sm font-bold tracking-tight text-slate-900">PDIG</div>
            <div className="text-[9px] font-medium text-slate-400">UX Prototype · 001-ux-prototype</div>
          </div>
        </div>

        <div className="ml-2 flex items-center gap-1.5" title="Переключение проекта (ADR-001: всё скоупится по project_id)">
          <span className="text-[10px] font-medium uppercase tracking-wide text-slate-400">Проект</span>
          <select
            value={activeProject.id}
            onChange={(e) => onSelectProject(e.target.value as ProjectId)}
            className="rounded-lg border border-slate-200 bg-slate-50 px-2 py-1 text-xs font-semibold text-slate-700 outline-none hover:border-slate-300"
          >
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
        </div>

        <div className="ml-auto flex items-center gap-2.5">
          <div
            title="Adoption Bar (ADR-004.3): Deterministic Link Rate — доля артефактов, привязанных без LLM; Spec Coverage — доля фич с валидной YAML-шапкой"
            className="flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-3 py-1 text-[11px] font-semibold text-emerald-800"
          >
            <TrendingUp size={12} className="text-emerald-600" />
            <span>
              Deterministic <span className="tabular-nums">{adoption.detRate}%</span>
            </span>
            <span className="text-emerald-300">|</span>
            <span className="flex items-center gap-1">
              <FileCheck2 size={12} className="text-emerald-600" />
              Specs <span className="tabular-nums">{adoption.specRate}%</span>
            </span>
          </div>

          <button
            onClick={onOpenInbox}
            className="relative flex items-center gap-1.5 rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
          >
            <Inbox size={14} />
            Judgement Inbox
            {inboxCount > 0 && (
              <span className="absolute -right-1.5 -top-1.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-500 px-1 text-[10px] font-bold text-white">
                {inboxCount}
              </span>
            )}
          </button>
        </div>
      </div>

      <div className="flex h-11 items-center gap-2 border-t border-slate-100 bg-slate-50/60 px-4">
        <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5">
          {MODES.map((m) => (
            <button
              key={m.id}
              title={m.hint}
              onClick={() => onSelectMode(m.id)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold transition-colors ${
                mode === m.id ? "bg-slate-900 text-white" : "text-slate-600 hover:bg-slate-100"
              }`}
            >
              {m.label}
            </button>
          ))}
        </div>

        {mode === "B" && (
          <div className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white p-0.5" title="Режим B: переключение двух видов на тех же данных">
            {(
              [
                { id: "tree", label: "Product Tree (USM)" },
                { id: "deps", label: "Dependency Graph" },
              ] as Array<{ id: ModeBView; label: string }>
            ).map((v) => (
              <button
                key={v.id}
                onClick={() => onSelectView(v.id)}
                className={`rounded-md px-2.5 py-1 text-xs font-medium transition-colors ${
                  view === v.id ? "bg-violet-600 text-white" : "text-slate-600 hover:bg-slate-100"
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>
        )}

        <span className="mx-1 h-5 w-px bg-slate-200" />

        <FilterChip
          active={filters.digest}
          label="За ночь"
          title="Overnight Digest: подсветить только узлы, изменённые за ночь"
          icon={<MoonStar size={13} className={filters.digest ? "text-amber-300" : "text-amber-500"} />}
          onClick={() => onToggleFilter("digest")}
        />
        <FilterChip
          active={filters.trust}
          label="Trust Gap"
          title="Только узлы, где auto_level > human_level"
          icon={<ShieldAlert size={13} className={filters.trust ? "text-amber-300" : "text-amber-500"} />}
          onClick={() => onToggleFilter("trust")}
        />
        <FilterChip
          active={filters.drift}
          label="Drift"
          title="Только узлы с drift_status = warning / blocked"
          icon={<TriangleAlert size={13} className={filters.drift ? "text-red-300" : "text-red-500"} />}
          onClick={() => onToggleFilter("drift")}
        />

        <span className="ml-auto text-[10px] font-medium text-slate-400">
          {activeProject.features.length} фич · {activeProject.services.length} сервиса · {activeProject.evidence.length} артефактов за ночь
        </span>
      </div>
    </header>
  );
}
