import { memo } from "react";
import { ChevronDown, ShieldAlert, Zap } from "lucide-react";
import type { NodeProps } from "@xyflow/react";
import type { DomainGroupNodeType } from "../lib/layout";
import { DOMAIN_STYLES } from "../data/mockGraph";

/** Collapsible domain container (Ishikawa rib / USM stage band). */
function DomainGroupNodeInner({ data }: NodeProps<DomainGroupNodeType>) {
  const { domain, count, overnightCount, gapCount, collapsed, dim, width, height, onToggleCollapse } = data;
  const styles = DOMAIN_STYLES[domain.id] ?? DOMAIN_STYLES.core;

  return (
    <div style={{ width, height }} className={`rounded-2xl border-2 ${styles.border} ${styles.headerBg} ${dim ? "opacity-25 saturate-50" : ""}`}>
      <div className="flex items-center gap-2 px-3 py-2">
        <button
          title={collapsed ? "Развернуть домен" : "Свернуть домен"}
          onClick={(e) => {
            e.stopPropagation();
            onToggleCollapse(domain.id);
          }}
          className="flex h-5 w-5 shrink-0 items-center justify-center rounded bg-white/70 text-slate-500 hover:bg-white"
        >
          <ChevronDown size={12} className={`transition-transform ${collapsed ? "-rotate-90" : ""}`} />
        </button>
        <span className={`h-2 w-2 shrink-0 rounded-full ${styles.dot}`} />
        <div className="min-w-0 flex-1">
          <div className="truncate text-[13px] font-bold leading-tight text-slate-800">{domain.title}</div>
          <div className="truncate text-[9px] text-slate-500">{domain.hint}</div>
        </div>
        <div className="flex shrink-0 items-center gap-1">
          {overnightCount > 0 && (
            <span
              title={`${overnightCount} фич изменено за ночь`}
              className="flex items-center gap-0.5 rounded bg-amber-100 px-1 text-[9px] font-semibold text-amber-700"
            >
              <Zap size={10} />
              {overnightCount}
            </span>
          )}
          {gapCount > 0 && (
            <span
              title={`${gapCount} фич с Trust Gap (auto > human)`}
              className="flex items-center gap-0.5 rounded bg-white/80 px-1 text-[9px] font-semibold text-amber-600 ring-1 ring-amber-200"
            >
              <ShieldAlert size={10} />
              {gapCount}
            </span>
          )}
          <span title={`${count} фич в домене`} className="rounded bg-white/80 px-1.5 text-[10px] font-semibold text-slate-600">
            {count}
          </span>
        </div>
      </div>
      {!collapsed && <div className="mx-3 h-px bg-slate-200/70" />}
    </div>
  );
}

export const DomainGroupNode = memo(DomainGroupNodeInner);
