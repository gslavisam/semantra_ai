# Semantra v2.0 — Track B: Technical & Architecture Deep Dive

**Audience:** Solutions Architects, Platform & Data Engineers, Security Reviewers  
**Duration:** 30–45 minutes (18 core slides + 3 technical appendix slides)  
**Visual Theme:** Warm Stone Editorial (`#F5F2EC` canvas · `#1C1917` charcoal ink · `#334155` slate · `#4338CA` indigo · `#B45309` amber · `#047857` emerald)

---

## Act I: Architectural Thesis & Runtime Topology (00–05 min)

### Slide 1 — Title: Semantra v2.0 — Architecture & Security Deep Dive
- **Tier Badge:** `[LIVE SERVER-ENFORCED]` + `[INTERACTIVE SIMULATION LAB]`
- **Subtitle:** Unified Express Backend, Fail-Closed Auth/RBAC, HITL Validation Engine, Governed MCP Gateway & Enterprise Pattern Studios
- **Scope Snapshot:**
  - React 18 / TypeScript SPA + single shared Express app (`server/createApp.ts`)
  - **34 HTTP / JSON-RPC route handlers** (identical across AI Studio and Vercel)
  - Strict separation between live server-enforced controls, simulation labs, and target enterprise blueprints.

---

### Slide 2 — System Architecture Overview
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **End-to-End Runtime Diagram:**
```
┌─────────────────────────────────────────────────────────────────────────┐
│                       CLIENT BROWSER (React 18 SPA)                     │
│  12 Screens: 6 Core Workbench  │  6 Architecture Studios (P0-P2)        │
│  In-memory auth token store    │  Workspace state (localStorage)        │
│  Explicit authFetch() helper   │  (no window.fetch monkey-patching)     │
└───────────────┬─────────────────────────────────────────┬───────────────┘
                │ X-Semantra-Auth: Bearer <sauth.*>       │ Authorization:
                ▼ (App Session & RBAC)                    ▼ Bearer <smcp.*>
┌─────────────────────────────────────────────────────────────────────────┐
│             UNIFIED EXPRESS BACKEND (server/createApp.ts)               │
│  • Auth & RBAC Middleware (fail-closed, scrypt+salt, HMAC-SHA256)       │
│  • Role Policy Matrix (4 App Roles -> 12 Tabs + MCP Personas)           │
│  • Streamable HTTP JSON-RPC 2.0 MCP Server (/mcp)                       │
│  • AI Proxy (Gemini 4 Hydrogen & Anthropic Claude)                      │
│    └─► Server-Side PII Masking + Circuit Breaker Deterministic Fallback │
└───────────────────────────────┬─────────────────────────────────────────┘
                                ▼
┌─────────────────────────────────────────────────────────────────────────┐
│                    PERSISTENCE & BOUNDARY REALITY                       │
│  • Demo Auth & MCP Audit: in-memory (+ env-seeded accounts)             │
│  • Serverless Note: local SQLite file is ephemeral on Vercel            │
│  • Durable Upgrade Paths: Turso/libSQL, PostgreSQL, or Firestore        │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### Slide 3 — Truth-in-Architecture: Capability Tiers Matrix
- **Tier Badge:** `[LIVE SERVER-ENFORCED]` / `[INTERACTIVE SIMULATION LAB]` / `[REFERENCE BLUEPRINT]`
- **Explicit Engineering Honesty:**

| Tier | What Lives Here | Production Status |
| --- | --- | --- |
| **`LIVE SERVER-ENFORCED`** | Auth/RBAC (`scrypt` + HMAC), fail-closed `/api/*` gate, MCP `Authorization` Bearer & `403` persona guard, PII masking, Circuit Breaker, HITL RFC 4180 validator, Mode 1/2 engine | Ready for pilot integration & review |
| **`INTERACTIVE SIMULATION LAB`** | 720-row HITL simulator, `Schema Drift`, `Type Coercion`, `Entity Resolution`, `Transactional Outbox`, `Multi-Protocol` studios | Interactive architecture validation labs (in-memory/client) |
| **`REFERENCE BLUEPRINT`** | mTLS / ABAC / HSM pipeline, external GitOps ODC promotion, durable external SQL/NoSQL store | Target design patterns documented for hardening |

---

## Act II: Auth, RBAC & Multi-Role Security (05–12 min)

### Slide 4 — Dual-Header Security Isolation
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Why Two Distinct Bearer Headers?**
  - **`X-Semantra-Auth: Bearer <sauth.*>`** — Authenticates human workbench users across `/api/auth/*`, `/api/ai/*`, `/api/knowledge/*`, and `/api/mcp/*` management routes.
  - **`Authorization: Bearer <smcp.*>`** — Authenticates external MCP clients (Claude Desktop, Cursor, VS Code, Python, `curl`) against `POST /mcp`.
- **Key Security Invariants:**
  - App auth tokens live **strictly in JavaScript memory** (never `localStorage` or `sessionStorage`).
  - Frontend uses an explicit **`authFetch()`** wrapper—never mutating `window.fetch` (critical for getter-only iframe sandboxes such as AI Studio preview).
  - External MCP clients never receive or handle user session tokens.

---

### Slide 5 — Cryptographic Auth & Fail-Closed Middleware
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Auth Internals (`server/auth.ts`):**
  - Password hashing: Node `crypto.scryptSync` with per-user random salt + `crypto.timingSafeEqual` verification.
  - Session tokens: HMAC-SHA256 signed payloads (`sauth.*`) carrying `sessionId`, `username`, `role`, `isPreview`, `impersonatedBy`, `issuedAt`, and `expiresAt`.
  - First-run bootstrap: `GET /api/auth/status` flags `setupRequired: true` when no env credentials exist; `POST /api/auth/setup` lets the first admin claim the instance and immediately locks itself.
- **Fail-Closed Route Gating (`server/createApp.ts`):**
  - Public: `GET /api/health`, `GET /api/auth/status`, `POST /api/auth/setup`, `POST /api/auth/login`, `POST /api/auth/logout`.
  - Authenticated (`requireAuth`): all `/api/*` routes (returns `401` on missing/invalid/expired token).
  - Admin-only (`requireAdmin`): `PUT /api/auth/policy`, `GET|POST /api/auth/users`, `DELETE /api/auth/users/:username`, `POST /api/auth/preview-role`, and Circuit Breaker `reset`/`trip` (returns `403` otherwise).

---

### Slide 6 — Resilient Environment-Seeded Accounts
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Why Env Seeding Matters:** Runtime UI-created users stay in server memory and disappear on restart or Vercel cold start. Configuring environment secrets keeps accounts deterministic across restarts:
  - `SEMANTRA_ADMIN_USERNAME` + `SEMANTRA_ADMIN_PASSWORD` (seeds initial admin).
  - `SEMANTRA_DEMO_USERS` (JSON array seeding `steward`, `analyst`, `viewer` with optional per-user MCP overrides).
- **Resilient `parseDemoUsersEnv()` Parser:**
  - Real-world secret managers often wrap JSON or insert formatting artifacts. Our parser safely handles UTF-8 BOM, smart/curly quotes, matching outer `'...'`/`"..."` quotes, escaped `\"`/`\'`/`\n`, trailing commas, single-object wrap, and double-encoded JSON strings.
  - Diagnostics log **strictly secret-free shape hints** and invalid-entry skip counts—never raw values or passwords.

---

### Slide 7 — Role Policy Matrix & Users & Roles Admin Panel
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Server-Enforced Policy (`AppRole` × Tabs × MCP Personas):**

| Role | Default `allowedTabs` | `allowedMcpRoles` | `defaultMcpRole` | `canEdit` | `canManageUsers` |
| --- | --- | --- | --- | --- | --- |
| `admin` | All 12 tabs | `finance_manager`, `analyst`, `restricted_user` | `finance_manager` | `true` | `true` |
| `steward` | `workspace`, `catalog`, `benchmarks`, `admin`, `mcp_gateway`, `hitl_execution` | `finance_manager`, `analyst`, `restricted_user` | `finance_manager` | `true` | `false` |
| `analyst` | `workspace`, `catalog`, `benchmarks`, `mcp_gateway`, `hitl_execution` | `analyst`, `restricted_user` | `analyst` | `true` | `false` |
| `viewer` | `workspace`, `catalog`, `mcp_gateway` | `restricted_user` | `restricted_user` | `false` | `false` |

- **Admin Panel (`Governance → Users & Roles`):**
  - Live interactive 12-screen + MCP permission matrix editor (`PUT /api/auth/policy`).
  - Demo user CRUD (`GET|POST|DELETE /api/auth/users`).
  - **1-click Role Preview** (`POST /api/auth/preview-role`) issues a signed preview token (`isPreview: true`) so admins inspect exact Steward/Analyst/Viewer enforcement without switching credentials.

---

## Act III: Mapping Engine & HITL Destination Preview (12–17 min)

### Slide 8 — Deterministic 10-Signal Engine & Mode 1/2 Bridge
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Scoring Mechanics:**
  - Normalized heuristic score (`0.00–1.00`) across 10 signals (`name`, `pattern`, `statistical`, `semantic`, `embedding`, `knowledge`, `overlap`, `correction`, `canonical`, `llm`).
  - 5 configurable profiles (`SEMANTRA_SCORING_PROFILE`): `Balanced`, `Schema Only`, `Data Rich`, `Canonical First`, `Description Priority` — with `llm = 0.00` in all 4 specialized profiles.
- **Mode 2 → Mode 1 Technical Bridge:**
  - Contract Reverse Engineering parses raw JSON/XML, OData/WSDL, and Talend `tMap` XML → extracts FK graphs (`1:1`, `1:N`, `N:1`, `CASCADE`/`RESTRICT`) and constraints (`PRIMARY_KEY`, `NOT_NULL`, `CHECK`, `PII_MASKED`) → synthesizes JSON Schema models → syncs invariants directly to the Assertions Test Suite and Catalog.

---

### Slide 9 — HITL Batch Validator & Transform Preview Architecture
- **Tier Badge:** `[LIVE SERVER-ENFORCED]` (parser/validator) · `[INTERACTIVE SIMULATION LAB]` (720-row generator)
- **Browser-Safe Ingestion (`src/utils/batchValidator.ts`):**
  - Supports real RFC 4180 `.csv` (quoted fields, escaped quotes, CRLF/LF) and `.json` arrays/envelopes up to **5,000 rows**, plus 12-row sample CSV and 720-row deterministic simulator (~92% clean / ~5% review / ~3% blocked).
  - Never executes arbitrary Python `transformationCode` in the browser!
- **Safe Built-In Transform Previewers (`applyPreviewTransformation`):**
  - `Prefix` rules (`1000 → C-1000`), `Revenue Tiering` (`>= 200k Enterprise`, `>= 100k Premium`, `>= 75k Midmarket`, else `Standard`), `Uppercase`/`Lowercase` normalization, `ISO Date` cast (`YYYY/MM/DD → YYYY-MM-DD`), and `Whitespace trim`.
- **Two-Layer Validation:**
  - *Row-level*: Semantic detection uses both field name and `conceptName` (works even for generic `col_1`, `col_3`). Errors (`blocked`) catch empty keys, invalid numbers/dates, non-ISO-4217 currencies; warnings (`needs_review`) catch duplicates, `VARCHAR(N)` overflow on the **transformed** value, and non-ISO country codes.
  - *Schema-level*: Unapproved mappings `< 85%` appear **once** in the `Schema advisory` banner—preventing false per-row noise.

---

### Slide 10 — Destination Preview UX & Audit Accounting
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Table & Diagnostic Mechanics:**
  - Auto-switches to **Destination Preview** upon batch load with 3 toggles: `Destination` · `Source → Dest` · `Source`.
  - Filter tabs: `All` · `Clean` · `Review` · `Blocked` · `DLQ` (search across values and error text).
  - **Active Mapping Legend:** Surfaces readable `conceptName` and highlights **swapped columns** (e.g., `col_5 → col_4`).
  - Cell-level red/amber highlights, tooltip explanations, and expandable row `Inspect` drawer (`source → rule → target → validation`).
- **Performance & Exact Accounting:**
  - Renders first **200 filtered rows** for snappy interaction while KPIs and CSV exports always cover the **entire batch**.
  - Strict invariant: `autoMatched + needsReview + blocked + quarantined === total`.
  - Dual export: `Clean CSV` (transformed destination rows) and `DLQ CSV` (raw failing rows + `_row_id`, `_status`, `_issue_reason`).

---

## Act IV: Governed MCP Gateway & AI Evals (17–25 min)

### Slide 11 — Streamable HTTP / JSON-RPC 2.0 MCP Server (`/mcp`)
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Protocol Surface (`server/createApp.ts` + `server/mcpGateway.ts`):**
  - `GET /mcp` — server metadata (`serverInfo`, tool & KPI counts).
  - `DELETE /mcp` — closes `Mcp-Session-Id`.
  - `POST /mcp` — JSON-RPC 2.0 methods: `initialize`, `ping`, `notifications/initialized`, `tools/list`, `tools/call`, `resources/list`, `resources/read`.
- **Approved-Only Knowledge Sync:**
  - `POST /api/mcp/sync` pushes only approved workspace/catalog artifacts into the in-memory knowledge mirror (`/api/knowledge/canonical-concepts`, `/api/knowledge/concepts`). Unapproved drafts are excluded.
  - `GET /api/mcp/export/yaml` exports `semantic_catalog.yaml` (`?inline=1` for browser preview).

---

### Slide 12 — Server-Enforced MCP Persona RBAC (`403` & `DENIED`)
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Two-Layer Defense Against Privilege Escalation:**
  1. **Session Issuance Guard (`POST /api/mcp/session`):** Validates requested `mcpRole` against the caller's app role policy (`allowedMcpRoles`). Requesting an unauthorized persona (e.g., `analyst` requesting `finance_manager`) returns **HTTP `403`** before any token is minted.
  2. **Tool Execution Guard (`POST /mcp`):** Reads `role` **exclusively** from the verified HMAC `<smcp.*>` token. Any attempt to pass a spoofed `role` argument or raw SQL inside tool parameters is rejected (`DENIED`) and recorded in `/api/mcp/audit`.
- **Persona Outcome Matrix:**
  - `finance_manager`: allowed financial KPIs & restricted cost centers.
  - `analyst`: aggregated views; restricted fields automatically **`MASKED`**.
  - `restricted_user`: minimal public catalog; sensitive KPIs **`DENIED`**.
- **Safe Frontend Parsing:** `parseJsonSafe()` inspects `Content-Type` before `JSON.parse()` so proxy/404/HTML errors never crash the UI.

---

### Slide 13 — Deterministic Eval, Red-Team & Multi-Model Comparison
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Three Verification Loops Built into MCP Gateway Studio:**
  1. **Deterministic Eval & Red-Team (`POST /api/mcp/eval/run`):** Runs **`8/8`** scripted authorization, spoofing, SQL-injection, and masking scenarios without needing an LLM.
  2. **Natural-Language Probe (`POST /api/mcp/eval/nl-probe`):** NL request → AI selects MCP tool → executes through real server-side RBAC (proving AI cannot bypass policy).
  3. **Model Routing Comparison (`POST /api/mcp/eval/compare`):** Runs identical MCP test prompts side-by-side across **Gemini 4 Hydrogen** and **Anthropic Claude** to compare tool-selection accuracy and latency.

---

### Slide 14 — Server-Side AI Proxy, PII Masking & Circuit Breaker
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Zero Client Key Exposure:**
  - `GEMINI_API_KEY` and `ANTHROPIC_API_KEY` live exclusively in server Secrets—never shipped to browser bundles or requested via UI forms.
- **Pre-Flight PII Masking (`POST /api/ai/pii-mask`):**
  - Tokenizes emails, IBANs, credit card numbers, tax IDs/PIB, phone numbers, and IP addresses *before* outbound AI requests leave Express.
- **Circuit Breaker (`GET /api/ai/circuit-breaker/status`):**
  - State machine: `CLOSED` → `OPEN` → `HALF_OPEN`.
  - Admin-only `POST /api/ai/circuit-breaker/trip` and `/reset` allow live chaos testing.
  - When `OPEN`, AI endpoints transparently engage deterministic heuristic fallbacks (Levenshtein, taxonomy, canonical signals) so user workflows stay online.

---

## Act V: Architecture Studios Tour (P0–P2 Labs) (25–33 min)

### Slide 15 — Schema Drift Studio
- **Tier Badge:** `[INTERACTIVE SIMULATION LAB]`
- **Problem Modeled:** Upstream systems silently add columns, rename keys, or widen payloads—breaking rigid warehouse loads.
- **Lab Mechanics:**
  - Compares incoming payloads against registered canonical contracts, classifying **additive** (non-breaking) vs. **breaking** changes.
  - Demonstrates dynamic `JSONB` overflow capture for unexpected attributes alongside DLQ routing for incompatible schema mutations.
  - *Production Blueprint:* Pair with versioned schema registry and CI/CD contract checks.

---

### Slide 16 — Type Coercion Studio
- **Tier Badge:** `[INTERACTIVE SIMULATION LAB]`
- **Problem Modeled:** Locale dates (`DD/MM/YYYY` vs. `YYYY-MM-DD`), decimal commas vs. dots, currency symbols, and string-encoded booleans silently corrupt analytics.
- **Lab Mechanics:**
  - Enforces strict ISO date parsing, numeric precision bounds, and explicit failure policies (`fail_fast` vs. `coerce_with_warning` vs. `quarantine_dlq`).
  - Mirrors the safe coercion discipline used by HITL Destination Preview—without `eval()` or unguarded casting.

---

### Slide 17 — Entity Resolution (MDM) & Golden Records
- **Tier Badge:** `[INTERACTIVE SIMULATION LAB]`
- **Problem Modeled:** Duplicate customer/vendor records across SAP, Salesforce, and Workday produce conflicting KPIs and broken joins.
- **Lab Mechanics:**
  - Fuzzy matching across candidate identifiers, names, and tax/address tokens.
  - Configurable **survivorship rules** (source authority, recency, completeness) assembling a **Golden Record** with merge lineage so analysts see exactly *which system won each attribute*.

---

### Slide 18 — Transactional Outbox & Multi-Protocol Studio
- **Tier Badge:** `[INTERACTIVE SIMULATION LAB]`
- **Transactional Outbox (CDC / Debezium / Kafka):**
  - Models atomic writes updating **both** `canonical_vendors` and the `outbox_events` table inside one SQL transaction—eliminating dual-write inconsistency between database and event bus.
  - Shows unprocessed event queuing, idempotent relay semantics, and replayability.
- **Multi-Protocol Studio (`GraphQL AST ⇄ gRPC FieldMask`):**
  - Translates sparse projection masks across GraphQL selection sets and gRPC `FieldMask` payloads so downstream consumers fetch only authorized canonical attributes.

---

## Act VI: Reality Check & Appendices (33–45 min)

### Appendix A — Unified Deployment Parity & Persistence Reality
- **Tier Badge:** `[LIVE SERVER-ENFORCED]` + `[REFERENCE BLUEPRINT]`
- **Single Backend, Two Runtimes:**
  - **AI Studio / Local:** `server.ts` mounts `createApiApp()` from `server/createApp.ts` alongside Vite middleware on port `3000`.
  - **Vercel Serverless:** `api/mcp.ts` wraps the exact same `createApiApp()`, while `vercel.json` rewrites `/mcp`, `/api/auth/*`, `/api/mcp/*`, `/api/ai/*`, `/api/knowledge/*`, and `/api/health`.
- **SQLite Serverless Caveat (Honest Boundary):**
  - A local SQLite file does **not** persist across Vercel serverless invocations (read-only bundle / ephemeral `/tmp`).
  - **Recommended Durable Upgrade Paths:** **Turso (libSQL)** (closest SQLite-compatible drop-in), **PostgreSQL** (Neon / Supabase / Cloud SQL), or **Firebase Firestore**.
- **Demo State Notes:** Workspace drafts use `localStorage`; auth users and MCP audit logs are in-memory (with env-seeded accounts surviving cold starts).

---

### Appendix B — Complete 34-Route API & Security Header Reference
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Route Groups in `server/createApp.ts` (34 handlers total):**

| Group | Count | Auth Header / Guard | Endpoints |
| --- | --- | --- | --- |
| **Health** | 1 | Public | `GET /api/health` |
| **Auth** | 11 | Public (5) / `requireAuth` (2) / `requireAdmin` (4) | `GET /status`, `POST /setup\|login\|logout`, `GET /me\|policy`, `PUT /policy`, `GET\|POST /users`, `DELETE /users/:username`, `POST /preview-role` |
| **Bounded AI & CB** | 9 | `requireAuth` (7) / `requireAdmin` (2) | `POST /test-connection\|pii-mask\|analyze-companion\|enhance-mappings\|enrich-metadata\|copilot`, `GET /circuit-breaker/status`, `POST /circuit-breaker/reset\|trip` |
| **Knowledge Mirror** | 2 | `requireAuth` | `GET /api/knowledge/canonical-concepts`, `GET /api/knowledge/concepts` |
| **MCP Management** | 8 | `requireAuth` (+ role policy on `/session`) | `POST /session\|sync\|eval/run\|eval/compare\|eval/nl-probe`, `GET /overview\|audit\|export/yaml` |
| **MCP Protocol** | 3 | `Authorization: Bearer <smcp.*>` | `GET\|POST\|DELETE /mcp` |

---

### Appendix C — Key Architecture Trade-Offs & Production Hardening Roadmap
- **Tier Badge:** `[REFERENCE BLUEPRINT]`
- **Deliberate v2.0 Trade-Offs:**
  - *In-memory auth tokens vs. browser storage:* Eliminates XSS token persistence at the cost of re-authenticating on hard page refresh.
  - *Explicit `authFetch()` vs. patching `window.fetch`:* Works safely in locked-down iframe previews (getter-only `window.fetch`) and keeps auth headers explicit.
  - *Heuristic scoring vs. opaque ML classifier:* Slightly more upfront glossary stewardship in exchange for deterministic repeatability and clear explainability.
  - *No arbitrary Python execution in browser HITL:* Limits preview transforms to 5 safe built-ins in exchange for zero client RCE risk.
- **Enterprise Hardening Checklist (Post-Pilot):**
  1. Replace in-memory auth & MCP audit stores with durable PostgreSQL / Turso / Firestore.
  2. Swap demo `scrypt` users for SSO / OIDC / SAML identity provider.
  3. Add persistent secret signing keys (`SEMANTRA_AUTH_SECRET`, `SEMANTRA_MCP_SECRET`) across horizontal replicas.
  4. Operationalize reference blueprints: mTLS / ABAC / HSM key management, GitOps ODC contract CI checks, and Kafka/Debezium relay behind the Transactional Outbox pattern.
