# Project Overview — Semantra v2.0 Workbench

## What Semantra Is

**Semantra v2.0** is a deterministic-first **semantic integration workbench** and **Governed MCP Gateway** for analyst-guided schema mapping, canonical governance, batch exception triage, and role-scoped exposure of approved ERP/EPM metrics to external AI clients.

It runs as a single modern codebase across both **AI Studio / Node (`server.ts`)** and **Vercel Serverless (`api/mcp.ts` + `vercel.json`)** using one shared Express 5 backend (`server/createApp.ts`) and a **React 18 + TypeScript + Vite + Tailwind CSS (Warm Stone UI) + PWA** frontend.

## Core Design Principles

1. **Deterministic-First**: Mapping, schema validation, transform previews, and RBAC decisions follow transparent, repeatable rules.
2. **Bounded AI**: Gemini and Anthropic Claude act strictly as advisory helpers via server-side secrets (`process.env`) with PII masking, circuit breaker protection, and deterministic fallbacks.
3. **Human-in-the-Loop Air-Gap**: Uploaded or simulated multi-row source batches are validated in-memory before export or sign-off, with cell-level diagnostics and Clean/DLQ CSV exports.
4. **Governed External AI Access**: External MCP clients (`POST /mcp`) receive only approved, role-filtered KPIs and lineage under HMAC-signed Bearer tokens.

## Product Surfaces

### Core Workbench (6)
- **Workspace**: *Workflow Type* switch between **Tabular & Schemas** (`Setup → Review → Decisions → Output → BA Report`, auto-accept threshold **`0.85`**) and **Contract Reverse Engineering** (7 steps for JSON/XML/YAML).
- **Catalog**: Searchable approved mapping reuse with RRF explanation.
- **Benchmarks**: Scoring-profile comparison and correction-impact analytics.
- **Governance**: Canonical Console, segmented tabs, overlays, and 3-way merge wizard.
- **MCP Gateway**: Semantic Catalog & RBAC, *Connect AI Clients*, Tool Explorer, Eval & Red-Team (`8/8` + Gemini vs. Anthropic compare), YAML export, and Audit Log.
- **AI & System Settings**: Provider/model selector, secrets status, connection test, circuit breaker, and PII masking tester.

### Architecture Studios (6)
- **HITL Execution Console** — Multi-row CSV/JSON upload (up to 5,000 rows), **Simulate 720 Rows**, **Destination / Source → Dest / Source** views, cell-level error/warning highlights, inline fix, and Clean/DLQ CSV exports.
- **Interactive Sandbox Studios**: *Schema Drift*, *Type Coercion*, *Entity Resolution*, *Transactional Outbox*, *Multi-Protocol Studio*.

## State Placement & Known Limits

- **Live Server API**: 23 routes in `server/createApp.ts` (AI proxy, PII masking, circuit breaker, health, knowledge mirror, `/api/mcp/*`, `/mcp`). On Vercel, in-memory state resets per serverless cold start.
- **Client `localStorage`**: Workspace, Catalog, Benchmarks, Governance drafts, and Contract RE state persist locally in the browser.
- **Deferred**: Persistent database & user authentication, live ERP/EPM connectors, and arbitrary Python execution in the browser.

## Documentation Map

- [`README.md`](README.md) — quick start, scripts, and project layout
- [`project_docs/current_state.md`](project_docs/current_state.md) — authoritative current state
- [`project_docs/completed_slices.md`](project_docs/completed_slices.md) — delivery ledger (v2.0 + v1 archive)
- [`project_docs/plan.md`](project_docs/plan.md) — forward-looking roadmap
- [`project_docs/epics.md`](project_docs/epics.md) — epic backlog map
- [`docs/reference/ARCHITECTURE_AND_DEPLOYMENT.md`](docs/reference/ARCHITECTURE_AND_DEPLOYMENT.md) — dual-runtime architecture & Vercel config
- [`docs/reference/API_AND_MCP_REFERENCE.md`](docs/reference/API_AND_MCP_REFERENCE.md) — all 23 API routes & MCP JSON-RPC contract
- [`docs/reference/HITL_BATCH_VALIDATION.md`](docs/reference/HITL_BATCH_VALIDATION.md) — batch parser, transform previews & validation rules
