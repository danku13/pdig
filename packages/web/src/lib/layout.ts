import { MarkerType } from "@xyflow/react";
import type { Edge, Node } from "@xyflow/react";
import { BLOCKS_EDGES } from "../data/mockGraph";
import type {
  Domain,
  DriftStatus,
  EvidenceLink,
  GraphFeature,
  Level,
  ModeBView,
  PlatformService,
  Project,
  Relation,
  UiMode,
} from "../types";

// ---------------------------------------------------------------------------
// T4 — deterministic layout engine for Modes A / B / C on the same dataset.
// Pure function: no randomness, no DOM measurement — layout is reproducible
// and user-dragged positions survive recomputation (AGENTS.md invariant 6).
// ---------------------------------------------------------------------------

export const FEAT_W = 292;
export const FEAT_H = 128;
export const FEAT_GAP = 14;
export const GROUP_W = 332;
export const GROUP_HEADER = 56;
export const GROUP_PAD = 26;
export const COL_GAP = 96;
export const LEFT = 70;
export const TOP = 96;
export const SERVICE_W = 330;
export const SERVICE_H = 64;
export const DOCK_H = 150;

export type FeatureNodeData = {
  feature: GraphFeature;
  effectiveHuman: Level;
  prCount: number;
  overnight: boolean;
  drift: DriftStatus;
  dim: boolean;
  uiSelected: boolean;
  showStage: boolean;
};
export type FeatureNodeType = Node<FeatureNodeData, "feature">;

export type DomainGroupNodeData = {
  domain: Domain;
  count: number;
  overnightCount: number;
  gapCount: number;
  collapsed: boolean;
  dim: boolean;
  width: number;
  height: number;
  onToggleCollapse: (domainId: string) => void;
};
export type DomainGroupNodeType = Node<DomainGroupNodeData, "domainGroup">;

export type PlatformServiceNodeData = {
  service: PlatformService;
  prCount: number;
  overnight: boolean;
  dim: boolean;
  uiSelected: boolean;
};
export type PlatformServiceNodeType = Node<PlatformServiceNodeData, "platform">;

export type DockLaneNodeData = { width: number; height: number; hint: string };
export type DockLaneNodeType = Node<DockLaneNodeData, "dockLane">;

export type PDIGNode = FeatureNodeType | DomainGroupNodeType | PlatformServiceNodeType | DockLaneNodeType;

export type PDIGEdgeData = { relation: Relation; platform?: boolean };
export type PDIGEdge = Edge<PDIGEdgeData>;

export interface LayoutFilters {
  digest: boolean;
  trust: boolean;
  drift: boolean;
}

export interface LayoutOptions {
  mode: UiMode;
  view: ModeBView;
  collapsed: Set<string>;
  humanOverrides: Record<string, Level>;
  links: EvidenceLink[];
  overnight: Set<string>;
  filters: LayoutFilters;
  onToggleCollapse: (domainId: string) => void;
}

const DEP_STROKE = "#94a3b8";
const BLOCK_STROKE = "#ef4444";

function prCountByNode(links: EvidenceLink[]): Map<string, number> {
  const map = new Map<string, number>();
  for (const l of links) map.set(l.nodeId, (map.get(l.nodeId) ?? 0) + 1);
  return map;
}

function sortedFeatures(project: Project): GraphFeature[] {
  return [...project.features].sort(
    (a, b) => a.domain.localeCompare(b.domain) || a.stage - b.stage || a.id.localeCompare(b.id),
  );
}

function dependencyLevelMap(project: Project): Map<string, number> {
  const map = new Map<string, { deps: string[] }>();
  for (const f of project.features) map.set(f.id, { deps: f.dependsOn });
  for (const s of project.services) map.set(s.id, { deps: s.dependsOn });

  const levels = new Map<string, number>();
  const visiting = new Set<string>();
  const level = (id: string): number => {
    const cached = levels.get(id);
    if (cached !== undefined) return cached;
    if (visiting.has(id)) return 0;
    visiting.add(id);
    const entry = map.get(id);
    const value = entry ? entry.deps.reduce((acc, dep) => (map.has(dep) ? Math.max(acc, level(dep) + 1) : acc), 0) : 0;
    visiting.delete(id);
    levels.set(id, value);
    return value;
  };
  for (const id of map.keys()) level(id);
  return levels;
}

function buildEdge(
  source: string,
  target: string,
  relation: Relation,
  kinds: Map<string, "feature" | "service">,
  platform = false,
  hidden = false,
): PDIGEdge {
  const srcKind = kinds.get(source) ?? "feature";
  const dstKind = kinds.get(target) ?? "feature";
  const vertical = srcKind !== dstKind || (srcKind === "service" && dstKind === "service");
  const isBlocks = relation === "blocks";
  const stroke = isBlocks ? BLOCK_STROKE : DEP_STROKE;
  return {
    id: `${relation}:${source}->${target}`,
    source,
    target,
    sourceHandle: vertical ? "b" : "r",
    targetHandle: vertical ? "t" : "l",
    markerEnd: { type: MarkerType.ArrowClosed, color: stroke, width: 14, height: 14 },
    style: {
      stroke,
      strokeWidth: isBlocks ? 1.8 : 1.4,
      strokeDasharray: isBlocks ? "6 4" : platform ? "3 4" : undefined,
    },
    data: { relation, platform: platform || undefined },
    hidden,
  };
}

function matchesFilters(opts: LayoutOptions, overnight: boolean, gap: boolean, drift: DriftStatus): boolean {
  const { digest, trust, drift: driftOnly } = opts.filters;
  if (!digest && !trust && !driftOnly) return true;
  return (!digest || overnight) && (!trust || gap) && (!driftOnly || drift !== "ok");
}

/** Grouped top area shared by Mode A, Mode B (tree) and Mode C (top zone). */
function groupedLayout(project: Project, opts: LayoutOptions, withEdges: boolean) {
  const kinds = new Map<string, "feature" | "service">();
  project.features.forEach((f) => kinds.set(f.id, "feature"));
  project.services.forEach((s) => kinds.set(s.id, "service"));
  const prCount = prCountByNode(opts.links);

  const nodes: PDIGNode[] = [];
  const edges: PDIGEdge[] = [];
  const visibleIds = new Set<string>();
  const domainIndex = new Map(project.domainList.map((d, i) => [d.id, i] as const));
  const rowsPerDomain = new Map<string, GraphFeature[]>();
  for (const f of sortedFeatures(project)) {
    if (!domainIndex.has(f.domain)) continue;
    const arr = rowsPerDomain.get(f.domain) ?? [];
    arr.push(f);
    rowsPerDomain.set(f.domain, arr);
  }

  let maxBottom = 0;
  for (const domain of project.domainList) {
    const list = rowsPerDomain.get(domain.id) ?? [];
    const collapsed = opts.collapsed.has(domain.id);
    const col = domainIndex.get(domain.id) ?? 0;
    const gid = `group-${domain.id}`;

    let overnightCount = 0;
    let gapCount = 0;
    let matched = 0;
    const dims = new Map<string, boolean>();
    for (const f of list) {
      const effectiveHuman = opts.humanOverrides[f.id] ?? f.humanLevel;
      const gap = f.autoLevel > effectiveHuman;
      const overnight = opts.overnight.has(f.id);
      const dim = !matchesFilters(opts, overnight, gap, f.driftStatus);
      dims.set(f.id, dim);
      if (overnight) overnightCount += 1;
      if (gap) gapCount += 1;
      if (!dim) matched += 1;
    }

    const height = GROUP_HEADER + (collapsed ? 0 : list.length * (FEAT_H + FEAT_GAP)) + 16;
    maxBottom = Math.max(maxBottom, TOP + height);

    visibleIds.add(gid);
    nodes.push({
      id: gid,
      type: "domainGroup",
      position: { x: LEFT + col * (GROUP_W + COL_GAP), y: TOP },
      data: {
        domain,
        count: list.length,
        overnightCount,
        gapCount,
        collapsed,
        dim: (opts.filters.digest || opts.filters.trust || opts.filters.drift) && matched === 0,
        width: GROUP_W,
        height,
        onToggleCollapse: opts.onToggleCollapse,
      },
      zIndex: 0,
    });

    if (!collapsed) {
      list.forEach((f, idx) => {
        visibleIds.add(f.id);
        nodes.push({
          id: f.id,
          type: "feature",
          parentId: gid,
          extent: "parent",
          position: { x: GROUP_PAD, y: GROUP_HEADER + idx * (FEAT_H + FEAT_GAP) },
          data: {
            feature: f,
            effectiveHuman: opts.humanOverrides[f.id] ?? f.humanLevel,
            prCount: prCount.get(f.id) ?? 0,
            overnight: opts.overnight.has(f.id),
            drift: f.driftStatus,
            dim: dims.get(f.id) ?? false,
            uiSelected: false,
            showStage: opts.mode === "B",
          },
        });
      });
    }
  }

  if (withEdges) {
    for (const f of project.features) {
      for (const dep of f.dependsOn) {
        if (!visibleIds.has(f.id) || !visibleIds.has(dep)) continue;
        edges.push(buildEdge(f.id, dep, "depends_on", kinds));
      }
    }
    for (const b of BLOCKS_EDGES.filter((x) => x.project === project.id)) {
      if (!visibleIds.has(b.source) || !visibleIds.has(b.target)) continue;
      edges.push(buildEdge(b.source, b.target, "blocks", kinds));
    }
  }

  return { nodes, edges, visibleIds, kinds, maxBottom };
}

/** Mode B — Dependency Graph: flat nodes layered by dependency depth. */
function flatDependencyLayout(project: Project, opts: LayoutOptions) {
  const kinds = new Map<string, "feature" | "service">();
  project.features.forEach((f) => kinds.set(f.id, "feature"));
  project.services.forEach((s) => kinds.set(s.id, "service"));
  const prCount = prCountByNode(opts.links);

  const levels = dependencyLevelMap(project);
  const columns = new Map<number, Array<GraphFeature | PlatformService>>();
  for (const f of project.features) {
    const lvl = levels.get(f.id) ?? 0;
    (columns.get(lvl) ?? columns.set(lvl, []).get(lvl)!).push(f);
  }
  for (const s of project.services) {
    const lvl = levels.get(s.id) ?? 0;
    (columns.get(lvl) ?? columns.set(lvl, []).get(lvl)!).push(s);
  }

  const domainOrder = new Map(project.domainList.map((d, i) => [d.id, i] as const));
  const nodes: PDIGNode[] = [];
  const visibleIds = new Set<string>();

  for (const [lvl, entries] of [...columns.entries()].sort((a, b) => a[0] - b[0])) {
    entries.sort((a, b) => {
      const da = "domain" in a ? domainOrder.get(a.domain) ?? 0 : -1;
      const db = "domain" in b ? domainOrder.get(b.domain) ?? 0 : -1;
      return da - db || a.id.localeCompare(b.id);
    });
    entries.forEach((entry, idx) => {
      visibleIds.add(entry.id);
      const effectiveHuman: Level = "humanLevel" in entry ? opts.humanOverrides[entry.id] ?? entry.humanLevel : 0;
      const gap = "autoLevel" in entry ? entry.autoLevel > effectiveHuman : false;
      const drift: DriftStatus = "driftStatus" in entry ? entry.driftStatus : "ok";
      const overnight = opts.overnight.has(entry.id);
      const dim = !matchesFilters(opts, overnight, gap, drift);
      if ("domain" in entry) {
        nodes.push({
          id: entry.id,
          type: "feature",
          position: { x: LEFT + lvl * (FEAT_W + COL_GAP), y: TOP + idx * (FEAT_H + 26) },
          data: {
            feature: entry,
            effectiveHuman,
            prCount: prCount.get(entry.id) ?? 0,
            overnight,
            drift,
            dim,
            uiSelected: false,
            showStage: false,
          },
        });
      } else {
        nodes.push({
          id: entry.id,
          type: "platform",
          position: { x: LEFT + lvl * (FEAT_W + COL_GAP) + 10, y: TOP + 30 + idx * (SERVICE_H + 26) },
          data: { service: entry, prCount: prCount.get(entry.id) ?? 0, overnight, dim, uiSelected: false },
        });
      }
    });
  }

  const edges: PDIGEdge[] = [];
  for (const f of project.features) {
    for (const dep of f.dependsOn) {
      if (visibleIds.has(dep)) edges.push(buildEdge(f.id, dep, "depends_on", kinds));
    }
  }
  for (const s of project.services) {
    for (const dep of s.dependsOn) {
      if (visibleIds.has(dep)) edges.push(buildEdge(s.id, dep, "depends_on", kinds));
    }
  }
  for (const b of BLOCKS_EDGES.filter((x) => x.project === project.id)) {
    if (visibleIds.has(b.source) && visibleIds.has(b.target)) edges.push(buildEdge(b.source, b.target, "blocks", kinds));
  }

  return { nodes, edges };
}

export function computeLayout(project: Project, opts: LayoutOptions): { nodes: PDIGNode[]; edges: PDIGEdge[] } {
  if (opts.mode === "B" && opts.view === "deps") {
    return flatDependencyLayout(project, opts);
  }

  const grouped = groupedLayout(project, opts, opts.mode !== "B");

  if (opts.mode === "B") {
    // Product Tree: containment only, no cross-edges (T4).
    return { nodes: grouped.nodes, edges: [] };
  }

  const kinds = grouped.kinds;
  const prCount = prCountByNode(opts.links);
  const nodes = [...grouped.nodes];
  const visibleIds = new Set(grouped.visibleIds);
  project.services.forEach((s) => visibleIds.add(s.id));

  if (opts.mode === "A") {
    const totalW = project.services.length * SERVICE_W + (project.services.length - 1) * 56;
    const groupsW = project.domainList.length * (GROUP_W + COL_GAP) - COL_GAP;
    const startX = LEFT + groupsW / 2 - totalW / 2;
    project.services.forEach((s, i) => {
      nodes.push({
        id: s.id,
        type: "platform",
        position: { x: startX + i * (SERVICE_W + 56), y: grouped.maxBottom + 96 },
        data: {
          service: s,
          prCount: prCount.get(s.id) ?? 0,
          overnight: opts.overnight.has(s.id),
          dim: !matchesFilters(opts, opts.overnight.has(s.id), false, "ok"),
          uiSelected: false,
        },
      });
    });
    const edges = [...grouped.edges];
    for (const f of project.features) {
      for (const dep of f.dependsOn) {
        if (kinds.get(dep) === "service" && visibleIds.has(f.id)) edges.push(buildEdge(f.id, dep, "depends_on", kinds));
      }
    }
    for (const s of project.services) {
      for (const dep of s.dependsOn) {
        if (visibleIds.has(dep)) edges.push(buildEdge(s.id, dep, "depends_on", kinds));
      }
    }
    return { nodes, edges };
  }

  // Mode C — Platform Dock swimlane at the bottom (T4).
  const dockWidth = Math.max(
    project.domainList.length * (GROUP_W + COL_GAP) - COL_GAP + 40,
    project.services.length * SERVICE_W + (project.services.length - 1) * 48 + 120,
  );
  const dockY = grouped.maxBottom + 72;
  nodes.push({
    id: "dock-lane",
    type: "dockLane",
    position: { x: LEFT - 20, y: dockY },
    data: {
      width: dockWidth,
      height: DOCK_H,
      hint: "Платформа · сквозные сервисы — связи подсвечиваются при hover / выборе узла",
    },
    draggable: false,
    selectable: false,
    zIndex: 0,
  });
  project.services.forEach((s, i) => {
    nodes.push({
      id: s.id,
      type: "platform",
      parentId: "dock-lane",
      extent: "parent",
      position: { x: 60 + i * (SERVICE_W + 48), y: 46 },
      data: {
        service: s,
        prCount: prCount.get(s.id) ?? 0,
        overnight: opts.overnight.has(s.id),
        dim: !matchesFilters(opts, opts.overnight.has(s.id), false, "ok"),
        uiSelected: false,
      },
    });
  });

  // Platform edges exist but are hidden until hover/select reveals them.
  const edges = [...grouped.edges];
  for (const f of project.features) {
    for (const dep of f.dependsOn) {
      if (kinds.get(dep) === "service" && visibleIds.has(f.id)) {
        edges.push(buildEdge(f.id, dep, "depends_on", kinds, true, true));
      }
    }
  }
  for (const s of project.services) {
    for (const dep of s.dependsOn) {
      if (visibleIds.has(dep)) edges.push(buildEdge(s.id, dep, "depends_on", kinds, true, true));
    }
  }
  return { nodes, edges };
}
