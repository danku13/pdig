import { Check, Inbox, X, XCircle } from "lucide-react";
import type { EvidenceItem, JudgementItem } from "../types";
import { relativeTime } from "../lib/selectors";

interface JudgementInboxProps {
  items: Array<{ evidence: EvidenceItem; suggestion: JudgementItem }>;
  nodeTitle: (id: string) => string;
  acceptedCount: number;
  rejectedCount: number;
  onApprove: (suggestion: JudgementItem) => void;
  onReject: (evidenceId: string) => void;
  onClose: () => void;
}

/**
 * Judgement Inbox (ADR-004.4): unmapped PRs proposed by the overnight batch LLM.
 * Approve → deterministic link in graph state + Adoption % update; Reject → dismissed.
 */
export function JudgementInbox({ items, nodeTitle, acceptedCount, rejectedCount, onApprove, onReject, onClose }: JudgementInboxProps) {
  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-slate-900/40 p-6" onClick={onClose}>
      <div
        className="flex max-h-[82vh] w-full max-w-2xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2.5 border-b border-slate-100 px-5 py-3.5">
          <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-slate-900 text-white">
            <Inbox size={16} />
          </span>
          <div className="flex-1">
            <h2 className="text-sm font-bold text-slate-900">Judgement Inbox</h2>
            <p className="text-[10px] text-slate-400">
              Эшелон 2: ночные PR без тега <code className="font-mono">[node:]</code>, размеченные batch-LLM (ADR-004.4). Подтверждение в 1 клик добавляет путь в{" "}
              <code className="font-mono">modules:</code> спеки.
            </p>
          </div>
          <div className="flex items-center gap-1.5 text-[10px] font-semibold">
            <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-emerald-700 ring-1 ring-emerald-200">Принято: {acceptedCount}</span>
            <span className="rounded-full bg-slate-100 px-2 py-0.5 text-slate-500 ring-1 ring-slate-200">Отклонено: {rejectedCount}</span>
          </div>
          <button onClick={onClose} title="Закрыть (Esc)" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600">
            <X size={16} />
          </button>
        </div>

        <div className="pdig-scroll flex-1 space-y-2 overflow-y-auto px-5 py-4">
          {items.length === 0 && (
            <div className="flex flex-col items-center gap-2 py-10 text-slate-300">
              <Inbox size={32} />
              <div className="text-[12px] font-medium text-slate-400">Инбокс пуст — все ночные PR размечены.</div>
            </div>
          )}

          {items.map(({ evidence, suggestion }) => (
            <div key={evidence.id} className="rounded-xl border border-slate-200 p-3">
              <div className="flex items-start gap-2">
                <div className="min-w-0 flex-1">
                  <div className="text-[12px] font-semibold leading-snug text-slate-800">{evidence.title}</div>
                  <div className="mt-0.5 text-[9px] text-slate-400">
                    <span className="font-semibold text-slate-500">{evidence.externalId}</span> · {evidence.author} · {relativeTime(evidence.createdAt)} · CI{" "}
                    {evidence.ci === "passing" ? "passing" : evidence.ci === "failing" ? "failing" : "—"}
                  </div>
                </div>
                <div className="flex w-24 shrink-0 flex-col items-end gap-1" title="Confidence: уверенность LLM-классификации">
                  <span className={`text-[11px] font-bold tabular-nums ${suggestion.confidence >= 70 ? "text-emerald-600" : suggestion.confidence >= 60 ? "text-amber-600" : "text-slate-500"}`}>
                    {suggestion.confidence}%
                  </span>
                  <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-100">
                    <div
                      className={`h-full rounded-full ${suggestion.confidence >= 70 ? "bg-emerald-500" : suggestion.confidence >= 60 ? "bg-amber-500" : "bg-slate-400"}`}
                      style={{ width: `${suggestion.confidence}%` }}
                    />
                  </div>
                </div>
              </div>

              <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-slate-50 px-2.5 py-2">
                <span className="mt-px shrink-0 text-[10px] font-semibold text-slate-400">→ узел:</span>
                <div className="min-w-0 flex-1">
                  <div className="truncate text-[11px] font-semibold text-slate-700">{nodeTitle(suggestion.suggestedNodeId)}</div>
                  <div className="truncate font-mono text-[9px] text-slate-400">{suggestion.suggestedNodeId}</div>
                </div>
              </div>
              <div className="mt-1 truncate font-mono text-[9px] text-slate-400" title={suggestion.reason}>
                {suggestion.reason}
              </div>

              <div className="mt-2.5 flex gap-2">
                <button
                  onClick={() => onApprove(suggestion)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 text-[11px] font-bold text-white hover:bg-emerald-500"
                  title="Добавить привязку (link_source = manual) и пересчитать Adoption"
                >
                  <Check size={13} />
                  Принять
                </button>
                <button
                  onClick={() => onReject(evidence.id)}
                  className="flex flex-1 items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-[11px] font-bold text-slate-500 hover:border-slate-300 hover:text-slate-700"
                >
                  <XCircle size={13} />
                  Отклонить
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className="border-t border-slate-100 px-5 py-2.5 text-[9px] text-slate-400">
          После подтверждения привязка попадает в graph state с <code className="font-mono">link_source = manual</code>, счётчик Deterministic Link Rate пересчитывается.
        </div>
      </div>
    </div>
  );
}
