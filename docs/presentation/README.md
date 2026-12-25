# Semantra v2.0 — Presentation Package

English-language presentation toolkit for **Semantra v2.0 Enterprise Semantic Integration Workbench**. It replaces outdated legacy v1 materials (preserved untouched in `../archive_v1/`) with two complementary tracks grounded in the live React/TypeScript + unified Express v2.0 codebase.

## Which Track Should You Run?

| Track | Audience | Duration | Deck Size | Focus |
| --- | --- | --- | --- | --- |
| **Track A — User & Mechanism Walkthrough** | Data stewards, business analysts, domain leads, product stakeholders | 30–40 min | 24 slides | Background, deterministic-first model, 10-signal scoring & profiles, Mode 1 Tabular & DB Schema, Mode 2 Contract Reverse Engineering, all 6 Core Workbench sections, **Canonical → Knowledge → Overlays → Check-in / 3-Way Merge → Audit Trail**, HITL preview, and MCP exposure |
| **Track B — Technical & Architecture Deep Dive** | Solutions architects, platform & data engineers, security reviewers | 30–45 min | 18 core + 3 appendix slides | Dual-header Auth/RBAC (`scrypt` + HMAC), Users & Roles enforcement, HITL validation engine, Streamable HTTP JSON-RPC 2.0 MCP Gateway, deterministic Eval/Red-Team, Gemini 4 Hydrogen vs. Anthropic Claude routing evals, Architecture Studios (P0–P2), and deployment/persistence parity |

Both tracks share the same Warm Stone visual language, terminology, demo scenarios, and zero-secret safety rules.

## Capability-Tier Legend (Used on Every Slide)

Every feature slide carries one of three explicit badges so audiences always know what runs live versus what models an enterprise pattern:

- **`[LIVE SERVER-ENFORCED]`** — Implemented in active runtime code and enforced by the backend (`server/createApp.ts`, `server/auth.ts`, `server/mcpGateway.ts`, HITL batch validator, PII masking, Circuit Breaker).
- **`[INTERACTIVE SIMULATION LAB]`** — Runs client-side or in-memory to demonstrate production architecture patterns (`Schema Drift`, `Type Coercion`, `Entity Resolution`, `Transactional Outbox`, `Multi-Protocol`, 720-row HITL batch simulator).
- **`[REFERENCE BLUEPRINT]`** — Architectural target state documented for enterprise production hardening (mTLS/ABAC/HSM pipelines, external GitOps contract promotion, durable external DB replacement for local SQLite).

## Package Contents

- [`TRACK_A_USER_MECHANISM_SLIDES.md`](TRACK_A_USER_MECHANISM_SLIDES.md) — 24-slide mechanism-first walkthrough deck.
- [`TRACK_B_TECHNICAL_ARCHITECTURE_SLIDES.md`](TRACK_B_TECHNICAL_ARCHITECTURE_SLIDES.md) — 18 core + 3 appendix architecture deck.
- [`LIVE_DEMO_RUNBOOK.md`](LIVE_DEMO_RUNBOOK.md) — Minute-by-minute runbooks for both tracks, pre-flight checklist, exact UI click paths, and offline fallback cues.
- [`SPEAKER_NOTES_AND_QA.md`](SPEAKER_NOTES_AND_QA.md) — Slide-by-slide speaker notes for Track A & Track B plus the Tough Q&A Defense Sheet.
- [`ASSET_CAPTURE_MAP.md`](ASSET_CAPTURE_MAP.md) — Fresh Warm Stone screenshot capture checklist replacing archived v1 assets.
- [`build_v2_html.py`](build_v2_html.py) — Zero-dependency Python generator that builds self-contained interactive **Warm Stone HTML** slide decks (with Speaker Notes `N`, Q&A `Q`, Grid `G`, Fullscreen `F`, and 16:9 PDF print styles) into `out/` (mirrored to `public/presentations/`).
- [`build_v2_pptx.py`](build_v2_pptx.py) — Optional standalone Python generator (`python-pptx`) that exports both `.pptx` decks in Semantra's Warm Stone palette with embedded speaker notes.

## Quick Open & Export (HTML / PDF / `.pptx`)

**Interactive HTML (already built, zero dependencies):**
- Live in app browser: `/presentations/index.html` (or `/presentations/Semantra_v2_Track_A_User_Mechanism.html`, `/presentations/Semantra_v2_Track_B_Technical_Architecture.html`)
- Offline files: `docs/presentation/out/index.html`
- Regenerate after editing Markdown: `python3 docs/presentation/build_v2_html.py`
- Export to 16:9 PDF: click **PDF / Print** inside either HTML deck (`Ctrl+P` / `Cmd+P`).

**Native PowerPoint (`.pptx`) on a machine with `pip`:**

```bash
pip install python-pptx
python docs/presentation/build_v2_pptx.py
```

Outputs are generated locally into `docs/presentation/out/` (`Semantra_v2_Track_A_User_Mechanism.pptx` and `Semantra_v2_Track_B_Technical_Architecture.pptx`). No credentials, API keys, or secrets are required or embedded.

## Security & Demo Hygiene

- Never display, paste, or commit real passwords, `GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, or `SEMANTRA_ADMIN_PASSWORD` values in slides, screenshots, or recordings.
- Use Admin's **1-click Role Preview (`Steward` / `Analyst` / `Viewer`)** inside **Governance → Users & Roles** instead of logging in and out with demo credentials during live sessions.
