import { useMemo } from "react";
import { useReactFlow } from "@xyflow/react";
import { Panel } from "@xyflow/react";
import { ArrowRight, Ban, ChevronDown, MoonStar, ShieldAlert, TriangleAlert, Zap } from "lucide-react";
import type { DomainId, StreamId } from "../types";
import { DOMAIN_STYLES, OVERNIGHT_WINDOW_LABEL, STREAM_LABEL, STREAM_STYLES } from "../data/mockGraph";
import type { BlocksPair } from "../lib/selectors";

export interface DigestItem {
  id: string;
  title: string;
  domain: DomainId;
  prCount: number;
  stream?: StreamId;
  gap: boolean;
  drift: boolean;
}

export interface DigestStats {
  evidence: number;
  changed: number;
  trustGaps: number;
  drifts: number;
}

interface OvernightDigestPanelProps {
  stats: DigestStats;
  items: DigestItem[];
  blocks: BlocksPair[];
  collapsed: boolean;
  onToggleCollapse: () => void;
  onFocusNode: (id: string) => void;
}

/** Overnight Digest panel — «утро 9:00» сценарий (proposal.md, ARCHITECTURE §5). */
export function OvernightDigestPanel({ stats, items, blocks, collapsed, onToggleCollapse, onFocusNode }: OvernightDigestPanelProps) {
  const rf = useReactFlow();

  const focus = (id: string) => {
    onFocusNode(id);
    void rf.fitView({ nodes: [{ id }], duration: 420, maxZoom: 1, padding: 0.6 });
  };

  const sorted = useMemo(() => [...items].sort((a, b) => b.prCount - a.prCount), [items]);

  return (
    <Panel position="top-left" className="!m-3 w-[300px]">
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white/95 shadow-card backdrop-blur">
        <button onClick={onToggleCollapse} className="flex w-full items-center gap-2 px-3 py-2 hover:bg-slate-50">
          <MoonStar size={14} className="text-amber-500" />
          <span className="text-xs font-bold text-slate-800">Overnight Digest</span>
          <span className="truncate text-[9px] text-slate-400">{OVERNIGHT_WINDOW_LABEL}</span>
          <ChevronDown size={13} className={`ml-auto text-slate-400 transition-transform ${collapsed ? "-rotate-90" : ""}`} />
        </button>

        {!collapsed && (
          <div className="border-t border-slate-100">
            <div className="grid grid-cols-2 gap-1.5 px-3 py-2 text-[10px]">
              <div className="rounded-lg bg-slate-50 px-2 py-1.5" title="PR/коммитов за ночь (ночные артефакты)">
                <div className="font-bold tabular-nums text-slate-800">{stats.evidence}</div>
                <div className="text-slate-400">артефактов</div>
              </div>
              <div className="rounded-lg bg-sky-50 px-2 py-1.5" title="Узлов графа с ночными изменениями">
                <div className="font-bold tabular-nums text-sky-700">{stats.changed}</div>
                <div className="text-sky-400">узлов изменено</div>
              </div>
              <div className="rounded-lg bg-amber-50 px-2 py-1.5" title="Trust Gap: auto_level > human_level">
                <div className="flex items-center gap-1 font-bold tabular-nums text-amber-700">
                  <ShieldAlert size={11} />
                  {stats.trustGaps}
                </div>
                <div className="text-amber-400">Trust Gap</div>
              </div>
              <div className="rounded-lg bg-red-50 px-2 py-1.5" title="drift_status = warning / blocked">
                <div className="flex items-center gap-1 font-bold tabular-nums text-red-600">
                  <TriangleAlert size={11} />
                  {stats.drifts}
                </div>
                <div className="text-red-400">Drift</div>
              </div>
            </div>

            <div className="pdig-scroll max-h-56 overflow-y-auto border-t border-slate-100">
              {sorted.length === 0 && <div className="px-3 py-3 text-[11px] text-slate-400">Ночных изменений нет.</div>}
              {sorted.map((item) => {
                const styles = DOMAIN_STYLES[item.domain] ?? DOMAIN_STYLES.core;
                return (
                  <button
                    key={item.id}
                    onClick={() => focus(item.id)}
                    className="flex w-full items-center gap-1.5 px-3 py-1.5 text-left hover:bg-slate-50"
                    title={`${item.title} — открыть Layer 3 Drawer`}
                  >
                    <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`} />
                    <span className="truncate text-[11px] font-medium text-slate-700">{item.title}</span>
                    {item.gap && <ShieldAlert size={10} className="shrink-0 text-amber-500" />}
                    {item.drift && <TriangleAlert size={10} className="shrink-0 text-red-500" />}
                    {item.stream && (
                      <span className={`shrink-0 rounded-full px-1 text-[8px] font-semibold ring-1 ${STREAM_STYLES[item.stream]}`}>
                        {STREAM_LABEL[item.stream]}
                      </span>
                    )}
                    <span className="ml-auto flex shrink-0 items-center gap-0.5 text-[9px] font-semibold text-slate-400">
                      <Zap size={9} className="text-amber-400" />
                      {item.prCount}
                    </span>
                  </button>
                );
              })}
            </div>

            {blocks.length > 0 && (
              <div className="border-t border-slate-100 px-3 py-2">
                <div className="mb-1 flex items-center gap-1 text-[9px] font-bold uppercase tracking-wide text-slate-400">
                  <Ban size={10} className="text-red-400" />
                  Заблокированные ветки
                </div>
                {blocks.map((b) => (
                  <button
                    key={`${b.sourceId}-${b.targetId}`}
                    onClick={() => focus(b.sourceId)}
                    className="flex w-full items-center gap-1 py-0.5 text-left text-[10px] text-slate-500 hover:text-red-600"
                    title="Открыть блокирующий узел"
                  >
                    <span className="truncate">{b.sourceTitle}</span>
                    <ArrowRight size={10} className="shrink-0 text-red-400" />
                    <span className="truncate">{b.targetTitle}</span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </Panel>
  );
}
