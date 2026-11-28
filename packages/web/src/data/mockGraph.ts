import type {
  Domain,
  EvidenceItem,
  EvidenceLink,
  GraphFeature,
  JudgementItem,
  PlatformService,
  Project,
} from "../types";
import { NARRATIVEFOX_PROJECT } from "./narrativefoxProject";

// ---------------------------------------------------------------------------
// Mock dataset for openspec/changes/001-ux-prototype (T2).
// Main SaaS: 35 features / 4 domains / 3 shared platform services /
// 12 overnight PR & commits (M:N evidence_node_links) / 4 unmapped inbox PRs.
// CanvasDesk: compact second project for the mock Project Switcher (T5).
// No backend, no real GitHub calls (Anti-Scope).
// ---------------------------------------------------------------------------

export const OVERNIGHT_WINDOW_LABEL = "ночь 27 → 28 ноя, 09:00";

/** 4 cloud + 2 local agent streams (AGENTS.md §3). */
export const STREAM_LABEL: Record<string, string> = {
  "cloud-1": "Cloud #1",
  "cloud-2": "Cloud #2",
  "cloud-3": "Cloud #3",
  "cloud-4": "Cloud #4",
  "dsh-5": "dsh #5",
  "dsh-6": "dsh #6",
};

export const LEVEL_LABEL: Record<number, string> = {
  0: "Создан",
  1: "Спека",
  2: "PR",
  3: "Смержен",
  4: "Тесты",
  5: "Релиз",
};

export const DOMAIN_STYLES: Record<
  string,
  { chip: string; border: string; headerBg: string; dot: string; bar: string }
> = {
  onboarding: {
    chip: "bg-sky-100 text-sky-700",
    border: "border-sky-300",
    headerBg: "bg-sky-50",
    dot: "bg-sky-500",
    bar: "bg-sky-500",
  },
  core: {
    chip: "bg-violet-100 text-violet-700",
    border: "border-violet-300",
    headerBg: "bg-violet-50",
    dot: "bg-violet-500",
    bar: "bg-violet-500",
  },
  billing: {
    chip: "bg-emerald-100 text-emerald-700",
    border: "border-emerald-300",
    headerBg: "bg-emerald-50",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
  },
  analytics: {
    chip: "bg-amber-100 text-amber-700",
    border: "border-amber-300",
    headerBg: "bg-amber-50",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
  },
  canvas: {
    chip: "bg-rose-100 text-rose-700",
    border: "border-rose-300",
    headerBg: "bg-rose-50",
    dot: "bg-rose-500",
    bar: "bg-rose-500",
  },
  // NarrativeFox (real issues import) — generated domain ids
  "nfx-payments": {
    chip: "bg-emerald-100 text-emerald-700",
    border: "border-emerald-300",
    headerBg: "bg-emerald-50",
    dot: "bg-emerald-500",
    bar: "bg-emerald-500",
  },
  "nfx-publish": {
    chip: "bg-sky-100 text-sky-700",
    border: "border-sky-300",
    headerBg: "bg-sky-50",
    dot: "bg-sky-500",
    bar: "bg-sky-500",
  },
  "nfx-workflow": {
    chip: "bg-violet-100 text-violet-700",
    border: "border-violet-300",
    headerBg: "bg-violet-50",
    dot: "bg-violet-500",
    bar: "bg-violet-500",
  },
  "nfx-base-v2": {
    chip: "bg-indigo-100 text-indigo-700",
    border: "border-indigo-300",
    headerBg: "bg-indigo-50",
    dot: "bg-indigo-500",
    bar: "bg-indigo-500",
  },
  "nfx-infra": {
    chip: "bg-zinc-100 text-zinc-700",
    border: "border-zinc-300",
    headerBg: "bg-zinc-50",
    dot: "bg-zinc-500",
    bar: "bg-zinc-500",
  },
  "nfx-product": {
    chip: "bg-rose-100 text-rose-700",
    border: "border-rose-300",
    headerBg: "bg-rose-50",
    dot: "bg-rose-500",
    bar: "bg-rose-500",
  },
  "nfx-misc": {
    chip: "bg-amber-100 text-amber-700",
    border: "border-amber-300",
    headerBg: "bg-amber-50",
    dot: "bg-amber-500",
    bar: "bg-amber-500",
  },
};

export const STREAM_STYLES: Record<string, string> = {
  "cloud-1": "bg-blue-100 text-blue-700 ring-blue-200",
  "cloud-2": "bg-indigo-100 text-indigo-700 ring-indigo-200",
  "cloud-3": "bg-cyan-100 text-cyan-700 ring-cyan-200",
  "cloud-4": "bg-teal-100 text-teal-700 ring-teal-200",
  "dsh-5": "bg-orange-100 text-orange-700 ring-orange-200",
  "dsh-6": "bg-pink-100 text-pink-700 ring-pink-200",
};

// ---------------------------------------------------------------------------
// Main SaaS — platform services (сквозные сервисы, ADR-004.5)
// ---------------------------------------------------------------------------

const mainServices: PlatformService[] = [
  { id: "auth-core", title: "Auth Core", subtitle: "Сессии · OAuth · RBAC", dependsOn: ["db-layer"] },
  { id: "db-layer", title: "Postgres / PGlite", subtitle: "Drizzle pg-core", dependsOn: [] },
  { id: "event-bus", title: "Event Bus", subtitle: "Потоки агентов · Webhooks", dependsOn: ["db-layer"] },
];

// ---------------------------------------------------------------------------
// Main SaaS — 35 features across 4 domains
// ---------------------------------------------------------------------------

type FeatureSeed = {
  id: string;
  title: string;
  domain: Domain["id"];
  stage: 1 | 2 | 3 | 4;
  auto: GraphFeature["autoLevel"];
  human: GraphFeature["humanLevel"];
  drift?: GraphFeature["driftStatus"];
  deps: string[];
  stream?: GraphFeature["activeStream"];
  toBe?: GraphFeature["spec"]["toBe"];
  modules?: string[];
  valid?: boolean;
  design?: boolean;
  summary: string;
};

const seeds: FeatureSeed[] = [
  // --- Onboarding (8) — Stage 1 · Активация --------------------------------
  { id: "onb-magic-link", title: "Magic-Link вход", domain: "onboarding", stage: 1, auto: 2, human: 1, deps: ["auth-core"], stream: "cloud-1", design: true, summary: "Вход по одноразовой ссылке без пароля; ресенд с троттлингом." },
  { id: "onb-profile-setup", title: "Профиль и воркспейс", domain: "onboarding", stage: 1, auto: 3, human: 3, deps: ["auth-core"], summary: "Мастер первого входа: имя, роль, создание воркспейса." },
  { id: "onb-invite-flow", title: "Приглашение команды", domain: "onboarding", stage: 1, auto: 1, human: 0, deps: ["onb-profile-setup", "event-bus"], summary: "Инвайты по email, роли по умолчанию, событие в шину." },
  { id: "onb-checklist", title: "Чек-лист активации", domain: "onboarding", stage: 1, auto: 3, human: 2, drift: "warning", deps: ["event-bus"], summary: "Персональный onboarding-чеклист, прогресс из событий шины." },
  { id: "onb-sample-data", title: "Демо-датасет", domain: "onboarding", stage: 1, auto: 2, human: 2, deps: ["db-layer"], summary: "Seeding реалистичного демо-проекта для пустого воркспейса." },
  { id: "onb-empty-states", title: "Empty States UI", domain: "onboarding", stage: 1, auto: 3, human: 3, deps: [], summary: "Zero-data экраны с CTA для всех ключевых разделов." },
  { id: "onb-tour", title: "Интерактивный тур", domain: "onboarding", stage: 1, auto: 1, human: 0, drift: "warning", deps: ["onb-checklist"], summary: "Coach-marks по экрану графа при первом визите." },
  { id: "onb-repo-connect", title: "Подключение GitHub-репо", domain: "onboarding", stage: 1, auto: 2, human: 0, deps: ["auth-core", "db-layer"], design: true, summary: "GitHub App OAuth, выбор репозитория, сохранение installation id." },

  // --- Core Product (12) — Stage 2 · Граф и агенты -------------------------
  { id: "core-graph-canvas", title: "Граф-холст (React Flow)", domain: "core", stage: 2, auto: 3, human: 2, deps: ["db-layer"], stream: "dsh-5", design: true, summary: "Единый холст графа: ноды, рёбра, зум, пин координат." },
  { id: "core-node-drawer", title: "Drawer доказательств", domain: "core", stage: 2, auto: 2, human: 2, deps: ["core-graph-canvas"], summary: "Layer 3: спека, PR/коммиты (M:N), UI-превью по клику на ноду." },
  { id: "core-dag-compiler", title: "DAG-компилятор OpenSpec", domain: "core", stage: 2, auto: 4, human: 3, deps: [], stream: "cloud-2", toBe: 5, summary: "Компиляция графа из YAML-шапок openspec/specs (ADR-004.1)." },
  { id: "core-auto-linker", title: "Детерминированный авто-линкер", domain: "core", stage: 2, auto: 3, human: 3, drift: "warning", deps: ["core-dag-compiler"], summary: "Эшелон 1: теги [node:], aliases, modules → привязка PR без LLM." },
  { id: "core-level-gates", title: "Детерминированные гейты L0–L5", domain: "core", stage: 2, auto: 4, human: 4, deps: ["core-auto-linker"], toBe: 5, summary: "auto_level строго из фактов Git/CI: спека → PR → merge → @node тест → релиз." },
  { id: "core-drift-auditor", title: "LLM Drift-аудитор", domain: "core", stage: 2, auto: 2, human: 1, deps: ["core-level-gates", "event-bus"], summary: "Фоновый аудитор: только drift_status = warning, никогда не повышает auto_level." },
  { id: "core-layout-modes", title: "Режимы раскладки A/B/C", domain: "core", stage: 2, auto: 2, human: 1, deps: ["core-graph-canvas"], stream: "cloud-3", design: true, summary: "Единый холст / 2 вида / платформенный док — валидация на прототипе." },
  { id: "core-realtime-sync", title: "Realtime-синхронизация", domain: "core", stage: 2, auto: 1, human: 0, drift: "warning", deps: ["event-bus", "auth-core"], summary: "WebSocket-комнаты project:<id>, live-позиции стримов агентов." },
  { id: "core-multi-tenant", title: "Multi-Tenant Scoping", domain: "core", stage: 2, auto: 3, human: 3, deps: ["auth-core", "db-layer"], toBe: 5, summary: "project_id в каждой таблице, роуте и комнате (ADR-001)." },
  { id: "core-adapter-spi", title: "Интерфейсы адаптеров", domain: "core", stage: 2, auto: 3, human: 2, deps: [], summary: "TrackerAdapter / RepoAdapter / DesignAdapter в packages/shared." },
  { id: "core-github-adapter", title: "GitHub Repo Adapter", domain: "core", stage: 2, auto: 2, human: 0, deps: ["core-adapter-spi"], stream: "cloud-4", summary: "Синк PR, коммитов, CI-статусов; ночная выборка для Digest." },
  { id: "core-design-adapter", title: "Design Preview Adapter", domain: "core", stage: 2, auto: 1, human: 0, deps: ["core-adapter-spi"], design: true, summary: "Thumbnail + deep links на доску/artboard, без встроенного редактора." },

  // --- Billing (8) — Stage 3 · Монетизация ---------------------------------
  { id: "billing-plans", title: "Каталог тарифов", domain: "billing", stage: 3, auto: 3, human: 3, deps: ["db-layer"], summary: "Free / Solo / Team, лимиты агентов и стримов на тариф." },
  { id: "billing-checkout", title: "Checkout Flow", domain: "billing", stage: 3, auto: 2, human: 1, deps: ["billing-plans", "auth-core"], stream: "cloud-1", design: true, summary: "Stripe Checkout, ретрай на 3DS,-success редирект в онбординг." },
  { id: "billing-webhooks", title: "Stripe Webhooks: идемпотентность", domain: "billing", stage: 3, auto: 2, human: 0, drift: "warning", deps: ["billing-checkout", "event-bus"], summary: "Ретраи вебхуков без дублей; signature replay guard." },
  { id: "billing-usage-meter", title: "Usage Metering", domain: "billing", stage: 3, auto: 2, human: 2, deps: ["event-bus", "db-layer"], summary: "Счётчики запусков агентов и стримов из шины событий." },
  { id: "billing-invoices", title: "Инвойсы и история", domain: "billing", stage: 3, auto: 1, human: 0, deps: ["billing-usage-meter"], summary: "PDF-инвойсы, история платежей, налоговые поля." },
  { id: "billing-proration", title: "Прорация мест", domain: "billing", stage: 3, auto: 1, human: 0, drift: "blocked", deps: ["billing-checkout"], valid: false, summary: "Пересчёт при смене тарифа в середине цикла; ждёт юр. проверки формул." },
  { id: "billing-trial-expiry", title: "Письма об окончании триала", domain: "billing", stage: 3, auto: 2, human: 1, deps: ["billing-plans", "event-bus"], summary: "D-3 / D-0 письма, конверсия в платный план." },
  { id: "billing-b2b", title: "B2B-инвойсирование (wire)", domain: "billing", stage: 3, auto: 0, human: 0, deps: ["billing-invoices"], valid: false, summary: "Оплата по счёту для B2B; YAML-шапка спеки не оформлена." },

  // --- Analytics (7) — Stage 4 · Доказательство ROI ------------------------
  { id: "an-event-ingest", title: "Ingest событий", domain: "analytics", stage: 4, auto: 3, human: 2, deps: ["event-bus", "db-layer"], summary: "Приём и нормализация событий агентов в аналитическое хранилище." },
  { id: "an-adoption-dash", title: "Дашборд Adoption", domain: "analytics", stage: 4, auto: 2, human: 2, deps: ["an-event-ingest", "billing-usage-meter"], design: true, summary: "Adoption Bar: Deterministic Link Rate и Spec Coverage (ADR-004.3)." },
  { id: "an-agent-timeline", title: "Timeline активности агентов", domain: "analytics", stage: 4, auto: 2, human: 1, deps: ["an-event-ingest"], summary: "Хронология действий 4+2 потоков по узлам графа." },
  { id: "an-mttr", title: "MTTR / Cycle Time", domain: "analytics", stage: 4, auto: 1, human: 0, deps: ["an-adoption-dash"], summary: "Метрики скорости итерации: время от PR до проверки человеком." },
  { id: "an-digest-engine", title: "Движок Overnight Digest", domain: "analytics", stage: 4, auto: 2, human: 0, deps: ["an-agent-timeline", "event-bus"], stream: "cloud-3", summary: "Ночная выборка изменений, Trust Gap и Drift для сценария 9:00." },
  { id: "an-export", title: "CSV / API Export", domain: "analytics", stage: 4, auto: 1, human: 1, deps: ["an-event-ingest"], summary: "Выгрузка метрик для внешних дашбордов." },
  { id: "an-anomaly", title: "Anomaly Flags (Kill Switch)", domain: "analytics", stage: 4, auto: 1, human: 0, drift: "warning", deps: ["an-digest-engine"], valid: false, summary: "Аномалии трат агентов, ручной Kill Switch; шапка спеки не оформлена." },
];

const stageName: Record<number, string> = {
  1: "1-onboarding",
  2: "2-core",
  3: "3-monetization",
  4: "4-insights",
};

function buildFeature(seed: FeatureSeed): GraphFeature {
  const moduleList = seed.modules ?? (seed.domain === "core"
    ? ["packages/core/**", "packages/web/**"]
    : [`packages/${seed.domain}/**`, "packages/web/**"]);
  return {
    id: seed.id,
    title: seed.title,
    domain: seed.domain,
    stage: seed.stage,
    autoLevel: seed.auto,
    humanLevel: seed.human,
    driftStatus: seed.drift ?? "ok",
    dependsOn: seed.deps,
    activeStream: seed.stream,
    design: seed.design
      ? {
          boardUrl: `https://figma.mock/pdig/board/${seed.id}`,
          artboardUrl: `https://figma.mock/pdig/artboard/${seed.id}`,
        }
      : undefined,
    spec: {
      id: seed.id,
      aliases: seed.id.includes("dag-compiler") ? ["spec-graph-v1"] : undefined,
      stage: stageName[seed.stage],
      domain: seed.domain,
      dependsOn: seed.deps,
      modules: moduleList,
      toBe: seed.toBe ?? 4,
      valid: seed.valid ?? true,
      summary: seed.summary,
    },
  };
}

const mainFeatures: GraphFeature[] = seeds.map(buildFeature);

// ---------------------------------------------------------------------------
// Main SaaS — overnight evidence (12 PR/commits) + M:N links + Judgement Inbox
// ---------------------------------------------------------------------------

const mainEvidence: EvidenceItem[] = [
  { id: "pr-142", kind: "pr", externalId: "PR-142", title: "feat(onboarding): throttle magic-link resend [node:onb-magic-link]", url: "https://github.com/danku13/pdig/pull/142", author: "cloud-1", createdAt: "2026-11-27T22:14:00+03:00", status: "merged", ci: "passing", agent: "cloud-1" },
  { id: "pr-143", kind: "pr", externalId: "PR-143", title: "feat(core): alias resolution in DAG compiler [node:core-dag-compiler]", url: "https://github.com/danku13/pdig/pull/143", author: "cloud-2", createdAt: "2026-11-27T23:02:00+03:00", status: "merged", ci: "passing", agent: "cloud-2" },
  { id: "pr-144", kind: "pr", externalId: "PR-144", title: "fix(core): auto-linker alias fallback [node:core-auto-linker]", url: "https://github.com/danku13/pdig/pull/144", author: "cloud-2", createdAt: "2026-11-28T00:41:00+03:00", status: "merged", ci: "passing", agent: "cloud-2" },
  { id: "pr-145", kind: "pr", externalId: "PR-145", title: "feat(web): platform dock for Mode C [node:core-layout-modes]", url: "https://github.com/danku13/pdig/pull/145", author: "cloud-3", createdAt: "2026-11-28T01:26:00+03:00", status: "open", ci: "passing", agent: "cloud-3" },
  { id: "pr-146", kind: "pr", externalId: "PR-146", title: "feat(billing): checkout retry on 3DS [node:billing-checkout]", url: "https://github.com/danku13/pdig/pull/146", author: "cloud-1", createdAt: "2026-11-28T02:03:00+03:00", status: "open", ci: "failing", agent: "cloud-1" },
  { id: "pr-147", kind: "pr", externalId: "PR-147", title: "feat(analytics): digest rollup query [node:an-digest-engine]", url: "https://github.com/danku13/pdig/pull/147", author: "cloud-3", createdAt: "2026-11-28T03:15:00+03:00", status: "open", ci: "passing", agent: "cloud-3" },
  { id: "pr-148", kind: "pr", externalId: "PR-148", title: "feat(core): PR sync for GitHub adapter [node:core-github-adapter]", url: "https://github.com/danku13/pdig/pull/148", author: "cloud-4", createdAt: "2026-11-28T04:05:00+03:00", status: "draft", ci: "none", agent: "cloud-4" },
  { id: "pr-149", kind: "pr", externalId: "PR-149", title: "fix(billing): webhook signature replay guard [node:billing-webhooks]", url: "https://github.com/danku13/pdig/pull/149", author: "cloud-4", createdAt: "2026-11-28T05:22:00+03:00", status: "open", ci: "passing", agent: "cloud-4" },
  { id: "pr-150", kind: "pr", externalId: "PR-150", title: "feat(analytics): adoption pill aggregates [node:an-adoption-dash]", url: "https://github.com/danku13/pdig/pull/150", author: "dsh-6", createdAt: "2026-11-28T06:10:00+03:00", status: "open", ci: "passing", agent: "dsh-6" },
  { id: "c-7f3a", kind: "commit", externalId: "c-7f3a9d", title: "perf(web): canvas virtualization for 40+ nodes", url: "https://github.com/danku13/pdig/commit/7f3a9d", author: "dsh-5", createdAt: "2026-11-27T21:48:00+03:00", status: "merged", ci: "passing", agent: "dsh-5" },
  { id: "c-b21e", kind: "commit", externalId: "c-b21e02", title: "chore(db): migration 0042 readiness indexes", url: "https://github.com/danku13/pdig/commit/b21e02", author: "cloud-2", createdAt: "2026-11-27T23:37:00+03:00", status: "merged", ci: "passing", agent: "cloud-2" },
  { id: "c-9c04", kind: "commit", externalId: "c-9c0471", title: "test(core): deterministic gate fixtures @node:core-level-gates", url: "https://github.com/danku13/pdig/commit/9c0471", author: "cloud-2", createdAt: "2026-11-28T00:12:00+03:00", status: "merged", ci: "passing", agent: "cloud-2" },
];

/** Unmapped PRs from the overnight batch LLM (ADR-004.4, Judgement Inbox). */
const inboxEvidence: EvidenceItem[] = [
  { id: "pr-151", kind: "pr", externalId: "PR-151", title: "refactor(core): extract RequestContext helpers", url: "https://github.com/danku13/pdig/pull/151", author: "cloud-1", createdAt: "2026-11-28T04:44:00+03:00", status: "open", ci: "passing", agent: "cloud-1" },
  { id: "pr-152", kind: "pr", externalId: "PR-152", title: "fix(web): contrast on readiness bars", url: "https://github.com/danku13/pdig/pull/152", author: "dsh-6", createdAt: "2026-11-28T05:07:00+03:00", status: "open", ci: "passing", agent: "dsh-6" },
  { id: "pr-153", kind: "pr", externalId: "PR-153", title: "feat(billing): webhook dead-letter queue", url: "https://github.com/danku13/pdig/pull/153", author: "cloud-4", createdAt: "2026-11-28T05:51:00+03:00", status: "open", ci: "failing", agent: "cloud-4" },
  { id: "pr-154", kind: "pr", externalId: "PR-154", title: "chore(analytics): nightly digest cron schedule", url: "https://github.com/danku13/pdig/pull/154", author: "cloud-3", createdAt: "2026-11-28T06:35:00+03:00", status: "open", ci: "passing", agent: "cloud-3" },
];

const mainLinks: EvidenceLink[] = [
  { evidenceId: "pr-142", nodeId: "onb-magic-link", linkSource: "deterministic" },
  { evidenceId: "pr-142", nodeId: "onb-profile-setup", linkSource: "deterministic" },
  { evidenceId: "pr-143", nodeId: "core-dag-compiler", linkSource: "deterministic" },
  { evidenceId: "pr-144", nodeId: "core-auto-linker", linkSource: "deterministic" },
  { evidenceId: "pr-144", nodeId: "core-level-gates", linkSource: "deterministic" },
  { evidenceId: "pr-145", nodeId: "core-layout-modes", linkSource: "deterministic" },
  { evidenceId: "pr-146", nodeId: "billing-checkout", linkSource: "deterministic" },
  { evidenceId: "pr-146", nodeId: "billing-plans", linkSource: "deterministic" },
  { evidenceId: "pr-147", nodeId: "an-digest-engine", linkSource: "deterministic" },
  { evidenceId: "pr-148", nodeId: "core-github-adapter", linkSource: "deterministic" },
  { evidenceId: "pr-149", nodeId: "billing-webhooks", linkSource: "deterministic" },
  { evidenceId: "pr-150", nodeId: "an-adoption-dash", linkSource: "deterministic" },
  { evidenceId: "pr-150", nodeId: "an-event-ingest", linkSource: "deterministic" },
  { evidenceId: "c-7f3a", nodeId: "core-graph-canvas", linkSource: "deterministic" },
  { evidenceId: "c-b21e", nodeId: "db-layer", linkSource: "deterministic" },
  { evidenceId: "c-b21e", nodeId: "core-multi-tenant", linkSource: "deterministic" },
  { evidenceId: "c-9c04", nodeId: "core-level-gates", linkSource: "deterministic" },
];

const mainInbox: JudgementItem[] = [
  { evidenceId: "pr-151", suggestedNodeId: "core-multi-tenant", confidence: 72, reason: "paths: packages/core/src/context/** · ключевые слова RequestContext, project_id" },
  { evidenceId: "pr-152", suggestedNodeId: "core-layout-modes", confidence: 64, reason: "paths: packages/web/src/nodes/** · затронуты readiness-бары фич" },
  { evidenceId: "pr-153", suggestedNodeId: "billing-webhooks", confidence: 58, reason: "paths: packages/billing/webhooks/** · совпадение домена billing" },
  { evidenceId: "pr-154", suggestedNodeId: "an-digest-engine", confidence: 77, reason: "workflow: nightly-digest.yml · cron вызывает digest rollup job" },
];

// ---------------------------------------------------------------------------
// CanvasDesk — compact second project for the mock Project Switcher
// ---------------------------------------------------------------------------

const canvasDomains: Domain[] = [{ id: "canvas", title: "Canvas Core", hint: "Stage 2 · Доска и соавторы" }];

const canvasFeatures: GraphFeature[] = (
  [
    { id: "board-canvas", title: "Бесконечная доска", domain: "canvas", stage: 2, auto: 3, human: 2, deps: ["db-layer"], stream: "dsh-5", design: true, summary: "Pan/zoom canvas с виртуализацией объектов." },
    { id: "board-layers", title: "Слои и z-order", domain: "canvas", stage: 2, auto: 2, human: 2, deps: ["board-canvas"], summary: "Панель слоёв, групповые операции, блокировки." },
    { id: "board-cursors", title: "Курсоры соавторов", domain: "canvas", stage: 2, auto: 1, human: 0, drift: "warning", deps: ["auth-core", "event-bus"], summary: "Live-курсоры иPresence через realtime-канал." },
    { id: "board-comments", title: "Комментарии", domain: "canvas", stage: 2, auto: 2, human: 1, deps: ["board-layers", "event-bus"], summary: "Треды комментариев, привязанные к объектам доски." },
    { id: "board-export", title: "Экспорт PNG / SVG", domain: "canvas", stage: 2, auto: 3, human: 3, deps: ["board-canvas"], summary: "Экспорт выделения и всей доски, dpi-настройки." },
    { id: "board-templates", title: "Шаблоны досок", domain: "canvas", stage: 2, auto: 1, human: 0, deps: ["board-layers"], summary: "Галерея стартовых шаблонов для новых воркспейсов." },
  ] as FeatureSeed[]
).map(buildFeature);

const canvasEvidence: EvidenceItem[] = [
  { id: "pr-201", kind: "pr", externalId: "PR-201", title: "feat(board): live cursors MVP [node:board-cursors]", url: "https://github.com/danku13/pdig/pull/201", author: "dsh-5", createdAt: "2026-11-28T02:30:00+03:00", status: "open", ci: "passing", agent: "dsh-5" },
  { id: "pr-202", kind: "pr", externalId: "PR-202", title: "fix(export): dpi scaling on retina", url: "https://github.com/danku13/pdig/pull/202", author: "cloud-4", createdAt: "2026-11-28T04:02:00+03:00", status: "open", ci: "passing", agent: "cloud-4" },
];

const canvasLinks: EvidenceLink[] = [
  { evidenceId: "pr-201", nodeId: "board-cursors", linkSource: "deterministic" },
  { evidenceId: "pr-201", nodeId: "board-comments", linkSource: "deterministic" },
];

const canvasInbox: JudgementItem[] = [
  { evidenceId: "pr-202", suggestedNodeId: "board-export", confidence: 66, reason: "paths: packages/web/src/export/** · dpi-масштабирование" },
];

// ---------------------------------------------------------------------------

export const PROJECTS: Project[] = [
  {
    id: "main-saas",
    name: "Main SaaS",
    domainList: [
      { id: "onboarding", title: "Onboarding", hint: "Stage 1 · Активация" },
      { id: "core", title: "Core Product", hint: "Stage 2 · Граф и агенты" },
      { id: "billing", title: "Billing", hint: "Stage 3 · Монетизация" },
      { id: "analytics", title: "Analytics", hint: "Stage 4 · Доказательство ROI" },
    ],
    features: mainFeatures,
    services: mainServices,
    evidence: [...mainEvidence, ...inboxEvidence],
    links: mainLinks,
    inbox: mainInbox,
    history: { prCount: 250, deterministicCount: 220 },
  },
  {
    id: "canvas-desk",
    name: "CanvasDesk",
    domainList: canvasDomains,
    features: canvasFeatures,
    services: mainServices,
    evidence: canvasEvidence,
    links: canvasLinks,
    inbox: canvasInbox,
    history: { prCount: 40, deterministicCount: 35 },
  },
  NARRATIVEFOX_PROJECT,
];

export const DEFAULT_PROJECT_ID: Project["id"] = "main-saas";

/** Extra directed edges with relation `blocks` (subset of graph_edges). */
export const BLOCKS_EDGES: Array<{ source: string; target: string; project: Project["id"] }> = [
  { source: "onb-repo-connect", target: "core-github-adapter", project: "main-saas" },
  { source: "core-github-adapter", target: "an-agent-timeline", project: "main-saas" },
  { source: "core-realtime-sync", target: "an-digest-engine", project: "main-saas" },
  { source: "billing-checkout", target: "billing-proration", project: "main-saas" },
  { source: "core-drift-auditor", target: "an-anomaly", project: "main-saas" },
];
