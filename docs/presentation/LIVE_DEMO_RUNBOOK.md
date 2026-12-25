# Semantra v2.0 — Live Demo Runbook (Track A & Track B)

Minute-by-minute live execution scripts for presenting **Semantra v2.0** without stumbling over logins, secrets, slow LLM calls, or forgotten click paths.

---

## Pre-Flight Checklist (5 Minutes Before Every Session)

- [ ] **Server Health Check:** Open `/api/health` in a side tab and confirm HTTP `200` (verify boolean secret flags show configured without displaying any secret values).
- [ ] **Auth Ready (No Passwords On Screen):** Sign in **before** sharing your screen as an `admin` account configured via environment secrets (never type or show `SEMANTRA_ADMIN_PASSWORD` or API keys live).
- [ ] **Demo Window Hygiene:** Zoom browser to `100%`–`110%` on a `16:9` screen (`1920×1080` or `1440×810`). Close extra developer tabs and mute OS notifications.
- [ ] **Warm Up Workspace:** Confirm `Workspace` has the `customer_sales_area` preset ready (Mode 1) and keep a tiny clean `.csv` handy on your desktop if demonstrating real RFC 4180 upload inside HITL Execution Console.
- [ ] **AI Safety Check:** Confirm Circuit Breaker is `CLOSED` in `AI & System Settings`. Keep the deterministic fallback talking point ready in case an external LLM provider rate-limits during the call.
- [ ] **Reset Role Preview:** Confirm you are viewing as `admin` (no active `Preview as:` banner) before the session begins.

> **Golden Demo Rule:** Whenever showing `Steward`, `Analyst`, or `Viewer` behavior, use **Governance → Users & Roles → Preview as: …** instead of logging out and pasting credentials on screen.

---

## Track A Live Runbook — User & Mechanism Walkthrough (30–40 min)

| Time | Segment / Slides | Live Screen & Exact Click Path | What to Point Out | Fallback / Recovery Cue |
| --- | --- | --- | --- | --- |
| `00–04` | **Ch. 1: Why Semantra** (Slides 1–3) | Stay on Slide deck; briefly flash **Semantra v2.0** home (`Workspace`) at `03:30` | Warm Stone clarity, 12-screen left sidebar split (`6 Core Workbench` + `6 Architecture Studios`), deterministic-first badge | If audience asks about old Python/Streamlit docs, note they are cleanly archived in `archive_v1/` |
| `04–08` | **Ch. 2: Scoring** (Slides 4–6) | `Workspace` → **Mode 1** → select `customer_sales_area` → **Candidates Review (Step 2)** | Filter bands (`High >= 0.85`, `Medium 0.60–0.84`, `Low < 0.60`); open one row to show individual signals (`name`, `pattern`, `statistical`, `knowledge`, `canonical`, tiny `llm`) | Emphasize: score is a *ranking heuristic*, not a probability, and `llm` is `0.00` in 4 of 5 profiles |
| `08–14` | **Ch. 3: Mode 1 Tabular & Schema** (Slides 7–9) | Walk Steps `1` → `2` → `3` → `4` → `5` inside `Workspace` | Show preset/CSV ingestion (Step 1), accept/override action (Step 3), generated `PySpark` / `dbt SQL` / `TypeScript` (Step 4), BA Specification sheet (Step 5) | Don't scroll every line of generated code; highlight 1 cast rule + 1 test assertion and move on |
| `14–19` | **Ch. 4: Mode 2 Reverse Eng.** (Slides 10–12) | `Workspace` → switch Mode Selector to **Mode 2: Contract Reverse Engineering** | Pick a built-in enterprise contract preset (e.g., SAP ↔ Salesforce or Talend `tMap` XML) → show **Health Audit** → **Smart Graph FK Explorer** → **Assertions Sync** → **Canonical Synthesis** + **`Promote to Catalog`** button + **`Transfer to Mode 1`** bridge | If a preset diagram looks dense, zoom once and narrate the 3-step loop: *Audit → Graph → Promote* |
| `19–22` | **Ch. 5a: Catalog & Benchmarks** (Slides 13–14) | Sidebar → `Catalog` (toggle dense **Tabular** view) → then `Benchmarks` | In `Catalog`: concept reuse across 100+ integrations. In `Benchmarks`: Precision/Recall/F1, scoring profile comparison, Correction Impact learning curve | Keep focus on *why* metrics matter ("human check-ins measurably improve future runs") |
| `22–28` | **Ch. 5b: Governance Deep Dive** (Slides 15–18) | Sidebar → `Governance` → walk tabs in order: **`Canonical`** → **`Knowledge`** → **`Overlays & Runtime`** → **`Stewardship`** → **`Audit Trail`** → **`Import & AI Studio`** | Contrast universal `Canonical` vs. vendor `Knowledge` (with PII/GDPR tags) vs. safe `Active Overlay`. Open **3-Way Merge Conflict Resolution Wizard** to show Base/Current/Incoming check-in. Filter `Audit Trail` by `Branch Merged (3-Way)`. Glance at `Import & AI Studio` pre-commit grid | **Anchor line:** *"Always inspect Runtime / Active Overlay first before tuning scoring weights."* Do **not** actually commit destructive edits during a live demo unless using a disposable draft |
| `28–31` | **Ch. 6a: HITL Destination Preview** (Slide 20) | Sidebar → `HITL Execution Console` → click **`Simulate 720 Rows`** (or upload sample CSV) | Toggle **`Destination`** → **`Source → Dest`** → **`Source`**. Highlight Active Mapping legend (swapped columns), `Clean` filter, red/amber cell diagnostic, expandable **`Inspect`** row breakdown, `Clean CSV` / `DLQ CSV` export | Emphasize KPI exact sum: `autoMatched + needsReview + blocked + quarantined === total` |
| `31–35` | **Ch. 6b: MCP, Roles & Studios** (Slides 19, 21–23) | `Governance → Users & Roles` → click **`Preview as: Analyst`** → open `MCP Gateway` → glance at `AI & System Settings` (back as admin) → show collapsed/expanded **Architecture Studios** list | Show how `Users & Roles` locks tabs and MCP personas automatically. Return to Admin via banner and name the 6 Studios briefly | If live LLM eval is slow, run the deterministic **`8/8` Eval & Red-Team** suite instead (instant, zero network dependency) |
| `35–40` | **Ch. 7: Learning Loop & Q&A** (Slide 24) | Return to Slide 24 | Recap the 3 takeaways and open floor for Q&A | Keep `SPEAKER_NOTES_AND_QA.md` open on a second screen |

---

## Track B Live Runbook — Technical & Architecture Deep Dive (30–45 min)

| Time | Segment / Slides | Live Screen & Exact Click Path | Technical Proof Point | Fallback / Recovery Cue |
| --- | --- | --- | --- | --- |
| `00–05` | **Act I: Topology & Tiers** (Slides 1–3) | Slide deck + quick `/api/health` tab preview | Unified `server/createApp.ts` (34 route handlers) across AI Studio & Vercel; honest capability-tier table | Confirm no secrets are exposed in `/api/health` (booleans only) |
| `05–12` | **Act II: Auth, RBAC & Preview** (Slides 4–7) | `Governance → Users & Roles` → inspect permission matrix → click **`Preview as: Analyst`** → try selecting `finance_manager` in `MCP Gateway` | Dual-header separation (`X-Semantra-Auth` vs `Authorization`), in-memory token store (no `localStorage`), `403` enforcement when requesting unauthorized MCP persona, `scrypt` + HMAC tokens | Exit preview back to `admin` before Act IV; highlight `parseDemoUsersEnv()` resilience for secret managers |
| `12–17` | **Act III: Scoring & HITL Engine** (Slides 8–10) | `HITL Execution Console` → **`Simulate 720 Rows`** → toggle `Source → Dest` → click **`Inspect`** on a flagged row | Safe built-in `applyPreviewTransformation` (zero browser `eval`/Python execution), schema-level `<85%` advisory bar vs row-level errors, swapped-column legend, 200-row render cap with full-batch KPIs | Optional: upload a small custom RFC 4180 CSV with quoted commas to prove real parsing |
| `17–25` | **Act IV: MCP, Eval & Circuit Breaker** (Slides 11–14) | `MCP Gateway` → **`Sync Approved`** → inspect **`semantic_catalog.yaml` preview** → run **Eval & Red-Team (`8/8`)** → run **Gemini vs. Anthropic Compare** → jump to `AI & System Settings` → inspect `PII Mask` & Circuit Breaker status | Server reads role strictly from verified `<smcp.*>` HMAC token (spoofed `role` & raw SQL → `DENIED` in audit log). PII masked server-side before AI call | **If LLM key is missing or rate-limited:** skip live Compare and show deterministic `8/8` Red-Team + Circuit Breaker **`Trip`** → verify fallback → **`Reset`** (always remember to reset!) |
| `25–33` | **Act V: Architecture Studios** (Slides 15–18) | Rapid 2-min tour per lab: `Schema Drift Studio` → `Type Coercion Studio` → `Entity Resolution` → `Transactional Outbox` → quick 30-sec flash of `Multi-Protocol Studio` | Call out **`[INTERACTIVE SIMULATION LAB]`** explicitly; demonstrate 1 breaking drift event, 1 strict ISO coercion failure, 1 Golden Record survivorship choice, and 1 atomic canonical + outbox transaction | Stay disciplined on time—do not deep-debug individual JSON fixtures during a 45-min slot |
| `33–45` | **Act VI: Parity, API Map & Q&A** (App. A–C) | Slide Appendix A–C | Highlight SQLite non-persistence on Vercel (Turso/libSQL, Postgres, Firestore upgrades), 34-route summary, post-pilot hardening checklist, open Q&A | Keep Q&A Defense Sheet ready for SSO, scaling, and RCE/security questions |

---

## Emergency Recovery Playbook

| Symptom During Live Demo | Immediate Action | What to Say |
| --- | --- | --- |
| External AI call hangs > 5s or fails | Switch straight to deterministic **Eval & Red-Team (`8/8`)** or show Circuit Breaker fallback | *"This actually demonstrates why Semantra is deterministic-first—external model latency never blocks our governed workflow."* |
| Forgot to exit Role Preview (missing `Governance` / `AI Settings`) | Click **Exit Preview** in the top preview banner | *"You're seeing least-privilege RBAC enforced live right now—let's exit Analyst preview back to Admin."* |
| Browser refreshed during demo (in-memory session cleared) | Pause screen share briefly (or switch to Slide tab), sign back in, resume | *"Because auth tokens live strictly in memory—never in localStorage—a hard refresh requires re-authentication by design."* |
| `SEMANTRA_DEMO_USERS` warning in logs | Point to Slide 6 (`parseDemoUsersEnv`) | *"Secret managers often wrap JSON; Semantra sanitizes common quoting artifacts and logs only shape hints—never secrets."* |
