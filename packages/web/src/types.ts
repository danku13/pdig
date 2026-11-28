// PDIG — shared domain types for the UX prototype (mock data only, no backend).
// Mirrors docs/ARCHITECTURE_MVP.md storage model (graph_nodes / graph_edges /
// evidence_items / evidence_node_links) scoped by project (ADR-001).

export type Level = 0 | 1 | 2 | 3 | 4 | 5;

export type DriftStatus = "ok" | "warning" | "blocked";

export type Relation = "blocks" | "depends_on" | "part_of";

export type StreamId = "cloud-1" | "cloud-2" | "cloud-3" | "cloud-4" | "dsh-5" | "dsh-6";

/** Real projects (e.g. the NarrativeFox import) bring arbitrary domain ids. */
export type DomainId = string;

export type ProjectId = "main-saas" | "canvas-desk" | "narrativefox";

export type EvidenceKind = "pr" | "commit";

export type EvidenceStatus = "open" | "merged" | "draft";

export type CiStatus = "passing" | "failing" | "none";

export type LinkSource = "deterministic" | "llm" | "manual";

/** Per ADR-004: compiled per-spec YAML frontmatter (immutable id + aliases[]). */
export interface FeatureSpec {
  id: string;
  aliases?: string[];
  stage: string;
  domain: DomainId;
  dependsOn: string[];
  modules: string[];
  toBe: Level;
  /** false => counts against Spec Coverage (Adoption Bar, ADR-004.3) */
  valid: boolean;
  summary: string;
}

export interface GraphFeature {
  id: string;
  title: string;
  domain: DomainId;
  /** USM stage axis (X of the client path), 1..4 */
  stage: 1 | 2 | 3 | 4;
  spec: FeatureSpec;
  autoLevel: Level;
  humanLevel: Level;
  driftStatus: DriftStatus;
  /** Directed DAG edges: this feature depends on these nodes (blockers). */
  dependsOn: string[];
  /** Agent stream currently active on this feature (4 cloud + 2 local). */
  activeStream?: StreamId;
  design?: { boardUrl: string; artboardUrl: string };
}

export interface PlatformService {
  id: string;
  title: string;
  subtitle: string;
  dependsOn: string[];
}

export interface Domain {
  id: DomainId;
  title: string;
  /** Ishikawa rib / USM stage band label */
  hint: string;
}

export interface EvidenceItem {
  id: string;
  kind: EvidenceKind;
  /** PR-142 / commit sha short */
  externalId: string;
  title: string;
  url: string;
  author: string;
  /** ISO timestamp inside the overnight window of the mock scenario */
  createdAt: string;
  status: EvidenceStatus;
  ci: CiStatus;
  agent?: StreamId;
}

/** Many-to-Many evidence ↔ node link (ADR-002, `evidence_node_links`). */
export interface EvidenceLink {
  evidenceId: string;
  nodeId: string;
  linkSource: LinkSource;
  /** 0..100, only meaningful for llm suggestions */
  confidence?: number;
}

/** Unmapped PR proposed by the overnight batch LLM (ADR-004.4). */
export interface JudgementItem {
  evidenceId: string;
  suggestedNodeId: string;
  confidence: number;
  reason: string;
}

export interface Project {
  id: ProjectId;
  name: string;
  domainList: Domain[];
  features: GraphFeature[];
  services: PlatformService[];
  evidence: EvidenceItem[];
  links: EvidenceLink[];
  inbox: JudgementItem[];
  /** Historical deterministic baseline shown next to the live sweep metric. */
  history: { prCount: number; deterministicCount: number };
}

export type UiMode = "A" | "B" | "C";
export type ModeBView = "tree" | "deps";
