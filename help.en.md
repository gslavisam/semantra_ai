# Semantra v2.0 Workbench User Guide (Help Guide)

This guide covers the **Semantra v2.0 Enterprise Semantic Integration Workbench** — a **React 18 / TypeScript** web application powered by a unified Express backend shared between **AI Studio (`server.ts`)** and **Vercel (`api/mcp.ts` + `vercel.json`)**.

> **Documentation note:** Archived v1 Python/FastAPI/Streamlit documentation lives in `project_docs/archive_v1/` and `docs/archive_v1/` and does not describe v2.0.

---

## 1. Overview & Quick Start

Semantra bridges heterogeneous data sources (SAP ERP, Workday, Salesforce, Oracle, and external CSV/JSON/Excel/DDL files) with canonical business models following a **deterministic-first, bounded AI second** operating model.

**Left Sidebar Navigation (12 screens):**
- **Core Workbench (6):** `Workspace`, `Catalog`, `Benchmarks`, `Governance`, `MCP Gateway`, `AI & System Settings`
- **Architecture Studios (6):** `HITL Execution Console`, `Schema Drift Studio`, `Type Coercion Studio`, `Entity Resolution`, `Transactional Outbox`, `Multi-Protocol Studio`

---

## 2. Authentication, Roles & Access Control (Auth & RBAC)

- **Sign-in:** Protected by server-side username/password login (`scrypt` password hashing + HMAC-signed session tokens). The app auth token stays strictly in browser memory and is sent via **`X-Semantra-Auth: Bearer <token>`**.
- **Initial Admin Setup:** When no environment credentials are set, the first launch presents a one-time admin setup form (`POST /api/auth/setup`) that locks itself once claimed.
- **4 Application Roles (Defaults):**
  - `admin` — all 12 screens, `Governance → Users & Roles`, Circuit Breaker reset/trip, all MCP personas.
  - `steward` — `Workspace`, `Catalog`, `Benchmarks`, `Governance` (without `Users & Roles`), `MCP Gateway`, `HITL Execution Console`, all MCP personas.
  - `analyst` — `Workspace`, `Catalog`, `Benchmarks`, `MCP Gateway`, `HITL Execution Console`; MCP limited to `analyst` and `restricted_user`.
  - `viewer` — read-only `Workspace`, `Catalog`, `MCP Gateway`; MCP limited to `restricted_user`.
- **Visibility Control:** As `admin`, open **Governance → Users & Roles** to customize the role visibility matrix, allowed MCP personas, demo users, and 1-click **Preview as: Steward / Analyst / Viewer**.
- **Account Persistence:** Users added in the UI live in server memory. For persistent accounts across restarts and Vercel cold starts, configure **`SEMANTRA_ADMIN_PASSWORD`** (optional `SEMANTRA_ADMIN_USERNAME`) and **`SEMANTRA_DEMO_USERS`** (JSON array) in Secrets / Vercel Environment Variables.

---

## 3. Workspace Mapping Pipeline (Steps 1–6)

1. **Setup & Ingestion:** Choose a preset or upload external files (`CSV`, `JSON`, `XML`, `Excel`, `DDL`) plus optional companion metadata specifications. Includes **Reverse Engineering (WF-13)** mode for raw integration contracts.
2. **Candidates Review:** Inspect deterministic multi-signal suggestions, overlaps, and confidence scores.
3. **Decision Log:** Accept, reject, or override mappings with an audit trail.
4. **Output Code & Tests:** Generate starter code (`PySpark`, `dbt SQL`, `Python/Pandas`, `TypeScript`) and test assertions.
5. **BA Report:** Exportable Business Analyst executive summary.
6. **HITL Execution:** Direct hand-off into the dry-run and exception gate console.

---

## 4. HITL Execution Console & Destination Preview (WF-15)

Deterministic safety gate before any production write:
1. **Ingest & Dry-Run:** Simulates batch execution in memory with zero target mutations.
2. **Destination Preview:** Switch between **`Destination`**, **`Source → Dest`**, and **`Source`** views; preview applied transforms (prefix, tiering, ISO date, trim); inspect the active mapping strip (highlighting swapped columns), **`Clean`** filter, cell-level error/warning highlights, and expandable row **`Inspect`** breakdown.
3. **Human Review & DLQ:** Inline value editing, **Apply to All Similar** for repeated aliases, and quarantine routing (**DLQ**) for hard blockers.
4. **Verified Commit & Audit:** Digital sign-off and exportable compliance audit JSON.

---

## 5. Governed MCP Gateway (`/mcp`)

- **Protocol:** Streamable HTTP / JSON-RPC 2.0 at **`POST /mcp`** (`initialize`, `tools/list`, `tools/call`, `resources/list`, `resources/read`).
- **Separate Auth Header:** Uses **`Authorization: Bearer <smcp-session-token>`**, keeping external AI clients (Claude Desktop, Cursor, VS Code, Python, `curl`) independent from `X-Semantra-Auth`.
- **Role-Bound MCP Personas:** `finance_manager`, `analyst`, and `restricted_user` — the server enforces allowed personas with HTTP `403`.
- **Studio Capabilities:** Syncs approved mappings only, exports **`semantic_catalog.yaml`**, runs **Eval & Red-Team** suites, and compares **Gemini vs. Anthropic** tool routing.

---

## 6. Governance, Catalog & Users & Roles

Governance includes **Canonical**, **Knowledge**, **Overlays & Runtime**, **Stewardship** (branches & 3-Way Merge), **Audit Trail**, **Import & AI Studio**, and (admin-only) **Users & Roles**.

---

## 7. Import & AI Enrichment Studio

Bulk import canonical and knowledge entries with bounded AI enrichment for descriptions, aliases, data types, and PII/GDPR flags inside an interactive pre-commit review grid.

---

## 8. Benchmarks & Learning Curves

Evaluate precision, recall, and F1 scores across benchmark datasets, compare scoring profiles, run Golden Master alignment audits, and inspect correction impact.

---

## 9. Bounded AI & Server API Reference

All AI calls route through the backend (`GEMINI_API_KEY` and `ANTHROPIC_API_KEY` stay strictly in server Secrets) with **PII masking** and **Circuit Breaker** fallback to deterministic heuristics. Active providers: **Gemini 4 Hydrogen** and **Anthropic Claude**.

Live routes (`server/createApp.ts`):
- **Public:** `GET /api/health`, `GET /api/auth/status`, `POST /api/auth/setup`, `POST /api/auth/login`, `POST /api/auth/logout`
- **Auth (`X-Semantra-Auth`):** `GET /api/auth/me`, `GET /api/auth/policy`, `POST /api/ai/copilot`, `POST /api/ai/analyze-companion`, `POST /api/ai/enhance-mappings`, `POST /api/ai/enrich-metadata`, `POST /api/ai/test-connection`, `POST /api/ai/pii-mask`, `GET /api/ai/circuit-breaker/status`, `GET /api/knowledge/*`, `POST /api/mcp/session|sync|eval/*`, `GET /api/mcp/overview|audit|export/yaml`
- **Admin-only (`403` otherwise):** `PUT /api/auth/policy`, `GET|POST /api/auth/users`, `DELETE /api/auth/users/:username`, `POST /api/auth/preview-role`, `POST /api/ai/circuit-breaker/reset|trip`
- **MCP (`Authorization: Bearer <smcp>`):** `GET|POST|DELETE /mcp`

---

## 10. Mapping Signals & Scoring Reference

Normalized heuristic score (`0.00–1.00`) for ranking and review prioritization (full signal weights and profiles are documented inside the in-app **Help (?)** modal).

---

## 11. Canonical, Knowledge & Overlay Model

Authority hierarchy: **Canonical Glossary** (highest authority) → **Knowledge Runtime** → **Overlays** (non-destructive corrections pending stewardship promotion).

---

## 12. Architecture Studios (P0–P2 Labs)

Interactive engineering labs for **Schema Drift Studio**, **Type Coercion Studio**, **Entity Resolution**, **Transactional Outbox**, and **Multi-Protocol Studio** (`GraphQL AST ⇄ gRPC FieldMask`).

---

## 13. Security Blueprints & Data Contracts (ODC / GitOps)

Clearly separates **live server-enforced controls** (Auth/RBAC, MCP Bearer HMAC, PII masking, Circuit Breaker) from **reference architecture blueprints** (mTLS/ABAC/HSM pipeline and Open Data Contracts / GitOps).

---

## 14. Supported Workflows Index (WF-01 – WF-15)

See the interactive **Help (?)** modal inside the app for the complete `WF-01`–`WF-15` table mapped to left-sidebar locations.

---

## 15. Deployment (AI Studio & Vercel) & v1 Archive

- **AI Studio / local:** `server.ts` mounts `createApiApp()` from `server/createApp.ts` with Vite middleware on port `3000`.
- **Vercel:** `api/mcp.ts` reuses `createApiApp()`, and `vercel.json` rewrites `/mcp`, `/api/auth/*`, `/api/mcp/*`, `/api/ai/*`, `/api/knowledge/*`, and `/api/health`.
- **Database persistence:** A local SQLite file does **not** persist on Vercel (read-only / ephemeral `/tmp`). For durable storage across both environments, use **Turso (libSQL)**, **PostgreSQL (Neon/Supabase/Cloud SQL)**, or **Firebase Firestore**.
- **Legacy v1:** Historical Python/FastAPI/Streamlit documentation is archived under `project_docs/archive_v1/` and `docs/archive_v1/`.
