import type { EvidenceItem, EvidenceLink, Level, Project, ProjectId } from "../types";
import { BLOCKS_EDGES, PROJECTS } from "../data/mockGraph";

/** Link approved from the Judgement Inbox (human confirmed in 1 click). */
export type ApprovedLink = EvidenceLink & { projectId: ProjectId };

export function getProject(id: ProjectId): Project {
  return PROJECTS.find((p) => p.id === id) ?? PROJECTS[0];
}

/** Base links + links approved this session (Judgement Inbox → graph state). */
export function effectiveLinks(project: Project, approved: ApprovedLink[]): EvidenceLink[] {
  const own = approved.filter((l) => l.projectId === project.id);
  return [...project.links, ...own.map((l) => ({ evidenceId: l.evidenceId, nodeId: l.nodeId, linkSource: l.linkSource, confidence: l.confidence }))];
}

export function evidenceIndex(project: Project): Map<string, EvidenceItem> {
  return new Map(project.evidence.map((e) => [e.id, e]));
}

/** M:N expansion: node id → all linked evidence items. */
export function evidenceByNode(project: Project, links: EvidenceLink[]): Map<string, EvidenceItem[]> {
  const byId = evidenceIndex(project);
  const map = new Map<string, EvidenceItem[]>();
  for (const link of links) {
    const ev = byId.get(link.evidenceId);
    if (!ev) continue;
    const arr = map.get(link.nodeId) ?? [];
    arr.push(ev);
    map.set(link.nodeId, arr);
  }
  return map;
}

/** Nodes with any overnight evidence are "changed overnight". */
export function overnightNodeIds(byNode: Map<string, EvidenceItem[]>): Set<string> {
  return new Set(byNode.keys());
}

export interface Adoption {
  detRate: number;
  specRate: number;
  detCount: number;
  totalEvidence: number;
}

/**
 * Adoption Bar (ADR-004.3): Deterministic Link Rate = share of evidence linked
 * without LLM (deterministic + human-confirmed manual). Approving an inbox item
 * moves its PR into this pool and raises the rate.
 */
export function adoptionMetrics(project: Project, links: EvidenceLink[]): Adoption {
  const nonLlm = new Set(links.filter((l) => l.linkSource !== "llm").map((l) => l.evidenceId));
  const total = project.evidence.length;
  const detRate = total === 0 ? 100 : Math.round((nonLlm.size / total) * 100);
  const valid = project.features.filter((f) => f.spec.valid).length;
  const specRate = project.features.length === 0 ? 100 : Math.round((valid / project.features.length) * 100);
  return { detRate, specRate, detCount: nonLlm.size, totalEvidence: total };
}

export interface BlocksPair {
  sourceId: string;
  targetId: string;
  sourceTitle: string;
  targetTitle: string;
}

export function blocksPairs(project: Project): BlocksPair[] {
  const titles = new Map<string, string>();
  for (const f of project.features) titles.set(f.id, f.title);
  for (const s of project.services) titles.set(s.id, s.title);
  return BLOCKS_EDGES.filter((b) => b.project === project.id).flatMap((b) => {
    const sourceTitle = titles.get(b.source);
    const targetTitle = titles.get(b.target);
    if (!sourceTitle || !targetTitle) return [];
    return [{ sourceId: b.source, targetId: b.target, sourceTitle, targetTitle }];
  });
}

export function hasTrustGap(auto: Level, human: Level): boolean {
  return auto > human;
}

export function nodeTitle(project: Project, id: string): string {
  return project.features.find((f) => f.id === id)?.title ?? project.services.find((s) => s.id === id)?.title ?? id;
}

/** Relative "12 минут назад" style label for mock overnight timestamps. */
export function relativeTime(iso: string): string {
  const then = new Date(iso).getTime();
  const now = new Date("2026-11-28T09:00:00+03:00").getTime();
  const diffMin = Math.max(5, Math.round((now - then) / 60000));
  if (diffMin < 60) return `${diffMin} мин назад`;
  const h = Math.floor(diffMin / 60);
  return `${h} ч назад`;
}
