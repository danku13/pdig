import { memo } from "react";
import { Handle, Position } from "@xyflow/react";
import type { NodeProps } from "@xyflow/react";
import { GitPullRequest, ShieldAlert, TriangleAlert, Zap } from "lucide-react";
import type { FeatureNodeType } from "../lib/layout";
import { DOMAIN_STYLES, LEVEL_LABEL, STREAM_LABEL, STREAM_STYLES } from "../data/mockGraph";

const LEVEL_PCT = [6, 25, 45, 65, 82, 100];

function FeatureNodeInner({ data }: NodeProps<FeatureNodeType>) {
  const { feature, effectiveHuman, prCount, overnight, drift, dim, uiSelected, showStage } = data;
  const styles = DOMAIN_STYLES[feature.domain] ?? DOMAIN_STYLES.core;
  const gap = feature.autoLevel > effectiveHuman;

  const ring = uiSelected
    ? "ring-2 ring-slate-900"
    : drift === "blocked"
      ? "ring-2 ring-red-500 border-red-300"
      : drift === "warning"
        ? "ring-1 ring-red-300"
        : "";

  return (
    <div
      className={`flex h-[128px] w-[280px] flex-col rounded-xl border border-slate-200 bg-white p-2.5 shadow-card ${ring} ${
        dim ? "opacity-20 saturate-50" : ""
      }`}
    >
      <Handle type="target" position={Position.Left} id="l" isConnectable={false} />
      <Handle type="source" position={Position.Right} id="r" isConnectable={false} />
      <Handle type="source" position={Position.Bottom} id="b" isConnectable={false} style={{ left: "72%" }} />

      <div className="flex items-center gap-1.5">
        <span className={`h-1.5 w-1.5 shrink-0 rounded-full ${styles.dot}`} />
        <span className="truncate text-[13px] font-semibold leading-tight text-slate-800">{feature.title}</span>
        {showStage && (
          <span className={`shrink-0 rounded px-1 py-px text-[9px] font-semibold ${styles.chip}`}>S{feature.stage}</span>
        )}
      </div>

      <div className="mt-1 flex h-4 items-center gap-1 overflow-hidden">
        {gap && (
          <span
            title={`Trust Gap: auto L${feature.autoLevel} > human L${effectiveHuman} — ждёт проверки человеком`}
            className="flex shrink-0 items-center gap-0.5 rounded bg-amber-100 px-1 text-[9px] font-semibold text-amber-700"
          >
            <ShieldAlert size={10} />
            L{feature.autoLevel}→L{effectiveHuman}
          </span>
        )}
        {drift !== "ok" && (
          <span
            title={drift === "blocked" ? "Drift: заблокировано" : "Drift: расхождение спеки и кода (LLM-аудитор)"}
            className={`flex shrink-0 items-center gap-0.5 rounded px-1 text-[9px] font-semibold ${
              drift === "blocked" ? "bg-red-600 text-white" : "bg-red-100 text-red-600"
            }`}
          >
            <TriangleAlert size={10} />
            Drift
          </span>
        )}
        {overnight && (
          <span className="flex shrink-0 items-center gap-0.5 rounded bg-slate-100 px-1 text-[9px] text-slate-500">
            <Zap size={10} className="text-amber-500" />
            за ночь
          </span>
        )}
        <span className="ml-auto flex shrink-0 items-center gap-1">
          {feature.design && (
            <span
              title="Есть UI-превью (DesignAdapter)"
              className="inline-block h-3 w-4 rounded-sm border border-indigo-200 bg-gradient-to-br from-indigo-200 to-sky-300"
            />
          )}
          {prCount > 0 && (
            <span className="flex items-center gap-0.5 rounded bg-slate-100 px-1 text-[9px] font-medium text-slate-600">
              <GitPullRequest size={10} />
              {prCount}
            </span>
          )}
        </span>
      </div>

      <div className="mt-1.5 space-y-1">
        <div className="flex h-3 items-center gap-1.5" title={`auto_level: L${feature.autoLevel} (${LEVEL_LABEL[feature.autoLevel]}) — детерминированно из Git/CI`}>
          <span className="w-10 text-[9px] font-medium uppercase tracking-wide text-slate-400">Auto</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <span className={`block h-full rounded-full ${styles.bar}`} style={{ width: `${LEVEL_PCT[feature.autoLevel]}%` }} />
          </span>
          <span className="w-6 text-right text-[9px] font-semibold text-slate-600">L{feature.autoLevel}</span>
        </div>
        <div className="flex h-3 items-center gap-1.5" title={`human_level: L${effectiveHuman} (${LEVEL_LABEL[effectiveHuman]}) — выставляет только человек`}>
          <span className="w-10 text-[9px] font-medium uppercase tracking-wide text-slate-400">Human</span>
          <span className="h-1.5 flex-1 overflow-hidden rounded-full bg-slate-100">
            <span className="block h-full rounded-full bg-slate-500" style={{ width: `${LEVEL_PCT[effectiveHuman]}%` }} />
          </span>
          <span className={`w-6 text-right text-[9px] font-semibold ${gap ? "text-amber-600" : "text-slate-600"}`}>
            L{effectiveHuman}
          </span>
        </div>
      </div>

      <div className="mt-1.5 flex h-3.5 items-center">
        {feature.activeStream ? (
          <span className={`rounded-full px-1.5 py-px text-[9px] font-semibold ring-1 ${STREAM_STYLES[feature.activeStream]}`}>
            {STREAM_LABEL[feature.activeStream]}
          </span>
        ) : (
          <span className="truncate font-mono text-[8px] text-slate-300">{feature.spec.id}</span>
        )}
      </div>
    </div>
  );
}

export const FeatureNode = memo(FeatureNodeInner);
