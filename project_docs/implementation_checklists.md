# Semantra Implementation Checklists (v2.0)

Ovaj dokument drži samo **aktivne** operativne checkliste. Završene stavke prebacuju se u `completed_slices.md`.

---

## 1. Vercel Deployment & Live Verifikacija

- [ ] U Vercel projektu dodati *Environment Variables*: `SEMANTRA_MCP_SIGNING_SECRET`, `GEMINI_API_KEY`, opciono `ANTHROPIC_API_KEY` i `ANTHROPIC_MODEL`.
- [ ] Uradi push i redeploy; potvrditi `GET /api/health` vraća `{ "status": "ok", ... }` sa `hasSigningSecret: true`.
- [ ] Otvoriti `MCP Gateway` na Vercelu i potvrditi da se sesija, KPI katalog, Sync, YAML preview i Eval `8/8` učitavaju bez JSON greške.
- [ ] Testirati `curl -X POST https://<vercel-domain>/mcp` sa `initialize` i `tools/list`.

## 2. Pilot test sa neviđenim eksternim fajlovima

- [ ] Učitati sopstveni CSV/XLSX/SQL fajl + companion metadata fajl u `Workspace > Setup`.
- [ ] Proveriti da li AI analiza companion fajla (`/api/ai/analyze-companion`) i AI dopuna mapiranja (`/api/ai/enhance-mappings`) rade i na Vercelu i na AI Studiju.
- [ ] Proći `Review → Decisions → Output → BA Report` i zabeležiti sva UX ili parsing zapažanja.
- [ ] Učitati realan multi-row CSV/JSON fajl (sa namernim greškama) u `HITL Execution Console` i proveriti:
  - [ ] `Destination`, `Source → Dest` i `Source` prikaze
  - [ ] isticanje grešaka po ćeliji i `Inspect` panel
  - [ ] inline `Fix` i izvoz `Clean CSV` / `DLQ CSV`

## 3. Priprema za Persistence & Auth wave

- [ ] Doneti odluku o trajnoj bazi (Firestore vs. Postgres/Cloud SQL).
- [ ] Definisati šemu za: `mappingSets`, `catalogEntries`, `canonicalConcepts`, `overlays`, `benchmarks`, `mcpAuditLogs`.
- [ ] Povezati autentifikaciju korisnika sa MCP rolama (`finance_manager`, `analyst`, `restricted_user`).

## 4. Automatizovana regresiona mreža

- [ ] Dodati Vitest i napisati unit testove za `src/utils/batchValidator.ts` (RFC 4180 CSV parser, transform preview, KPI zbir = total).
- [ ] Dodati unit testove za `server/mcpGateway.ts` (RBAC odbijanje, PII masking, Eval suite).
- [ ] Dodati jednostavan smoke test skript koji proverava sve 23 rute iz `server/createApp.ts`.
