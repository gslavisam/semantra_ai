# Semantra Docs

Sve aktivne v2.0 reference fizički su odvojene od zastarelih Python/FastAPI/Streamlit dokumenata (`archive_v1/`).

## Aktivne v2.0 reference (`reference/` — UP TO DATE)

- [`reference/ARCHITECTURE_AND_DEPLOYMENT.md`](reference/ARCHITECTURE_AND_DEPLOYMENT.md) — dual runtime (AI Studio `server.ts` + Vercel `api/mcp.ts` + `vercel.json`), zajednički `server/createApp.ts`, env varijable, Warm Stone tema i PWA
- [`reference/API_AND_MCP_REFERENCE.md`](reference/API_AND_MCP_REFERENCE.md) — svih 23 HTTP/JSON-RPC ruta, MCP RBAC matrice, AI proxy (Gemini + Anthropic), PII masking i circuit breaker
- [`reference/HITL_BATCH_VALIDATION.md`](reference/HITL_BATCH_VALIDATION.md) — RFC 4180 CSV/JSON upload, 720-row simulator, transform preview, cell-level validacija i Clean/DLQ CSV izvoz

## Prezentacioni paket (`presentation/` — UP TO DATE, English)

- [`presentation/README.md`](presentation/README.md) — Dual-track v2.0 prezentacioni paket (**Track A:** User & Mechanism walkthrough, 24 slajda; **Track B:** Technical & Architecture deep dive, 18+3 slajda), live demo runbook, speaker notes & Q&A, screenshot mapa i opciona Warm Stone `.pptx` skripta

## Pozadinski materijali (`patterns/`, `vision/`)

- `patterns/` — QuickBooks i Workday mapping šabloni (domenska inspiracija)
- `vision/` — dugoročni product memo dokumenti (`INTEGRATION_CATALOG_VISION.md`, `KNOWLEDGE_EXPANSION_WAVE.md`, `WORKSPACE_MODELLING_CONCEPT.md`)

## Arhiva (`archive_v1/` — LEGACY v1)

- [`archive_v1/reference/`](archive_v1/reference/) — 18 starih tehničkih referenci iz FastAPI/Streamlit edicije
- [`archive_v1/pilot/`](archive_v1/pilot/) — stari SAP pilot planovi, regression subset i logovi
- [`archive_v1/presentation/`](archive_v1/presentation/) — stari demo runbook-i, prezentacije i screenshot indeksi