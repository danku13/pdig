import { memo } from "react";
import { GitPullRequest, Server, Zap } from "lucide-react";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import type { DockLaneNodeType, PlatformServiceNodeType } from "../lib/layout";

/** Compact horizontal card for shared infra (Auth Core / PGlite / Event Bus). */
function PlatformServiceNodeInner({ data }: NodeProps<PlatformServiceNodeType>) {
  const { service, prCount, overnight, dim, uiSelected } = data;
  return (
    <div
      className={`flex h-[64px] w-[330px] items-center gap-2.5 rounded-xl border border-slate-200 bg-white p-2.5 shadow-card ${
        uiSelected ? "ring-2 ring-slate-900" : ""
      } ${dim ? "opacity-20 saturate-50" : ""}`}
    >
      <Handle type="target" position={Position.Top} id="t" isConnectable={false} />
      <Handle type="source" position={Position.Bottom} id="b" isConnectable={false} />
      <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-violet-50 text-violet-600">
        <Server size={16} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="truncate text-[13px] font-bold leading-tight text-slate-800">{service.title}</div>
        <div className="truncate text-[10px] text-slate-500">{service.subtitle}</div>
      </div>
      <div className="flex shrink-0 items-center gap-1">
        {overnight && (
          <span title="Изменения за ночь" className="flex items-center gap-0.5 rounded bg-amber-100 px-1 text-[9px] font-semibold text-amber-700">
            <Zap size={10} />
          </span>
        )}
        {prCount > 0 && (
          <span title={`${prCount} связанных PR/коммитов (M:N)`} className="flex items-center gap-0.5 rounded bg-slate-100 px-1 text-[9px] font-medium text-slate-600">
            <GitPullRequest size={10} />
            {prCount}
          </span>
        )}
      </div>
    </div>
  );
}

export const PlatformServiceNode = memo(PlatformServiceNodeInner);

/** Background swimlane for Mode C (Platform Dock). */
function DockLaneNodeInner({ data }: NodeProps<DockLaneNodeType>) {
  return (
    <div
      style={{ width: data.width, height: data.height }}
      className="rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/80"
    >
      <div className="flex items-center gap-2 px-5 pt-2 text-[11px] font-semibold text-slate-400">
        <Server size={13} />
        Платформа · сквозные сервисы
      </div>
      <div className="px-5 text-[9px] text-slate-400">{data.hint}</div>
    </div>
  );
}

export const DockLaneNode = memo(DockLaneNodeInner);
