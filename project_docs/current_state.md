# Semantra Current State (v2.0)

Zaključno sa **2026-12-23**, **Semantra v2.0 Workbench** je pilot-ready **React 18 + TypeScript + Vite + Tailwind CSS (Warm Stone UI) + PWA** aplikacija sa jedinstvenim **Express 5** backend slojem (`server/createApp.ts`) koji radi paralelno u:

- **AI Studio / lokalno**: `server.ts` (Express + Vite middleware u dev modu, `dist/server.cjs` u produkciji, port `3000`)
- **Vercel Serverless**: `api/mcp.ts` + `vercel.json` (jedna serverless funkcija bez `vite` zavisnosti za sve `/api/*` i `/mcp` rute)

Detaljna tehnička arhitektura i deployment uputstvo: [../docs/reference/ARCHITECTURE_AND_DEPLOYMENT.md](../docs/reference/ARCHITECTURE_AND_DEPLOYMENT.md).

---

## Product Posture

### Šta Semantra v2.0 jeste danas
- **Deterministic-first semantic integration workbench** za *Tabular & Schemas* (source-to-target / canonical) i *Contract Reverse Engineering* (JSON/XML/YAML).
- **Governed MCP Gateway** (promovisan u Core Workbench) koji izlaže odobrene KPI-jeve, lineage i mapiranja eksternim AI klijentima preko `POST /mcp` (JSON-RPC 2.0) uz HMAC-potpisane Bearer tokene i serverski RBAC.
- **HITL Batch Execution & Validation Console** sa podrškom za upload realnog CSV/JSON fajla (do 5.000 redova) ili simulaciju **720 redova**, prikazom stvarnih destinacionih redova (`Destination`, `Source → Dest`, `Source`), isticanjem grešaka po ćeliji i izvozom Clean/DLQ CSV-a.
- **Multi-provider Bounded AI proxy** (Google Gemini + Anthropic Claude) isključivo preko serverskih environment varijabli, uz PII masking i circuit breaker.
- **Warm Stone svetli vizuelni sistem** (`src/index.css`: `#ece8e0` canvas, `#f8f6f2` kartice, `#d5cfc4` okviri) i **PWA instalabilnost** (`vite-plugin-pwa`).

### Šta Semantra v2.0 još nije
- Produkciona ETL/orchestration platforma sa zakazanim job-ovima.
- Aplikacija sa trajnom bazom podataka i korisničkim nalozima/logovanjem (odloženo za naredni wave).
- Izvršni Python runtime za proizvoljan korisnički `transformationCode` u browseru.
- Povezana direktno na eksterne produkcione sisteme (Kafka, Debezium, Cloud HSM, SAP/Workday live konektori).

---

## Gde žive podaci i stanje (State Placement)

| Sloj | Gde živi | Šta pokriva | Trajnost |
| --- | --- | --- | --- |
| **Live Server API** | `server/createApp.ts` + `server/mcpGateway.ts` | `/api/health`, `/api/ai/*`, `/api/knowledge/*`, `/api/mcp/*`, `/mcp` | Aktivno dok server radi; na Vercelu *in-memory* po instanci |
| **Client `localStorage`** | `src/App.tsx` (`semantra_*` ključevi) | Workspace mapiranja, Catalog, Benchmarks, Governance draftovi/overlay-i, Contract RE sesija | Trajno u browseru korisnika (nema cross-device sync-a) |
| **In-Browser Processing** | `src/utils/batchValidator.ts`, `WorkspaceSetup.tsx` | Parsiranje CSV/JSON/SQL/XLSX/XML, deterministički matching, validacija i transform preview do 5.000 redova | Lokalno u sesiji browsera |
| **Interactive Sandboxes** | Studio komponente | `SchemaDriftStudio`, `JsonSchemaCoercionStudio`, `EntityResolutionStudio`, `TransactionalOutboxStudio`, `MultiProtocolTranslationStudio`, mTLS/HSM tabovi u `SystemConfigView` | Simulacija u memoriji bez eksterne infrastrukture |

---

## Aktivne navigacione površine (12 ekrana)

### Core Workbench (6)
1. **Workspace** (`workspace`) — Prekidač *Workflow Type*:
   - **Tabular & Schemas**: 5 koraka (`Setup` → `Review` → `Decisions` → `Output` → `BA Report`). Podržava upload novih, neviđenih fajlova (`.csv`, `.json`, `.sql`, `.xlsx`, `.xml`, `.txt`, `.dump`) i companion metadata fajlova. Bedž sa brojem pending odobrenja stoji na koraku 3. Prag auto-prihvatanja je usklađen na **`0.85`** (uz čuvanje `originalScore` i `previousTargetField`).
   - **Contract Reverse Engineering**: 7-koraka pipeline za `.json`, `.xml`, `.yaml`, `.yml` ugovore (`ContractReverseEngineeringView.tsx`), svetli header, dropdown za presete i handoff u Tabular pipeline.
2. **Catalog** (`catalog`) — Pretraga i ponovna upotreba odobrenih mapiranja uz RRF objašnjenje i fit proveru (`CatalogView.tsx`).
3. **Benchmarks** (`benchmarks`) — Evaluacija profila bodovanja i uticaja korekcija (`BenchmarksView.tsx`).
4. **Governance** (`admin`) — Canonical Console sa segmentisanim tabovima (`AdminView.tsx`), overlay životnim ciklusom i 3-way merge čarobnjakom.
5. **MCP Gateway** (`mcp_gateway`) — Tabovi: *Semantic Catalog & RBAC*, *Connect AI Clients*, *MCP Tool Explorer*, *Eval & Red-Team* (uključujući Gemini vs. Anthropic poređenje), *Audit Log*, YAML export (`McpGatewayStudio.tsx`).
6. **AI & System Settings** (`system`) — Izbor provajdera/modela, status serverskih tajni (bez unosa API ključeva u UI), live connection test, circuit breaker i PII provera (`SystemConfigView.tsx`).

### Architecture Studios (6)
7. **HITL Execution Console** (`hitl_execution`) — Detaljna referenca: [../docs/reference/HITL_BATCH_VALIDATION.md](../docs/reference/HITL_BATCH_VALIDATION.md).
8. **Schema Drift Studio** (`schema_drift`)
9. **Type Coercion Studio** (`type_coercion`)
10. **Entity Resolution** (`entity_resolution`)
11. **Transactional Outbox** (`transactional_outbox`)
12. **Multi-Protocol Studio** (`protocol_translation`)

### Bočni alati
- **Semantra Copilot** (`SemantraCopilot.tsx`) — Plutajući kontekstualni AI asistent (poziva `/api/ai/copilot` uz PII masking i deterministički fallback).
- **Help & Docs** (`HelpModal.tsx`) i **PWA Install** (`PWAInstallButton.tsx`).

---

## Backend API & Bezbednosni model

- **23 HTTP rute** definisane u jednom modulu `server/createApp.ts` (videti [../docs/reference/API_AND_MCP_REFERENCE.md](../docs/reference/API_AND_MCP_REFERENCE.md)).
- **Bezbednost AI ključeva**: čitaju se isključivo iz `process.env` (`GEMINI_API_KEY`, `ANTHROPIC_API_KEY`, `ANTHROPIC_MODEL`). Frontend nikada ne prima niti čuva ključeve.
- **MCP autentifikacija**: HMAC-SHA256 potpisani Bearer tokeni (`SEMANTRA_MCP_SIGNING_SECRET`, ili ephemeral po instanci ako nije podešen). Persona/role se nikada ne uzima iz argumenata LLM alata.
- **Fallback bez pucanja**: kada AI ključ nije podešen ili je prekoračen limit, `/api/ai/*` rute vraćaju deterministički fallback odgovor sa `fallbackUsed: true`.
- **Safe JSON parsing**: `McpGatewayStudio.tsx` proverava `Content-Type` i vraća jasan HTTP status umesto `Unexpected token`.

---

## Poznate granice i sledeći prioriteti

1. **Perzistencija i autentifikacija**: bez DB-a i logovanja, MCP audit logovi, circuit breaker i `/api/knowledge/*` ogledalo su u memoriji servera (resetuju se na restart ili Vercel cold start), a Workspace živi u `localStorage`.
2. **Vercel env podešavanja**: za pune live AI i stabilne MCP tokene na Vercelu treba postaviti `GEMINI_API_KEY` (i po želji `ANTHROPIC_API_KEY`, `SEMANTRA_MCP_SIGNING_SECRET`).
3. **Transform preview vs. runtime**: HITL preview izvršava ugrađena deterministička pravila (prefix, uppercase/lowercase, revenue tiering, ISO datum, trim), ne proizvoljan Python kod.
4. **Automatsko testiranje**: trenutno su aktivni `npm run lint` (`tsc --noEmit`), `npm run build` i ad-hoc `npx tsx` provere; nedostaje formalan E2E/unit test suite za React + Express v2.0.
