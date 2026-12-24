# Semantra Plan (v2.0 Forward Roadmap)

Ovaj dokument sadrži samo naredne prioritete. Za trenutno stanje koristi `current_state.md`, a za istoriju isporuke `completed_slices.md`.

## Prioritetni redosled rada

### 1. Vercel stabilizacija i pilot nad neviđenim eksternim fajlovima
Cilj: potvrditi ceo *end-to-end* tok u produkcionom okruženju (Vercel + AI Studio) sa stvarnim, nepredefinisanim podacima.

- Konfigurisati Vercel *Environment Variables* (`SEMANTRA_MCP_SIGNING_SECRET`, `GEMINI_API_KEY`, opciono `ANTHROPIC_API_KEY` / `ANTHROPIC_MODEL`).
- Proći realan pilot sa eksternim CSV/XLSX/SQL/JSON fajlovima i companion metadata dokumentima kroz `Setup → Review → Decisions → Output → BA Report → HITL`.
- Proveriti povezivanje spoljnog MCP klijenta (Claude Desktop / Cursor / curl) na Vercel `/mcp` endpoint.

### 2. Perzistencija i autentifikacija (DB + Auth Wave)
Cilj: prebaciti korisničke i upravljačke artefakte iz `localStorage` i memorije u trajno skladište.

- Izabrati i povezati trajnu bazu (npr. Firestore ili hosted Postgres/Cloud SQL) za mapping setove, katalog, governance overlay-e, benchmarke i MCP audit logove.
- Uvesti korisničke naloge i povezati stvarne identitete sa MCP rolama (`finance_manager`, `analyst`, `restricted_user`) umesto demo persona preklopnika.
- Zadržati jasan ugovor za ono što ostaje lokalno u browseru (UI preferencije, filteri, privremeni dry-run).

### 3. Proširenje HITL validacije i transformacionog preview-a
Cilj: učiniti validaciju i pregled destinacije još korisnijim za kompleksne ERP/CRM migracije.

- Proširiti deterministička pravila u `src/utils/batchValidator.ts` (formatiranje datuma po lokalima, decimalni separatori `EU/US`, custom regex pravila po koloni, foreign-key referencijalne provere).
- Dodati batch *bulk fix* akcije (npr. „Primeni uppercase na sve neispravne kodove zemlje“, „Popuni prazan ključ prefiksom“).
- Povezati *Type Coercion Studio* pravila direktno sa HITL validatorom.

### 4. Operativno testiranje i regresiona mreža
Cilj: sprečiti tihi drift između AI Studio i Vercel runtime-a.

- Uvesti unit testove (Vitest) za `batchValidator.ts` (CSV parser, transformacije, 720-row generator, KPI zbir) i `server/mcpGateway.ts` (RBAC, masking, Eval suite).
- Dodati smoke proveru svih ruta iz `server/createApp.ts` i Vercel rewrite provere u CI.
- Zadržati disciplinu sinhronizacije dokumentacije sa stvarnim kodom (naročito `current_state.md` i `docs/reference/*`).

### 5. Realni konektori i produkciono izvršenje (Long-term)
Cilj: prelazak sa pilot workbench-a ka live enterprise integracijama tek nakon stabilizacije faza 1–4.

- Read-only konektori za realne ERP/EPM izvore (umesto ugrađenih SAP/Workday/OneStream snapshot-a u MCP Gateway-u).
- Opcioni sandboxed execution worker za generisani Python/PySpark/dbt kod.
- Izvoz punog dbt paketa (`models/`, `schema.yml`, `sources.yml`).
