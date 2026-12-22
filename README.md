# Semantra • Semantic Integration Workbench & Governed MCP Gateway

**Semantra** is an enterprise-grade, deterministic-first semantic integration workbench **and** a **Governed Model Context Protocol (MCP) Gateway**. It maps, validates, and governs canonical ERP/EPM data — and exposes approved KPIs and lineage to **any external AI client** (Claude Desktop, Cursor, VS Code Copilot, custom Python/LangChain agents) over a secure, role-scoped, read-only `/mcp` endpoint.

Built with **React 18**, **TypeScript**, **Vite**, and **Express (Node.js)**.

---

## 🌟 Key Capabilities

### 1. Workspace & Mapping Engine (Mode 1)
- **Multi-Format Ingestion**: Ingest CSV, JSON, XML, Excel (.xlsx), and DDL schema specifications with automated data profiling and companion metadata enrichment.
- **Deterministic Multi-Signal Scoring**: Combines syntactic, token jaccard, semantic embeddings, data type compatibility, and structural context signals into an explainable composite match score.
- **Explainable Review & Routing**: Categorizes mapping proposals into `high_confidence`, `needs_review`, and `unmapped_gap` with full signal breakdowns.
- **Target Transformations & Starter Code**: Authors structured Transformation Design specs and generates production-ready **Python (Pandas)**, **PySpark**, **dbt SQL**, and **TypeScript** code.
- **Assertions Test Suite**: Authors, verifies, and executes validation invariants with 1-click test harness generation.
- **Executive Mapping Summaries & Audio Briefing**: Generates technical mapping analysis reports and multi-speaker audio briefings.

### 2. Integration Contract Reverse Engineering (Mode 2 / WF-13)
- **7-Step Reverse Engineering Pipeline**:
  1. *Ingest & Health Audit*: Parses JSON/XML payloads, computes structural health scores, and performs null-ratio audits.
  2. *Payload Deconstruction*: Flattens nested hierarchies, discovers leaf types, and matches canonical concepts.
  3. *Smart Graph & FK Relations*: Automatically extracts cross-entity Foreign Keys, cardinalities (`1:1`, `1:N`, `N:1`), and `CASCADE`/`RESTRICT` lifecycle rules.
  4. *Assertions Synchronization*: Synchronizes discovered schema constraints (`PRIMARY_KEY`, `NOT_NULL`, `CHECK`, `PII_MASKED`) into the Semantra Test Suite with 1-click generation of PyTest & SQL harnesses.
  5. *Canonical Model Synthesis*: Synthesizes unified JSON Schema contracts and domain models.
  6. *Refined Contract & Export*: Generates executable Python/TS middleware transformation code and SQL DDL.
  7. *Visual Architecture & BA Report*: Renders interactive visual dependency graphs and exports Business Analyst Executive Architecture reports.

### 3. Canonical Governance & Stewardship Console
- **Canonical Concept Registry**: Manages enterprise standard entities, attributes, business domains, and field aliases.
- **Git-Like Versioning & Sandboxes**: Isolates vocabulary iterations across branch sandboxes (`main`, `draft` branches).
- **3-Way Merge Conflict Resolution Wizard**: Interactive visual conflict resolution allowing attribute-by-attribute reconciliation (*Use Draft*, *Keep Main*, *Custom Override*) with cryptographic commit hashes and idempotency transaction keys.
- **Stewardship Audit Trail**: Immutable log of approvals, overlays, and branch merges with JSON export capabilities.

### 4. Integration Catalog & Reuse
- **Searchable Integration Inventory**: Index approved mapping sets and canonical models.
- **Workspace Reuse Fit**: Evaluates reuse compatibility against current workspace schema with confidence scoring.

### 5. Benchmarks & Quality Calibration
- **Scoring Profile Evaluation**: Evaluates mapping accuracy against benchmark datasets across Strict, Balanced, and Semantic-heavy scoring profiles.
- **Correction Impact Analysis**: Measures how analyst corrections and manual overrides improve downstream accuracy.

### 6. Human-in-the-Loop (HITL) Execution Console & Safety Gate (WF-15)
- **4-Stage Execution Pipeline**:
  1. *Ingest & Dry-Run Simulation*: Simulates transformations in-memory with **zero target database mutations**.
  2. *Staging & Exception Engine*: Auto-approves safe matches (≥ 90% confidence) while isolating unknown aliases, format ambiguities, and schema type violations.
  3. *Human Review & Triage*:
     - **"Apply to All Similar"**: Resolves repeated aliases (e.g. `supplier_vat_id` → `tax_identification_number`) across the entire batch with one click.
     - **Dead-Letter Queue (DLQ / Quarantine)**: Quarantines unfixable records or enables inline value fixes, **unblocking the execution of remaining clean records**.
  4. *Verified Commit & Sign-off*: Atomically commits clean records, applies a SHA-256 cryptographic batch seal, records Data Steward credentials (Name, Role, Rationale), and exports audit trails compliant with **SOC2, ISO 27001, and EU AI Act (Article 14 - Human Oversight)**.

### 7. Modern Architecture Studios & Data Mesh Tools
- **Data Contracts (ODC) & GitOps CI/CD**: Authors Open Data Contract Standard (ODCS v3.0.1) contracts, runs automated linter & breaking-change detection, and triggers GitOps PR creation.
- **Import & AI Enrichment Studio**: Grid-based schema ingestion, AI-assisted description & semantic tag generation, and bulk type inferencing.
- **Zero-Trust Security Triad**: End-to-end mTLS certificates, Attribute-Based Access Control (ABAC), and simulated Cloud HSM key management.

### 8. System Health, Observability & Circuit Breakers
- **Live Circuit Breaker**: Real-time monitoring and controls for server-side Gemini AI calls.
- **Security & Privacy Controls**: Built-in PII masking heuristics with field-level redaction for sensitive enterprise data.

---

## 🏗️ Architecture & Technology Stack

```
┌──────────────────────────────────────────────────────────┐
│                 React 18 Client (SPA + PWA)              │
│  - Vite + TypeScript + Tailwind CSS + vite-plugin-pwa    │
│  - Lucide Icons + Motion (framer-motion)                 │
│  - Deterministic Mapping & Heuristic Scoring Engine     │
│  - Workspace / Catalog / Benchmarks / Governance         │
│  - Architecture Studios & MCP Gateway Studio UI          │
└────────────────────────────┬─────────────────────────────┘
                             │  HTTP API / JSON-RPC 2.0 (/mcp)
┌────────────────────────────▼─────────────────────────────┐
│                 Express Server (Node.js)                 │
│  - Entry Point: server.ts (Port 3000)                    │
│  - Multi-Provider AI Proxy (Gemini + Anthropic Claude)   │
│  - Server-Side PII Masking & Circuit Breaker             │
│  - Governed MCP Gateway (server/mcpGateway.ts, RBAC)     │
│  - In-Memory Knowledge Sync (/api/knowledge/*)           │
│  - Bundled Production CJS via esbuild                    │
└──────────────────────────────────────────────────────────┘
```

- **Frontend**: React 18, Vite, TypeScript, Tailwind CSS, `vite-plugin-pwa`, Lucide React, Motion.
- **Backend / API**: Node.js, Express 5, `server.ts`, `server/mcpGateway.ts`, esbuild.
- **Bounded AI (Server-Side Secrets Only)**:
  - **Google Gemini**: `gemini-4-hydrogen` via `GEMINI_API_KEY` (`@google/genai`).
  - **Anthropic Claude**: configurable via `ANTHROPIC_API_KEY` and `ANTHROPIC_MODEL` (Messages API v1 via native `fetch`).
  - No API keys are entered in the UI, returned by `/api/health`, or stored in `localStorage`.
- **MCP Gateway**: Streamable HTTP JSON-RPC 2.0 endpoint at `/mcp` plus `/api/mcp/*` session, overview, sync, audit, Eval (`8/8`), and live NL probe routes with server-enforced RBAC (`finance_manager`, `analyst`, `restricted_user`).

### Live Backend vs. Client-Side State
- **Live Server-Backed**: AI proxy routes (`/api/ai/*`), server health & Secrets status (`GET /api/health`), live connection check (`POST /api/ai/test-connection`), PII masking & circuit breaker APIs, and Governed MCP Gateway (`/mcp`, `/api/mcp/*`).
- **Client-Side / `localStorage` (DB Deferred)**: Workspace mappings, Catalog, Benchmarks, Governance drafts/overlays, and Contract Reverse Engineering persist in browser `localStorage` (`semantra_*` keys). Server-side MCP audit logs, sessions, and `/api/knowledge/*` mirrors are currently in-memory and reset on server restart (persistent database integration is planned for a future iteration).
- **Interactive Sandbox Studios**: `SchemaDriftStudio`, `JsonSchemaCoercionStudio`, `EntityResolutionStudio`, `TransactionalOutboxStudio`, `MultiProtocolTranslationStudio`, `HumanInTheLoopExecutionConsole`, and the mTLS/HSM/OpenAPI tabs inside `SystemConfigView` run client-side simulations without external Kafka, CDC, Redis, or HSM services.

---

## 🚀 Quick Start

### Prerequisites
- Node.js (v18+ or v20+ recommended)
- npm

### Installation
```bash
npm install
```

### Environment Variables (Server-Side Secrets)
Copy `.env.example` or configure variables in your hosting environment (**Settings → Secrets**):
```env
GEMINI_API_KEY=your_gemini_api_key_here
ANTHROPIC_API_KEY=your_anthropic_api_key_here
ANTHROPIC_MODEL=claude-haiku-5-5
```

### Scripts
```bash
npm run dev        # Start Express + Vite dev server on http://localhost:3000
npm run build      # Build frontend (dist/) and bundle server (dist/server.cjs)
npm start          # Run production server
npm run lint       # TypeScript structural/syntax/import check (noUnused disabled)
npm run typecheck  # Full strict TypeScript check (tsc --noEmit)
```

---

## 📁 Active Project Structure

```
├── src/
│   ├── components/
│   │   ├── WorkspaceSetup.tsx / WorkspaceReview.tsx / WorkspaceDecisions.tsx
│   │   ├── WorkspaceOutput.tsx / WorkspaceBAReport.tsx
│   │   ├── ContractReverseEngineeringView.tsx
│   │   ├── CatalogView.tsx / BenchmarksView.tsx / AdminView.tsx
│   │   ├── McpGatewayStudio.tsx               # Governed MCP Gateway, RBAC & Eval UI
│   │   ├── HumanInTheLoopExecutionConsole.tsx # Dry-run & exception gate console
│   │   ├── SchemaDriftStudio.tsx / JsonSchemaCoercionStudio.tsx
│   │   ├── EntityResolutionStudio.tsx / TransactionalOutboxStudio.tsx
│   │   ├── MultiProtocolTranslationStudio.tsx / ImportEnrichmentStudio.tsx
│   │   ├── SystemConfigView.tsx               # AI provider selector, Secrets status & ping
│   │   ├── SemantraCopilot.tsx                # Context-aware floating AI Copilot
│   │   ├── PWAInstallButton.tsx / HelpModal.tsx / Sidebar.tsx
│   │   └── ...
│   ├── hooks/usePWAInstall.ts                 # PWA install prompt hook
│   ├── utils/aiEnrichmentService.ts           # Enrichment client forwarding active provider
│   ├── types.ts                               # Core TypeScript interfaces
│   └── App.tsx                                # Main shell & localStorage state
├── server/
│   └── mcpGateway.ts                          # MCP JSON-RPC tools, RBAC & Eval harness
├── server.ts                                  # Express backend, AI proxy & /mcp routes
├── public/                                    # PWA icons & favicon
├── package.json                               # Scripts & dependencies
├── tsconfig.json                              # TypeScript config
└── vite.config.ts                             # Vite + vite-plugin-pwa config
```

> **Note:** Documentation files under `project_docs/` and `AGENTS.md` describe the earlier Python FastAPI + Streamlit + SQLite edition of Semantra. This README reflects the active **React 18 + Vite + Express + MCP** application.

---

## 🛡️ Governance & Design Principles

1. **Deterministic-First**: Mapping scores, heuristics, and data transformations are fully transparent, repeatable, and inspectable.
2. **Bounded AI**: Generative AI operates strictly as an advisory accelerator with explicit analyst approval gates.
3. **Zero Unintended Mutations (HITL Air-Gap)**: No production database mutations occur without human verification and cryptographic sign-off on isolated exceptions.
4. **Enterprise Privacy**: Sensitive fields (PII, tokens) are automatically flagged and masked before AI inspection.
5. **Governed Lifecycle**: Canonical schema changes require explicit branch merges and audit logging.

---

## 📄 License
Enterprise & Pilot Workbench — All Rights Reserved.
