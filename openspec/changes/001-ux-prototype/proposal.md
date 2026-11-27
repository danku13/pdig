# Proposal: 001-ux-prototype (Interactive React Flow UX Validation)

## Problem & JTBD
Перед написанием бэкенда (PGlite, GitHubAdapter, API) необходимо на живом интерактивном прототипе проверить, какая визуальная модель графа лучше всего решает утренний сценарий соло-фаундера (9:00 AM Overnight Digest): за 60 секунд понять, что сделали 4 облачных + 2 локальных агента, где есть Trust Gap (`auto_level > human_level`) и что делать до вечера.

## Scope (In MVP Prototype)
- Автономное фронтенд-приложение в `packages/web` (Vite + React + TypeScript + React Flow + Tailwind CSS).
- Реалистичный моковый датасет (`mock-graph.json`): **35 фич**, **4 продуктовых домена** (Onboarding, Core Product, Billing, Analytics), **3 сквозных платформенных сервиса** (Auth Core, Postgres/PGlite, Event Bus) и **12 моковых PR/коммитов за ночь**.
- Переключатель **3 вариантов UX-раскладки** на одних и тех же данных:
  1. **Mode A (Unified Canvas):** единый граф всех доменов, фич и сервисов.
  2. **Mode B (2 Views):** переключатель «Product Tree (USM/Исикава)» ↔ «Dependency Graph (Блокеры)».
  3. **Mode C (Platform Dock):** домены и фичи сверху, 3 сквозных сервиса в нижней полосе «Платформа», связи к платформе подсвечиваются **только при hover**.
- Панель **Overnight Digest** (фильтр узлов, изменённых за ночь, + счётчики Trust Gap и Drift).
- **Side Drawer (Layer 3):** при клике на фичу открываются 3 вкладки — Spec, PR & Commits (M:N), UI Preview (thumbnail + ссылки на доску/artboard).
- **Judgement Inbox:** боковая/верхняя панель с 4 неразмеченными PR (от фоновой LLM с `confidence %`) и кнопками «Принять / Отклонить».

## Anti-Scope
- Никакого бэкенда, БД, авторизации или реальных запросов к GitHub API.
- Никакого встроенного UI-редактора (только превью-картинка + ссылки).

## Go/No-Go Criteria
- Фаундер прокликивает утренний сценарий на всех 3 режимах (A, B, C) и выбирает один финальный UX-паттерн для переноса в боевой MVP.
