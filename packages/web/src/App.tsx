import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { MouseEvent as ReactMouseEvent } from "react";
import { Background, BackgroundVariant, Controls, MiniMap, Panel, ReactFlow, useEdgesState, useNodesState } from "@xyflow/react";
import type { NodeTypes } from "@xyflow/react";
import { ShieldAlert, TriangleAlert } from "lucide-react";
import { FeatureNode } from "./nodes/FeatureNode";
import { DomainGroupNode } from "./nodes/DomainGroupNode";
import { DockLaneNode, PlatformServiceNode } from "./nodes/PlatformServiceNode";
import { TopBar } from "./components/TopBar";
import { OvernightDigestPanel } from "./components/OvernightDigestPanel";
import type { DigestItem, DigestStats } from "./components/OvernightDigestPanel";
import { SideDrawer } from "./components/SideDrawer";
import type { DrawerEvidence } from "./components/SideDrawer";
import { JudgementInbox } from "./components/JudgementInbox";
import { DEFAULT_PROJECT_ID, PROJECTS } from "./data/mockGraph";
import { computeLayout } from "./lib/layout";
import type { LayoutFilters, PDIGEdge, PDIGNode } from "./lib/layout";
import {
  adoptionMetrics,
  blocksPairs,
  effectiveLinks,
  evidenceByNode,
  getProject,
  nodeTitle,
  overnightNodeIds,
  type ApprovedLink,
} from "./lib/selectors";
import type { JudgementItem, Level, ModeBView, ProjectId, UiMode } from "./types";

const NODE_TYPES: NodeTypes = {
  feature: FeatureNode,
  domainGroup: DomainGroupNode,
  platform: PlatformServiceNode,
  dockLane: DockLaneNode,
};

export default function App() {
  const [projectId, setProjectId] = useState<ProjectId>(DEFAULT_PROJECT_ID);
  const project = useMemo(() => getProject(projectId), [projectId]);

  const [mode, setMode] = useState<UiMode>("A");
  const [view, setView] = useState<ModeBView>("tree");
  const [collapsed, setCollapsed] = useState<Set<string>>(new Set());
  const [humanOverrides, setHumanOverrides] = useState<Record<string, Level>>({});
  const [approvedLinks, setApprovedLinks] = useState<ApprovedLink[]>([]);
  const [rejectedIds, setRejectedIds] = useState<Set<string>>(new Set());
  const [inboxOpen, setInboxOpen] = useState(false);
  const [digestCollapsed, setDigestCollapsed] = useState(false);
  const [filters, setFilters] = useState<LayoutFilters>({ digest: false, trust: false, drift: false });
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [hoverId, setHoverId] = useState<string | null>(null);

  const [nodes, setNodes, onNodesChange] = useNodesState<PDIGNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<PDIGEdge>([]);

  const toggleCollapse = useCallback((domainId: string) => {
    setCollapsed((prev) => {
      const next = new Set(prev);
      if (next.has(domainId)) next.delete(domainId);
      else next.add(domainId);
      return next;
    });
  }, []);

  // --- derived data -------------------------------------------------------
  const links = useMemo(() => effectiveLinks(project, approvedLinks), [project, approvedLinks]);
  const byNode = useMemo(() => evidenceByNode(project, links), [project, links]);
  const overnight = useMemo(() => overnightNodeIds(byNode), [byNode]);
  const adoption = useMemo(() => adoptionMetrics(project, links), [project, links]);
  const blocks = useMemo(() => blocksPairs(project), [project]);

  const inboxItems = useMemo(
    () =>
      project.inbox
        .filter((i) => !rejectedIds.has(i.evidenceId))
        .filter((i) => !approvedLinks.some((a) => a.projectId === project.id && a.evidenceId === i.evidenceId))
        .flatMap((suggestion) => {
          const evidence = project.evidence.find((e) => e.id === suggestion.evidenceId);
          return evidence ? [{ evidence, suggestion }] : [];
        }),
    [project, rejectedIds, approvedLinks],
  );

  const digestStats: DigestStats = useMemo(
    () => ({
      evidence: project.evidence.length,
      changed: overnight.size,
      trustGaps: project.features.filter((f) => f.autoLevel > (humanOverrides[f.id] ?? f.humanLevel)).length,
      drifts: project.features.filter((f) => f.driftStatus !== "ok").length,
    }),
    [project, overnight, humanOverrides],
  );

  const digestItems: DigestItem[] = useMemo(
    () =>
      project.features
        .filter((f) => overnight.has(f.id))
        .map((f) => ({
          id: f.id,
          title: f.title,
          domain: f.domain,
          prCount: byNode.get(f.id)?.length ?? 0,
          stream: f.activeStream,
          gap: f.autoLevel > (humanOverrides[f.id] ?? f.humanLevel),
          drift: f.driftStatus !== "ok",
        })),
    [project, overnight, byNode, humanOverrides],
  );

  const selectedFeature = useMemo(
    () => (selectedId ? project.features.find((f) => f.id === selectedId) ?? null : null),
    [selectedId, project],
  );

  const drawerEvidence: DrawerEvidence[] = useMemo(() => {
    if (!selectedFeature) return [];
    return (byNode.get(selectedFeature.id) ?? []).map((item) => {
      const link = links.find((l) => l.evidenceId === item.id && l.nodeId === selectedFeature.id);
      const blast = links
        .filter((l) => l.evidenceId === item.id && l.nodeId !== selectedFeature.id)
        .map((l) => nodeTitle(project, l.nodeId));
      return { item, linkSource: link?.linkSource ?? "deterministic", confidence: link?.confidence, blast };
    });
  }, [selectedFeature, byNode, links, project]);

  // --- layout engine (T4) -------------------------------------------------
  const computed = useMemo(
    () => computeLayout(project, { mode, view, collapsed, humanOverrides, links, overnight, filters, onToggleCollapse: toggleCollapse }),
    [project, mode, view, collapsed, humanOverrides, links, overnight, filters, toggleCollapse],
  );

  // Sync computed layout into RF state; keep user-dragged positions within the
  // same layout (invariant 6: pinned coordinates are never overwritten).
  const layoutKey = `${projectId}|${mode}|${view}`;
  const layoutKeyRef = useRef(layoutKey);
  useEffect(() => {
    const resetPositions = layoutKeyRef.current !== layoutKey;
    layoutKeyRef.current = layoutKey;
    setNodes((prev) => {
      if (resetPositions || prev.length === 0) return computed.nodes;
      const oldPositions = new Map(prev.map((n) => [n.id, n.position] as const));
      return computed.nodes.map((n) => {
        const old = oldPositions.get(n.id);
        return old ? { ...n, position: old } : n;
      });
    });
    setEdges(computed.edges);
  }, [computed, layoutKey, setNodes, setEdges]);

  // Selection highlight without touching positions.
  useEffect(() => {
    setNodes((ns) =>
      ns.map((n): PDIGNode => {
        const next = n.id === selectedId;
        if (n.type === "feature") {
          return n.data.uiSelected === next ? n : { ...n, data: { ...n.data, uiSelected: next } };
        }
        if (n.type === "platform") {
          return n.data.uiSelected === next ? n : { ...n, data: { ...n.data, uiSelected: next } };
        }
        return n;
      }),
    );
  }, [selectedId, setNodes]);

  // Mode C: platform edges revealed on hover/select only (T4).
  const activeId = hoverId ?? selectedId;
  useEffect(() => {
    setEdges((es) =>
      es.map((e) =>
        e.data?.platform
          ? { ...e, hidden: !(activeId && (e.source === activeId || e.target === activeId)) }
          : e,
      ),
    );
  }, [activeId, computed, setEdges]);

  // Esc closes drawer / inbox.
  useEffect(() => {
    const handler = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setInboxOpen(false);
        setSelectedId(null);
      }
    };
    window.addEventListener("keydown", handler);
    return () => window.removeEventListener("keydown", handler);
  }, []);

  // --- handlers -----------------------------------------------------------
  const onNodeClick = useCallback((_event: ReactMouseEvent, node: PDIGNode) => {
    if (node.type === "feature") setSelectedId(node.id);
  }, []);
  const onNodeMouseEnter = useCallback((_event: ReactMouseEvent, node: PDIGNode) => setHoverId(node.id), []);
  const onNodeMouseLeave = useCallback(() => setHoverId(null), []);

  const selectProject = useCallback((id: ProjectId) => {
    setProjectId(id);
    setSelectedId(null);
    setHoverId(null);
    setCollapsed(new Set());
  }, []);

  const toggleFilter = useCallback((f: keyof LayoutFilters) => {
    setFilters((prev) => ({ ...prev, [f]: !prev[f] }));
  }, []);

  const setHumanLevel = useCallback((nodeId: string, level: Level) => {
    setHumanOverrides((prev) => ({ ...prev, [nodeId]: level }));
  }, []);

  const approveInboxItem = useCallback(
    (suggestion: JudgementItem) => {
      setApprovedLinks((prev) => [
        ...prev,
        {
          projectId,
          evidenceId: suggestion.evidenceId,
          nodeId: suggestion.suggestedNodeId,
          linkSource: "manual",
          confidence: suggestion.confidence,
        },
      ]);
    },
    [projectId],
  );

  const rejectInboxItem = useCallback((evidenceId: string) => {
    setRejectedIds((prev) => new Set(prev).add(evidenceId));
  }, []);

  const acceptedCount = approvedLinks.filter((l) => l.projectId === projectId).length;

  return (
    <div className="flex h-full flex-col overflow-hidden">
      <TopBar
        projects={PROJECTS}
        activeProject={project}
        onSelectProject={selectProject}
        mode={mode}
        onSelectMode={setMode}
        view={view}
        onSelectView={setView}
        filters={filters}
        onToggleFilter={toggleFilter}
        adoption={adoption}
        inboxCount={inboxItems.length}
        onOpenInbox={() => setInboxOpen(true)}
      />

      <div className="relative flex-1">
        <ReactFlow
          key={layoutKey}
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          nodeTypes={NODE_TYPES}
          fitView
          fitViewOptions={{ padding: 0.15, maxZoom: 0.95 }}
          minZoom={0.12}
          maxZoom={1.5}
          nodesConnectable={false}
          deleteKeyCode={null}
          onNodeClick={onNodeClick}
          onNodeMouseEnter={onNodeMouseEnter}
          onNodeMouseLeave={onNodeMouseLeave}
          onPaneClick={() => setSelectedId(null)}
        >
          <Background variant={BackgroundVariant.Dots} gap={22} size={1.4} color="#cbd5e1" />
          <Controls showInteractive={false} />
          <MiniMap pannable zoomable bgColor="#f8fafc" maskColor="rgba(226, 232, 240, 0.6)" />

          <OvernightDigestPanel
            stats={digestStats}
            items={digestItems}
            blocks={blocks}
            collapsed={digestCollapsed}
            onToggleCollapse={() => setDigestCollapsed((c) => !c)}
            onFocusNode={setSelectedId}
          />

          <Panel position="bottom-center" className="!mb-2">
            <div className="flex items-center gap-3 rounded-lg border border-slate-200 bg-white/95 px-3 py-1.5 text-[10px] font-medium text-slate-500 shadow-card">
              <span className="flex items-center gap-1.5">
                <svg width="18" height="4">
                  <line x1="0" y1="2" x2="18" y2="2" stroke="#94a3b8" strokeWidth="1.6" />
                </svg>
                depends_on
              </span>
              <span className="flex items-center gap-1.5">
                <svg width="18" height="4">
                  <line x1="0" y1="2" x2="18" y2="2" stroke="#ef4444" strokeWidth="1.8" strokeDasharray="5 3" />
                </svg>
                blocks
              </span>
              {mode === "C" && (
                <span className="flex items-center gap-1.5">
                  <svg width="18" height="4">
                    <line x1="0" y1="2" x2="18" y2="2" stroke="#94a3b8" strokeWidth="1.6" strokeDasharray="2 3" />
                  </svg>
                  → Платформа (hover)
                </span>
              )}
              <span className="flex items-center gap-1 rounded bg-amber-100 px-1.5 py-0.5 font-semibold text-amber-700">
                <ShieldAlert size={10} />
                Trust Gap
              </span>
              <span className="flex items-center gap-1 rounded bg-red-100 px-1.5 py-0.5 font-semibold text-red-600">
                <TriangleAlert size={10} />
                Drift
              </span>
            </div>
          </Panel>
        </ReactFlow>

        {selectedFeature && (
          <SideDrawer
            feature={selectedFeature}
            effectiveHuman={humanOverrides[selectedFeature.id] ?? selectedFeature.humanLevel}
            evidence={drawerEvidence}
            onSetHumanLevel={setHumanLevel}
            onClose={() => setSelectedId(null)}
          />
        )}

        {inboxOpen && (
          <JudgementInbox
            items={inboxItems}
            nodeTitle={(id) => nodeTitle(project, id)}
            acceptedCount={acceptedCount}
            rejectedCount={rejectedIds.size}
            onApprove={approveInboxItem}
            onReject={rejectInboxItem}
            onClose={() => setInboxOpen(false)}
          />
        )}
      </div>
    </div>
  );
}
