import { useState } from "react";
import {
  ArrowUpRight,
  CheckCircle2,
  ExternalLink,
  GitCommitHorizontal,
  GitPullRequest,
  ShieldAlert,
  TriangleAlert,
  X,
  XCircle,
} from "lucide-react";
import type { CiStatus, EvidenceItem, EvidenceStatus, GraphFeature, Level, LinkSource } from "../types";
import { DOMAIN_STYLES, LEVEL_LABEL, STREAM_LABEL, STREAM_STYLES } from "../data/mockGraph";
import { relativeTime } from "../lib/selectors";

export interface DrawerEvidence {
  item: EvidenceItem;
  linkSource: LinkSource;
  confidence?: number;
  /** Titles of OTHER nodes linked to the same evidence (M:N blast radius). */
  blast: string[];
}

interface SideDrawerProps {
  feature: GraphFeature;
  effectiveHuman: Level;
  evidence: DrawerEvidence[];
  onSetHumanLevel: (nodeId: string, level: Level) => void;
  onClose: () => void;
}

type Tab = "spec" | "evidence" | "preview";

const TABS: Array<{ id: Tab; label: string }> = [
  { id: "spec", label: "Spec" },
  { id: "evidence", label: "PR & Commits" },
  { id: "preview", label: "UI Preview" },
];

function StatusChip({ status }: { status: EvidenceStatus }) {
  const map: Record<EvidenceStatus, string> = {
    merged: "bg-emerald-100 text-emerald-700",
    open: "bg-sky-100 text-sky-700",
    draft: "bg-slate-100 text-slate-500",
  };
  return <span className={`rounded px-1.5 py-px text-[9px] font-semibold ${map[status]}`}>{status}</span>;
}

function CiChip({ ci }: { ci: CiStatus }) {
  if (ci === "none") return <span className="rounded bg-slate-100 px-1.5 py-px text-[9px] text-slate-400">CI —</span>;
  const ok = ci === "passing";
  return (
    <span className={`flex items-center gap-0.5 rounded px-1.5 py-px text-[9px] font-semibold ${ok ? "bg-emerald-100 text-emerald-700" : "bg-red-100 text-red-600"}`}>
      {ok ? <CheckCircle2 size={9} /> : <XCircle size={9} />}
      CI {ok ? "passing" : "failing"}
    </span>
  );
}

function LinkSourceChip({ source, confidence }: { source: LinkSource; confidence?: number }) {
  if (source === "llm") {
    return (
      <span title="Привязка предложена фоновой LLM (эшелон 2, ADR-004.4)" className="rounded bg-amber-100 px-1.5 py-px text-[9px] font-semibold text-amber-700">
        llm{confidence !== undefined ? ` · ${confidence}%` : ""}
      </span>
    );
  }
  if (source === "manual") {
    return (
      <span title="Привязка подтверждена человеком (Judgement Inbox → 1 клик)" className="rounded bg-emerald-100 px-1.5 py-px text-[9px] font-semibold text-emerald-700">
        подтверждено
      </span>
    );
  }
  return (
    <span title="Детерминированная привязка: тег [node:] / aliases / modules (эшелон 1)" className="rounded bg-violet-100 px-1.5 py-px text-[9px] font-semibold text-violet-700">
      детерминированно
    </span>
  );
}

function SpecTab({ feature }: { feature: GraphFeature }) {
  const s = feature.spec;
  const yaml = [
    "---",
    `id: ${s.id}`,
    s.aliases ? `aliases: [${s.aliases.join(", ")}]` : null,
    `stage: ${s.stage}`,
    `domain: ${s.domain}`,
    `depends_on: [${s.dependsOn.join(", ")}]`,
    "modules:",
    ...s.modules.map((m) => `  - ${m}`),
    `to_be: L${s.toBe}`,
    "---",
  ]
    .filter((l): l is string => l !== null)
    .join("\n");

  return (
    <div className="space-y-3">
      {!s.valid && (
        <div className="flex items-start gap-1.5 rounded-lg bg-amber-50 px-2.5 py-2 text-[11px] text-amber-800 ring-1 ring-amber-200">
          <TriangleAlert size={13} className="mt-px shrink-0 text-amber-500" />
          YAML-шапка невалидна — фича не засчитывается в Spec Coverage (Adoption Bar, ADR-004.3).
        </div>
      )}
      <pre className="pdig-scroll overflow-x-auto rounded-lg bg-slate-900 p-3 font-mono text-[11px] leading-relaxed text-slate-200">{yaml}</pre>
      <div>
        <div className="text-xs font-bold text-slate-800">{feature.title}</div>
        <p className="mt-1 text-[11px] leading-relaxed text-slate-500">{s.summary}</p>
      </div>
      <div className="flex flex-wrap items-center gap-1.5 text-[10px]">
        <span className="rounded bg-slate-100 px-1.5 py-0.5 font-medium text-slate-600">to_be: L{s.toBe}</span>
        <span className={`rounded px-1.5 py-0.5 font-medium ${s.valid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700"}`}>
          {s.valid ? "Spec Coverage: засчитана" : "Spec Coverage: не засчитана"}
        </span>
        <span className="font-mono text-slate-400">openspec/specs/{s.domain}/{s.id}.md</span>
      </div>
    </div>
  );
}

function EvidenceTab({ evidence }: { evidence: DrawerEvidence[] }) {
  if (evidence.length === 0) {
    return <div className="rounded-lg border border-dashed border-slate-200 px-3 py-6 text-center text-[11px] text-slate-400">Нет связанных PR/коммитов.</div>;
  }
  return (
    <div className="space-y-2">
      <div className="text-[10px] text-slate-400">Связи M:N через evidence_node_links (ADR-002): один артефакт может затрагивать несколько модулей.</div>
      {evidence.map(({ item, linkSource, confidence, blast }) => (
        <div key={item.id} className="rounded-lg border border-slate-200 p-2.5">
          <div className="flex items-start gap-2">
            {item.kind === "pr" ? <GitPullRequest size={14} className="mt-px shrink-0 text-sky-500" /> : <GitCommitHorizontal size={14} className="mt-px shrink-0 text-slate-400" />}
            <div className="min-w-0 flex-1">
              <div className="line-clamp-2 text-[11px] font-medium leading-snug text-slate-700">{item.title}</div>
              <div className="mt-1 flex flex-wrap items-center gap-1 text-[9px] text-slate-400">
                <span className="font-semibold text-slate-500">{item.externalId}</span>
                <span>·</span>
                <span>{item.author}</span>
                <span>·</span>
                <span>{relativeTime(item.createdAt)}</span>
              </div>
              <div className="mt-1.5 flex flex-wrap items-center gap-1">
                <StatusChip status={item.status} />
                <CiChip ci={item.ci} />
                <LinkSourceChip source={linkSource} confidence={confidence} />
                {item.agent && (
                  <span className={`rounded-full px-1.5 py-px text-[9px] font-semibold ring-1 ${STREAM_STYLES[item.agent]}`}>{STREAM_LABEL[item.agent]}</span>
                )}
              </div>
              {blast.length > 0 && (
                <div className="mt-1.5 flex flex-wrap items-center gap-1" title="Blast radius: другие узлы, связанные с этим артефактом">
                  <span className="text-[9px] font-medium text-slate-400">затрагивает:</span>
                  {blast.map((t) => (
                    <span key={t} className="rounded bg-slate-100 px-1.5 py-px font-mono text-[9px] text-slate-500">
                      {t}
                    </span>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

function PreviewTab({ feature }: { feature: GraphFeature }) {
  if (!feature.design) {
    return (
      <div className="rounded-lg border border-dashed border-slate-200 px-3 py-6 text-center text-[11px] text-slate-400">
        DesignAdapter: превью не привязано. В MVP — только thumbnail + deep links (ADR, инвариант 7).
      </div>
    );
  }
  return (
    <div className="space-y-3">
      <div className="overflow-hidden rounded-xl border border-slate-200">
        <div className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1.5">
          <span className="h-2 w-2 rounded-full bg-red-400" />
          <span className="h-2 w-2 rounded-full bg-amber-400" />
          <span className="h-2 w-2 rounded-full bg-emerald-400" />
          <span className="ml-2 truncate rounded bg-white px-2 py-0.5 font-mono text-[9px] text-slate-400">{feature.design.artboardUrl}</span>
        </div>
        <div className="relative h-44 bg-gradient-to-br from-indigo-100 via-sky-100 to-emerald-100">
          <div className="absolute left-4 top-4 h-16 w-28 rounded-lg bg-white/80 shadow-sm" />
          <div className="absolute left-4 top-24 h-10 w-44 rounded-lg bg-white/70 shadow-sm" />
          <div className="absolute right-4 top-4 h-24 w-20 rounded-lg bg-slate-900/80 shadow-sm" />
          <div className="absolute bottom-3 left-1/2 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1 text-[9px] font-semibold text-slate-500 shadow-sm">
            Mock UI Preview · {feature.spec.id}
          </div>
        </div>
      </div>
      <div className="flex gap-2">
        <a
          href={feature.design.boardUrl}
          target="_blank"
          rel="noreferrer"
          title="Mock-ссылка прототипа: доска (DesignAdapter)"
          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-slate-300"
        >
          <ExternalLink size={12} />
          Открыть доску
        </a>
        <a
          href={feature.design.artboardUrl}
          target="_blank"
          rel="noreferrer"
          title="Mock-ссылка прототипа: artboard (DesignAdapter)"
          className="flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-600 hover:border-slate-300"
        >
          <ArrowUpRight size={12} />
          Открыть artboard
        </a>
      </div>
    </div>
  );
}

/** Layer 3 drawer: Spec / PR & Commits (M:N) / UI Preview + Set Human Level. */
export function SideDrawer({ feature, effectiveHuman, evidence, onSetHumanLevel, onClose }: SideDrawerProps) {
  const [tab, setTab] = useState<Tab>("spec");
  const styles = DOMAIN_STYLES[feature.domain] ?? DOMAIN_STYLES.core;
  const gap = feature.autoLevel > effectiveHuman;

  return (
    <aside className="pdig-scroll absolute right-0 top-0 z-20 flex h-full w-[440px] flex-col overflow-y-auto border-l border-slate-200 bg-white shadow-drawer">
      <div className="border-b border-slate-100 px-4 py-3">
        <div className="flex items-start gap-2">
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-1.5">
              <span className={`h-2 w-2 rounded-full ${styles.dot}`} />
              <h2 className="truncate text-sm font-bold text-slate-900">{feature.title}</h2>
            </div>
            <div className="mt-1 flex flex-wrap items-center gap-1">
              <span className={`rounded px-1.5 py-px text-[9px] font-semibold ${styles.chip}`}>{feature.spec.domain} · S{feature.stage}</span>
              <span className="rounded bg-slate-100 px-1.5 py-px font-mono text-[9px] text-slate-500">{feature.spec.id}</span>
              {gap && (
                <span className="flex items-center gap-0.5 rounded bg-amber-100 px-1.5 py-px text-[9px] font-semibold text-amber-700">
                  <ShieldAlert size={10} />
                  Trust Gap L{feature.autoLevel}→L{effectiveHuman}
                </span>
              )}
              {feature.driftStatus !== "ok" && (
                <span className={`flex items-center gap-0.5 rounded px-1.5 py-px text-[9px] font-semibold ${feature.driftStatus === "blocked" ? "bg-red-600 text-white" : "bg-red-100 text-red-600"}`}>
                  <TriangleAlert size={10} />
                  Drift {feature.driftStatus === "blocked" ? "blocked" : "warning"}
                </span>
              )}
            </div>
          </div>
          <button onClick={onClose} title="Закрыть (Esc)" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X size={16} />
          </button>
        </div>

        <div className="mt-3 flex items-center gap-1 rounded-lg bg-slate-100 p-0.5">
          {TABS.map((t) => (
            <button
              key={t.id}
              onClick={() => setTab(t.id)}
              className={`flex-1 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors ${
                tab === t.id ? "bg-white text-slate-900 shadow-sm" : "text-slate-500 hover:text-slate-700"
              }`}
            >
              {t.label}
              {t.id === "evidence" && evidence.length > 0 && (
                <span className="ml-1 rounded bg-slate-200 px-1 text-[9px] tabular-nums">{evidence.length}</span>
              )}
            </button>
          ))}
        </div>
      </div>

      <div className="flex-1 px-4 py-3">
        {tab === "spec" && <SpecTab feature={feature} />}
        {tab === "evidence" && <EvidenceTab evidence={evidence} />}
        {tab === "preview" && <PreviewTab feature={feature} />}
      </div>

      <div className="border-t border-slate-100 px-4 py-3">
        <div className="mb-1.5 flex items-center justify-between">
          <span className="text-[10px] font-bold uppercase tracking-wide text-slate-400">Set Human Level (L0–L5)</span>
          <span className="text-[10px] text-slate-400">
            авто <span className="font-semibold text-slate-600">L{feature.autoLevel}</span> · {LEVEL_LABEL[feature.autoLevel]}
          </span>
        </div>
        <div className="flex gap-1">
          {([0, 1, 2, 3, 4, 5] as Level[]).map((lv) => {
            const active = lv === effectiveHuman;
            const isAuto = lv === feature.autoLevel;
            return (
              <button
                key={lv}
                onClick={() => onSetHumanLevel(feature.id, lv)}
                title={`L${lv}: ${LEVEL_LABEL[lv]}${isAuto ? " (= текущий auto_level)" : ""}`}
                className={`relative h-8 flex-1 rounded-lg text-[11px] font-bold transition-colors ${
                  active ? "bg-slate-900 text-white" : "border border-slate-200 bg-white text-slate-500 hover:border-slate-400"
                }`}
              >
                L{lv}
                {isAuto && <span className="absolute inset-x-2 bottom-0.5 h-0.5 rounded-full bg-amber-400" title="Совпадает с auto_level" />}
              </button>
            );
          })}
        </div>
        <div className="mt-1.5 text-[9px] leading-relaxed text-slate-400">
          human_level выставляется только человеком; LLM не повышает auto_level (ADR-002). Текущее значение: L{effectiveHuman} — {LEVEL_LABEL[effectiveHuman]}.
        </div>
      </div>
    </aside>
  );
}
