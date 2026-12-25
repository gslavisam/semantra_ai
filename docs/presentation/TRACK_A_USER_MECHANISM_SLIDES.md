# Semantra v2.0 — Track A: User & Mechanism Walkthrough

**Audience:** Data Stewards, Business Analysts, Domain Leads, Integration Specialists, Product Stakeholders  
**Duration:** 30–40 minutes (24 slides + live checkpoints)  
**Visual Theme:** Warm Stone Editorial (`#F5F2EC` canvas · `#1C1917` charcoal ink · `#334155` slate · `#4338CA` indigo · `#B45309` amber · `#047857` emerald)

---

## Chapter 1: Why Semantra & The Mental Model (00–04 min)

### Slide 1 — Title: Semantra v2.0 — How Governed Semantic Integration Works
- **Tier Badge:** `[LIVE SERVER-ENFORCED]` + `[INTERACTIVE SIMULATION LAB]`
- **Subtitle:** A Deterministic-First, Human-in-the-Loop Workbench for Turning Heterogeneous Data & Contracts into Trusted Enterprise Semantics
- **Core Promise:**
  - From raw tables & legacy API contracts → scored mapping proposals → governed knowledge → executable pipelines → safe AI consumption.
  - Built for transparency: every score, override, merge, and approval is inspectable and auditable.
- **Visual:** Clean Warm Stone cover banner with a 4-stage horizontal ribbon: `Ingest & Score` → `Review & Reverse Engineer` → `Govern & Check-In` → `Execute & Expose via MCP`.

---

### Slide 2 — Background: Why Integration Mapping Breaks at Scale
- **Tier Badge:** `[CONCEPTUAL BACKGROUND]`
- **The Everyday Problem:**
  - Enterprise teams bridge cryptic legacy names (e.g., SAP `KUNNR`, `MATNR`, `NETWR`), SaaS schemas (Salesforce, Workday, QuickBooks), and ad-hoc CSV/Excel/API payloads.
  - Spreadsheets rot the moment a second integration arrives; tribal knowledge stays trapped in individual analysts' heads.
  - Pure black-box LLM mappers feel magical in a 2-minute demo, then silently invent column links with no repeatability, no audit trail, and no safe way to correct just one system.
- **Visual:** Split contrast card:
  - *Left (Ad-hoc / Black-box):* `One-off spreadsheet` / `Opaque AI guess` → `Duplicate logic` → `Silent drift`
  - *Right (Semantra v2.0):* `Deterministic signals` → `Human check-in` → `Reusable knowledge` → `Compounding accuracy`

---

### Slide 3 — The Semantra Operating Philosophy: Deterministic-First, Bounded AI Second
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Core Principles:**
  1. **Deterministic core first:** Multi-signal heuristics, lexical/pattern checks, statistics, and governed knowledge drive candidate generation and ranking.
  2. **Bounded AI second:** AI assists only in local, inspectable surfaces (disambiguating close candidates, metadata enrichment, companion-file analysis, copilot guidance, tool routing).
  3. **Overlay-first change safety:** Local fixes never corrupt the enterprise glossary until validated by stewardship.
  4. **Closed learning loop:** Every approved decision strengthens future recommendations—measurably tracked in **Benchmarks**.
- **Diagram:**
```
┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐    ┌──────────────────┐
│  1. Source Data  │───►│ 2. Deterministic │───►│ 3. Human Review  │───►│  4. Governed     │
│  & Contracts     │    │  10-Signal Engine│    │  + Bounded AI    │    │  Knowledge Reuse │
└──────────────────┘    └──────────────────┘    └──────────────────┘    └────────┬─────────┘
                                ▲                                                │
                                └──────── Feedback & Check-In Loop ──────────────┘
```

---

## Chapter 2: How Scoring Works (04–08 min)

### Slide 4 — What the Confidence Score Really Means (`0.00 – 1.00`)
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Operational Framing:**
  - The Semantra score is a **normalized heuristic score (`0.00–1.00`)** for ranking and review prioritization — *not* a calibrated mathematical probability of correctness.
  - Higher score = stronger composite evidence under the active scoring profile.
  - Even high-confidence candidates remain visible to governance and analyst sign-off.
- **Confidence Bands (Review Routing):**
  - **High (`>= 0.85`)** — Emerald · Strong composite match; eligible for fast-track review / auto-accept policies.
  - **Medium (`0.60 – 0.84`)** — Amber · Partial match or competing alias; inspect signal breakdown and sample values.
  - **Low (`< 0.60`)** — Rose · Weak evidence or canonical gap; manual decision or overlay/concept registration needed.
- **Visual:** Horizontal confidence gauge divided at `0.60` and `0.85` with review actions pinned below each zone.

---

### Slide 5 — Inside the 10 Mapping Signals
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **How Evidence Combines (Default `Balanced` Weights):**

| # | Signal | Weight | What It Inspects |
| --- | --- | --- | --- |
| 1 | `name` (Lexical) | `0.20` | Fuzzy similarity & Jaccard token overlap on physical field names |
| 2 | `pattern` | `0.20` | Regex/format patterns in actual values (dates, IDs, ISO codes, emails) |
| 3 | `statistical` | `0.15` | Value distributions, null rates, cardinality, numeric/length profiles |
| 4 | `semantic` | `0.12` | Normalized meaning & domain acronym/synonym token expansion |
| 5 | `embedding` | `0.12` | Vector semantic proximity between field descriptors |
| 6 | `knowledge` | `0.10` | Prior vendor-specific mappings & legacy aliases in Knowledge Concepts |
| 7 | `overlap` | `0.10` | Actual value-set overlap between sampled source and target columns |
| 8 | `correction` | `0.10` | Historical human decisions & overrides recorded in prior sessions |
| 9 | `canonical` | `0.05` | Direct link to an approved concept in the Canonical Glossary |
| 10 | `llm` (Bounded) | `0.05` | Optional bounded AI tie-breaker (`0.00` in strictly deterministic profiles) |

- **Key Takeaway:** Notice how `llm` is only `0.05` in **Balanced** and `0.00` in the other four profiles—AI never hijacks the ranking!

---

### Slide 6 — Scoring Profiles & The 5 Typical Recommendation Cases
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Built-In Scoring Profiles (`SEMANTRA_SCORING_PROFILE`):**

| Profile | Best Used When | Top-Weighted Signals | `llm` Weight |
| --- | --- | --- | --- |
| **Balanced** (Default) | Mixed enterprise datasets | `name` (0.20), `pattern` (0.20), `statistical` (0.15) | `0.05` |
| **Schema Only** | No sample rows available (DDL/metadata only) | `name` (0.30), `semantic` (0.20), `knowledge` (0.15) | `0.00` |
| **Data Rich** | Opaque column codes (`col_1`, `col_5`) with clean rows | `pattern` (0.25), `statistical` (0.25), `overlap` (0.20) | `0.00` |
| **Canonical First** | Strict governed enterprise standardization | `knowledge` (0.25), `canonical` (0.20), `name` (0.15) | `0.00` |
| **Description Priority** | Rich data dictionaries & companion specs | `semantic` (0.25), `knowledge` (0.20), `name` (0.15) | `0.00` |

- **5 Recommendation Scenarios Analysts Encounter:**
  1. **Direct Canonical Match** — Source & target lock onto the same canonical concept (fast-track).
  2. **Knowledge Alias Match** — Recognized via vendor synonym (e.g., SAP `KUNNR` → `customer_id`).
  3. **Overlay-Assisted Match** — Resolved by an active local override without touching the core DB.
  4. **Canonical Gap (`needs_review`)** — No canonical trace; prompts registering a new alias or concept.
  5. **Close Competing Candidates** — Near-tie triggers human arbitration (or bounded LLM hint).

---

## Chapter 3: Workspace Mode 1 — Tabular & DB Schema Walkthrough (08–14 min)

### Slide 7 — Two Entry Modes in One Workspace
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Why Two Modes?** Not every integration starts as a neat spreadsheet or SQL table.
  - **Mode 1 — Standard Integration (Tabular & DB Schemas):** CSV, JSON, XML, Excel, SQL DDL, and system tables (e.g., SAP `KNA1`, `MARC`, `LFA1`).
  - **Mode 2 — Contract Reverse Engineering (API & Middleware Payloads):** Raw JSON/XML middleware contracts, OData/WSDL schemas, and Talend `tMap` XML jobs.
- **Unified Cycle:** Both modes share the same governance backbone and connect directly via the **"Transfer to Mode 1"** bridge.
- **Visual:** Two parallel lanes converging into `Catalog`, `Assertions Test Suite`, `Governance`, and `HITL Execution`.

---

### Slide 8 — Mode 1 Pipeline (Steps 1–3): From Raw Schema to Reviewed Decisions
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Step 1 — Setup & Ingestion:**
  - Pick a preset (Customer Sales Area, Material Master, Supplier Master, Generic Account Master) or upload external `CSV`, `JSON`, `XML`, `Excel`, or `DDL` files plus optional companion metadata specs.
  - Semantra profiles headers, types, and sample value distributions, then runs the 10-signal engine automatically.
- **Step 2 — Candidates Review (Trust Review):**
  - Filter by confidence band (`High >= 0.85`, `Medium 0.60–0.84`, `Low < 0.60`).
  - Expand any row to inspect individual signal scores, overlaps, and explanations—or trigger bounded AI enrichment on ambiguous fields.
- **Step 3 — Decision Log & Stewardship:**
  - Accept, reject, or override candidates with full attribution.
  - Propose overlay promotions or register new canonical concepts/aliases for unmapped fields (**Canonical Gap**).

---

### Slide 9 — Mode 1 Pipeline (Steps 4–6): Output Code, BA Report & HITL Handoff
- **Tier Badge:** `[LIVE SERVER-ENFORCED]` (Steps 4–5) · `[INTERACTIVE SIMULATION LAB]` (720-row HITL batch)
- **Step 4 — Output Code & Tests:**
  - Generates starter transformation code in **PySpark**, **dbt SQL**, **Python/Pandas**, and **TypeScript** with type casts, value mappings, and executable test assertions.
- **Step 5 — BA Specification & Audit Report:**
  - Produces Business Analyst specification sheets with canonical concept paths, coverage percentages (mapped vs. unmapped), and exportable CSV/report artifacts for stakeholder sign-off.
- **Step 6 — HITL Execution Console (Dry-Run Gate):**
  - Hands approved mappings directly into an in-memory batch dry-run before anything touches a production target (detailed in Slide 20).

---

## Chapter 4: Mode 2 — Contract Reverse Engineering Walkthrough (14–19 min)

### Slide 10 — Mode 2 Overview: Turning Legacy Contracts into Structured Truth (Steps 1–3)
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **The Real-World Use Case:** Inheriting undocumented SAP S/4HANA ↔ Salesforce CRM, SAP Logistics ↔ ServiceNow ITAM, Workday HR ↔ TimeClock, or Talend `tMap` XML integrations.
- **Step 1 — Contract Ingest & Health Audit:**
  - Checks for missing entity trees, unconfigured OData/WSDL endpoint URLs, disabled sync entities with active URLs, and target attribute collisions.
  - Offers **1-click automated syntax repairs** and a structural health score.
- **Step 2 — Payload Deconstruction & Entity Matching:**
  - Flattens nested JSON/XML into explicit source-to-target entity pairs (e.g., `customer_master ↔ Account`, `worker ↔ employee`).
  - Toggle sync states, inspect fields, and use **"Transfer to Mode 1"** to send entities straight into Trust Review.
- **Step 3 — Smart Graph & Referential Integrity:**
  - Builds a topological foreign-key graph with inferred cardinalities (`1:1`, `1:N`, `N:1`) and delete rules (`CASCADE` vs. `RESTRICT`) plus custom virtual joins.

---

### Slide 11 — Mode 2 (Steps 4–7): Constraints, Canonical Synthesis & Executive Reports
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Step 4 — Quality Assertions & Invariants Sync:**
  - Discovers `PRIMARY_KEY`, `NOT_NULL`, `CHECK`, ISO currency sets, and `PII_MASKED` rules.
  - Syncs invariants with 1 click directly into Semantra's executable Assertions Test Suite.
- **Step 5 — Canonical Model Synthesis & Catalog Promotion:**
  - Synthesizes vendor-agnostic models (`Canonical_Worker`, `Canonical_JobProfile`, `Canonical_CustomerMaster`) with JSON Schema specs and confidence scores.
  - Click **"Promote to Catalog"** to publish directly into the shared enterprise dictionary with populated attributes and aliases.
- **Step 6 — Refined Contract & Multi-Target Code Export:**
  - Exports cleaned JSON/YAML contracts alongside SQL DDL, PySpark, Python, and TypeScript transforms.
- **Step 7 — Visual Architecture & Executive BA Reports:**
  - Renders source → middleware → target topology diagrams and printable/PDF BA architecture reports.

---

### Slide 12 — The Closed-Loop Cycle: Mode 2 ⇄ Mode 1 ⇄ Catalog
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Why Both Modes Matter Together:**
```
  ┌─────────────────────────┐     "Transfer to Mode 1"     ┌─────────────────────────┐
  │  Mode 2: Reverse Eng.   │─────────────────────────────►│  Mode 1: Tabular/Schema │
  │  Legacy XML/JSON/tMap   │                              │  Trust Review & Code    │
  └────────────┬────────────┘                              └────────────┬────────────┘
               │ "Promote to Catalog"                                   │ Check-In /
               │ + Sync Assertions                                      │ Overlay Promote
               ▼                                                        ▼
  ┌──────────────────────────────────────────────────────────────────────────────────┐
  │           Shared Canonical Catalog · Knowledge Concepts · Test Suite             │
  │         Every future integration starts warmer, faster, and more accurate        │
  └──────────────────────────────────────────────────────────────────────────────────┘
```
- **Outcome:** Eliminates the cold-start tax—each reverse-engineered contract accelerates every future mapping job.

---

## Chapter 5: The 6 Core Workbench Sections & Governance Deep Dive (19–28 min)

### Slide 13 — All 6 Core Workbench Sections at a Glance
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Left Sidebar Navigation (6 Core Workbench Screens):**
  1. **`Workspace`** — Design & map data (Mode 1 Tabular/DB + Mode 2 Reverse Engineering).
  2. **`Catalog`** — Discover and reuse approved concepts across 100+ integrations (dense tabular view, similarity search, destination for Mode 2 promoted models).
  3. **`Benchmarks`** — Measure precision, recall, F1, confidence buckets, Golden Master alignment, scoring profile deltas, and correction learning curves.
  4. **`Governance`** — Canonical Console (`Canonical`, `Knowledge`, `Overlays & Runtime`, `Stewardship`, `Audit Trail`, `Import & AI Studio`, `Users & Roles`).
  5. **`MCP Gateway`** — Expose *approved-only* semantic knowledge to external AI tools under role-bound personas.
  6. **`AI & System Settings`** — Model provider configuration, PII masking inspection, Circuit Breaker status, and API contract.
- *(Plus the collapsible **Architecture Studios** group of 6 specialized P0–P2 labs, covered in Slide 23.)*

---

### Slide 14 — Catalog & Benchmarks: Reuse Today, Prove Improvement Tomorrow
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Catalog (`Approved Concept Reuse`):**
  - Search existing approved mappings and canonical definitions before starting from scratch.
  - Dense **Tabular View** scales to 100+ integrations; receives newly promoted models directly from Mode 2.
  - Prevents teams from reinventing slightly different definitions of `customer_id`, `net_sales_val`, or `cost_center_id`.
- **Benchmarks (`Evaluation & Impact`):**
  - Tracks **Precision, Recall, and F1** on Golden Master benchmark datasets.
  - Compares scoring profiles (`Balanced` vs. `Canonical First` vs. `Data Rich`) side-by-side before changing defaults.
  - Visualizes **Correction Impact & Learning Curves** — concrete proof that steward decisions actually improve subsequent runs.

---

### Slide 15 — Governance Deep Dive (1/4): The Authority Hierarchy
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **How Canonical, Knowledge, Overlays & Runtime Fit Together:**
```
┌─────────────────────────────────────────────────────────────────────────┐
│  1. CANONICAL GLOSSARY  (Highest Semantic Authority)                    │
│     Universal, vendor-agnostic business concepts                        │
│     (concept_id, display_name, entity, attribute, data_type, aliases)   │
└───────────────────────────────────▲─────────────────────────────────────┘
                                    │ Explicit Promotion (Check-In)
┌───────────────────────────────────┴─────────────────────────────────────┐
│  2. KNOWLEDGE CONCEPTS  (System & Vendor Translation Layer)             │
│     Vendor field names, legacy synonyms, source_systems, PII/GDPR tags, │
│     data subjects, linked_canonical_concepts                            │
└───────────────────────────────────▲─────────────────────────────────────┘
                                    │ Stewardship Review & Merge
┌───────────────────────────────────┴─────────────────────────────────────┐
│  3. ACTIVE OVERLAYS  (Safe, Non-Destructive Runtime Overrides)          │
│     System- or rollout-specific patches (alias_promotion, pii_tag,      │
│     type_mapping, domain_override) — zero base-DB breakage              │
└───────────────────────────────────▲─────────────────────────────────────┘
                                    │ Effective Engine Input
┌───────────────────────────────────┴─────────────────────────────────────┐
│  4. RUNTIME STATE  (What the Mapping Engine Actually Sees Right Now)    │
└─────────────────────────────────────────────────────────────────────────┘
```

---

### Slide 16 — Governance Deep Dive (2/4): Canonical vs. Knowledge vs. Overlay Decision Playbook
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Where Should a New Rule Live? (Golden Decision Table)**

| Situation | Put It In | Why |
| --- | --- | --- |
| Affects a **single system** or client rollout (e.g., SAP ECC SD `NETWR` decimal override) | **Active Overlay** | Fast, reversible, non-destructive; never risks breaking unrelated integrations |
| Is a **vendor-specific field name**, legacy synonym, or GDPR/PII classification (e.g., Workday `WORKER_ID`) | **Knowledge Concept** | Preserves system context, links PII/data subjects, translates to canonical terms |
| Is an **enterprise-wide, universal, permanent** business concept (e.g., `customer_id`, `company_code`) | **Canonical Glossary** | Establishes one highest-authority definition shared by all workspaces and MCP |
| A UI suggestion looks **counter-intuitive** | **Inspect Runtime / Active Overlay FIRST** | An active override almost always explains unexpected scores—never tune scoring weights blind! |

- **Key Mental Model:** Overlays are *draft reality*; Knowledge is *translator memory*; Canonical is *corporate law*.

---

### Slide 17 — Governance Deep Dive (3/4): Stewardship, Check-In & 3-Way Merge
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **How Changes Move Safely From Draft to Corporate Law:**
  1. **Draft / Branch Isolation:** Analysts and stewards propose overlay rules, new aliases, or canonical gaps on an isolated branch—never overwriting `main` mid-flight.
  2. **Review & Validation:** Stewards inspect proposed changes, check benchmark impact deltas, and approve or reject individual entries.
  3. **3-Way Merge Conflict Resolution Wizard:** When two branches touch the same concept or alias, Semantra compares `Base` vs. `Current` vs. `Incoming`, surfacing conflicts explicitly for human resolution.
  4. **Idempotent Check-In Commit:** Executing the **3-Way Merge** commits safely without duplicating rules or breaking runtime consistency.
- **Visual:** 3-column merge lane (`Base Snapshot` · `Main Branch` · `Draft Branch`) → `Conflict Wizard` → `Idempotent Commit (branch_merged)` → `Runtime Refresh`.

---

### Slide 18 — Governance Deep Dive (4/4): Audit Trail, Import & AI Studio, and Users & Roles
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Audit Trail (Accountability & Compliance):**
  - Chronological, filterable event log capturing approvals, overrides, promotions, and **`branch_merged` (3-Way)** events.
  - Answers *who changed what, when, in which context, and why*—critical for regulated finance and HR domains.
- **Import & AI Enrichment Studio:**
  - Bulk-ingest canonical and knowledge entries through a **pre-commit review grid**.
  - Bounded AI suggests descriptions, aliases, data types, and PII/GDPR flags—humans still approve every row before commit.
- **Users & Roles (Admin-Only Tab):**
  - Configures the **4 Application Roles** (`admin`, `steward`, `analyst`, `viewer`), visible screens, allowed MCP personas, demo users, and **1-click Role Preview**.

---

### Slide 19 — AI & System Settings: Bounded AI You Can Actually Trust
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **User-Facing Safety Net:**
  - **Dual Provider Support:** **Gemini 4 Hydrogen** and **Anthropic Claude** (API keys stay strictly server-side).
  - **Server-Side PII Masking:** Sensitive values (emails, IBANs, credit cards, tax IDs/PIB, phone numbers, IPs) are tokenized *before* leaving Semantra.
  - **Circuit Breaker Fallback:** If an AI provider times out or fails, the breaker opens (`CLOSED` → `OPEN` → `HALF_OPEN`) and endpoints fall back cleanly to deterministic heuristics—zero workflow outage.
  - **Admin Controls:** Only `admin` can manually trip or reset the Circuit Breaker or inspect system configuration.

---

## Chapter 6: Trust, Safe AI Exposure & Labs (28–35 min)

### Slide 20 — HITL Execution Console & Destination Preview
- **Tier Badge:** `[LIVE SERVER-ENFORCED]` (validator & preview) · `[INTERACTIVE SIMULATION LAB]` (720-row generator)
- **Why a Dry-Run Gate Before Production?**
  - Mapping accuracy on headers alone cannot catch dirty row values (`"abc"` in an `INT` field, bad currency codes, truncated `VARCHAR(N)` strings, duplicate keys).
- **What Users Inspect in Destination Preview:**
  - **Upload or Simulate:** Real RFC 4180 CSV / JSON (up to **5,000 rows**), 12-row sample CSV, or **720-row simulation** (~92% clean / ~5% review / ~3% blocked).
  - **3 View Toggles:** **`Destination`** (final target view) · **`Source → Dest`** (diff `raw → transformed`) · **`Source`** (original input).
  - **Transform Previews:** `C-` prefix, revenue tiering, uppercase/lowercase, ISO dates (`YYYY/MM/DD → YYYY-MM-DD`), whitespace trim.
  - **Diagnostics:** Active Mapping legend highlighting swapped columns (e.g., `col_5 → col_4`), `Clean` filter, cell-level error/warning highlights, expandable row `Inspect` panel, schema-level `< 85%` advisory strip.
  - **Actions & Exports:** Inline `Fix` (re-validates live), quarantine to **DLQ**, exact KPI math (`autoMatched + needsReview + blocked + quarantined === total`), **Clean CSV** & **DLQ CSV** export.

---

### Slide 21 — Governed MCP Gateway: Sharing Trusted Knowledge with AI Agents
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **The Problem:** External AI assistants (Claude Desktop, Cursor, VS Code, custom agents) hallucinate metrics when given raw SQL access or unapproved mappings.
- **How Semantra Solves It:**
  - **Approved-Only Sync:** Only approved mappings & catalog concepts enter the MCP Gateway—drafts stay out.
  - **Role-Bound Personas (Server-Enforced `403`):**
    - `finance_manager` — full allowed financial KPIs & restricted cost centers.
    - `analyst` — aggregated views; restricted fields automatically **`MASKED`**.
    - `restricted_user` — public catalog slice only; sensitive KPIs **`DENIED`**.
  - **Built-In Safety Proof:** Deterministic **Eval & Red-Team** (`8/8` scenarios), `semantic_catalog.yaml` export, and **Gemini vs. Anthropic** tool-routing comparison.

---

### Slide 22 — Who Sees What? Roles & 1-Click Preview
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **Default Access Across Semantra v2.0:**

| App Role | Screens Accessible | Can Edit? | Manage Users? | Allowed MCP Personas |
| --- | --- | --- | --- | --- |
| **`admin`** | All **12** screens (6 Core + 6 Studios) | Yes | Yes | `finance_manager`, `analyst`, `restricted_user` |
| **`steward`** | 6 screens: Workspace, Catalog, Benchmarks, Governance (no Users & Roles), MCP Gateway, HITL | Yes | No | `finance_manager`, `analyst`, `restricted_user` |
| **`analyst`** | 5 screens: Workspace, Catalog, Benchmarks, MCP Gateway, HITL | Yes | No | `analyst`, `restricted_user` |
| **`viewer`** | 3 screens: Workspace, Catalog, MCP Gateway | No | No | `restricted_user` |

- **Demo Superpower:** Admins switch instantly via **Preview as: Steward / Analyst / Viewer** to verify least-privilege access without juggling passwords.

---

### Slide 23 — Beyond Mapping: The 6 Architecture Studios (P0–P2 Labs)
- **Tier Badge:** `[INTERACTIVE SIMULATION LAB]` (HITL validator logic is also live)
- **Why Include Interactive Labs in the Workbench?** They let business and engineering teams agree on edge-case contracts *before* writing production ETL code:
  1. **HITL Execution Console** — Dry-run batch validation, Destination Preview, DLQ quarantine.
  2. **Schema Drift Studio** — Additive vs. breaking column evolution, dynamic JSONB capture & DLQ routing.
  3. **Type Coercion Studio** — Strict ISO dates, numeric precision, safe coercion failure policies.
  4. **Entity Resolution** — Fuzzy deduplication, survivorship rules, Golden Record lineage.
  5. **Transactional Outbox** — Atomic canonical + outbox writes for CDC / Debezium / Kafka replay.
  6. **Multi-Protocol Studio** — `GraphQL AST ⇄ gRPC FieldMask` projection translation.

---

## Chapter 7: The Compounding Loop & Wrap-Up (35–40 min)

### Slide 24 — End-to-End Learning Loop: Why Semantra Compounds Over Time
- **Tier Badge:** `[LIVE SERVER-ENFORCED]`
- **The Full Value Flywheel:**
```
  Ingest (Mode 1 or Mode 2)
          │
          ▼
  10-Signal Deterministic Scoring  ──►  Human Trust Review & HITL Preview
          │                                       │
          │                                       ▼
          │                          Active Overlay & Draft Branch
          │                                       │
          │                                       ▼
          │                          Stewardship Check-In & 3-Way Merge
          │                                       │
          │                                       ▼
          │                          Audit Trail + Catalog Promotion
          │                                       │
          └──────────── Benchmarks Prove Delta ◄──┴──► Governed MCP Exposure
```
- **Three Things to Remember:**
  1. **Deterministic core + bounded AI** keeps decisions repeatable, inspectable, and resilient.
  2. **Overlay → Knowledge → Canonical** lets you move fast today without breaking corporate semantics.
  3. **Every check-in stays accountable** through 3-Way Merge, Audit Trail, Benchmarks, and role-gated MCP delivery.
