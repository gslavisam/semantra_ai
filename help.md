# Uputstvo za Semantra v2.0 radnu površinu (Help Guide)

Ovaj dokument je ažurirani vodič za **Semantra v2.0 Enterprise Semantic Integration Workbench** — web aplikaciju u **React 18 / TypeScript** okruženju sa jedinstvenim Express backendom za **AI Studio (`server.ts`)** i **Vercel (`api/mcp.ts` + `vercel.json`)**.

> **Napomena o dokumentaciji:** Arhivirani v1 Python/FastAPI/Streamlit dokumenti nalaze se u `project_docs/archive_v1/` i `docs/archive_v1/` i nisu merodavni za v2.0.

---

## 1. Pregled i brzi početak (Overview & Quick Start)

Semantra povezuje heterogene izvore podataka (SAP ERP, Workday, Salesforce, Oracle, eksterni CSV/JSON/Excel/DDL fajlovi) sa kanonskim poslovnim modelima — po principu **deterministic-first, bounded AI second**.

**Navigacija u levom bočnom meniju (12 ekrana):**
- **Core Workbench (6):** `Workspace`, `Catalog`, `Benchmarks`, `Governance`, `MCP Gateway`, `AI & System Settings`
- **Architecture Studios (6):** `HITL Execution Console`, `Schema Drift Studio`, `Type Coercion Studio`, `Entity Resolution`, `Transactional Outbox`, `Multi-Protocol Studio`

---

## 2. Prijava, uloge i kontrola pristupa (Auth & RBAC)

- **Prijavljivanje:** Pristup aplikaciji je zaštićen korisničkim imenom i lozinkom (server-side `scrypt` heširanje + HMAC token sesije). Token aplikacije stoji isključivo u memoriji pregledača i šalje se kroz zaglavlje **`X-Semantra-Auth: Bearer <token>`**.
- **Prvi admin:** Ako env promenljive nisu podešene, pri prvom pokretanju pojavljuje se jednokratna forma za kreiranje početnog administratora (`POST /api/auth/setup`), koja se zaključava čim se admin inicira.
- **4 uloge aplikacije i podrazumevani pristup:**
  - `admin` — svih 12 ekrana, `Governance → Users & Roles`, reset/trip Circuit Breaker-a, sve MCP persone.
  - `steward` — `Workspace`, `Catalog`, `Benchmarks`, `Governance` (bez `Users & Roles`), `MCP Gateway`, `HITL Execution Console`, sve MCP persone.
  - `analyst` — `Workspace`, `Catalog`, `Benchmarks`, `MCP Gateway`, `HITL Execution Console`; MCP samo `analyst` i `restricted_user`.
  - `viewer` — read-only pristup za `Workspace`, `Catalog`, `MCP Gateway`; MCP samo `restricted_user`.
- **Podešavanje vidljivosti:** Kao `admin`, otvori **Governance → Users & Roles** za izmenu matrice ekrana, dozvoljenih MCP persona, upravljanje demo nalozima i brzi **Preview as: Steward / Analyst / Viewer**.
- **Trajnost naloga:** Nalozi kreirani u UI žive u memoriji servera. Za trajne naloge na AI Studiju i Vercelu definiši **`SEMANTRA_ADMIN_PASSWORD`** (opciono `SEMANTRA_ADMIN_USERNAME`) i **`SEMANTRA_DEMO_USERS`** (JSON niz) u Secrets / Vercel Environment Variables.

---

## 3. Workspace radni tok mapiranja (Koraci 1–6)

1. **Setup & Ingestion:** Izbor ugrađenog scenarija ili upload eksternih fajlova (`CSV`, `JSON`, `XML`, `Excel`, `DDL`) uz opcione companion specifikacije (data dictionary). Podržan je i **Reverse Engineering (WF-13)** režim za ugovore integracije.
2. **Candidates Review:** Pregled determinističkih multi-signalnih predloga mapiranja, preklapanja i konfidencije.
3. **Decision Log:** Prihvatanje, odbijanje ili ručna korekcija mapiranja sa audit tragom.
4. **Output Code & Tests:** Generisanje koda (`PySpark`, `dbt SQL`, `Python/Pandas`, `TypeScript`) i test asercija.
5. **BA Report:** Izvršni izveštaj za poslovne analitičare.
6. **HITL Execution:** Direktna veza ka dry-run i exception gate konzoli.

---

## 4. HITL Execution Console & Destination Preview (WF-15)

Deterministička sigurnosna brana pre upisa u produkciju:
1. **Ingest & Dry-Run:** Simulacija batch-a u memoriji bez mutacija na destinaciji.
2. **Destination Preview:** Prebacivanje prikaza između **`Destination`**, **`Source → Dest`** i **`Source`**, pregled primenjenih transformacija (npr. prefiks, tiering, ISO datum, trim), traka aktivnih mapiranja (označava zamenjene kolone), filter **`Clean`**, isticanje grešaka/upozorenja po ćeliji i dugme **`Inspect`** za detalje reda.
3. **Human Review & DLQ:** Inline korekcija vrednosti, **Apply to All Similar** za ponovljene alijase i slanje blokiranih redova u karantin (**DLQ**).
4. **Verified Commit & Audit:** Digitalni potpis i izvoz JSON revizorskog izveštaja.

---

## 5. Governed MCP Gateway (`/mcp`)

- **Protokol:** Streamable HTTP / JSON-RPC 2.0 na ruti **`POST /mcp`** (`initialize`, `tools/list`, `tools/call`, `resources/list`, `resources/read`).
- **Odvojena autentifikacija:** Koristi **`Authorization: Bearer <smcp-session-token>`**, nezavisno od `X-Semantra-Auth` headera, tako da eksterni klijenti (Claude Desktop, Cursor, VS Code, Python, `curl`) rade bez sudara.
- **MCP persone vezane za rolu aplikacije:** `finance_manager`, `analyst` i `restricted_user` — server odbija (`403`) svaku personu koju rola korisnika ne dozvoljava.
- **Mogućnosti studija:** Sinhronizacija samo odobrenih mapiranja, izvoz **`semantic_catalog.yaml`**, **Eval & Red-Team** paket i uporedni **Gemini vs. Anthropic** eval.

---

## 6. Governance, Catalog & Users & Roles

Centralna konzola sa karticama: **Canonical**, **Knowledge**, **Overlays & Runtime**, **Stewardship** (grane i 3-Way Merge), **Audit Trail**, **Import & AI Studio** i (samo za `admin`) **Users & Roles**.

---

## 7. Import & AI Enrichment Studio

Grupni uvoz kanonskih i knowledge pojmova uz AI dopunu opisa, alijasa, tipova, PII/GDPR oznaka i interaktivnu mrežu za pregled pre snimanja.

---

## 8. Benchmarks & Learning Curves

Evaluacija preciznosti, odziva i F1 skora kroz test skupove, poređenje profila bodovanja, Golden Master audit i praćenje uticaja ljudskih korekcija.

---

## 9. Bounded AI & Server API referenca

AI pozivi idu isključivo preko servera (ključevi `GEMINI_API_KEY` i `ANTHROPIC_API_KEY` ostaju u server Secrets) uz **PII maskiranje** i **Circuit Breaker** fallback na deterministička pravila. Podržani modeli: **Gemini 4 Hydrogen** i **Anthropic Claude**.

Stvarne rute (`server/createApp.ts`):
- **Public:** `GET /api/health`, `GET /api/auth/status`, `POST /api/auth/setup`, `POST /api/auth/login`, `POST /api/auth/logout`
- **Auth (`X-Semantra-Auth`):** `GET /api/auth/me`, `GET /api/auth/policy`, `POST /api/ai/copilot`, `POST /api/ai/analyze-companion`, `POST /api/ai/enhance-mappings`, `POST /api/ai/enrich-metadata`, `POST /api/ai/test-connection`, `POST /api/ai/pii-mask`, `GET /api/ai/circuit-breaker/status`, `GET /api/knowledge/*`, `POST /api/mcp/session|sync|eval/*`, `GET /api/mcp/overview|audit|export/yaml`
- **Admin-only (`403` za ostale):** `PUT /api/auth/policy`, `GET|POST /api/auth/users`, `DELETE /api/auth/users/:username`, `POST /api/auth/preview-role`, `POST /api/ai/circuit-breaker/reset|trip`
- **MCP (`Authorization: Bearer <smcp>`):** `GET|POST|DELETE /mcp`

---

## 10. Mapping Signals & Scoring referenca

Heuristički skor u opsegu `0.00–1.00` za rangiranje i prioritizaciju pregleda (detaljne težine i profili su u interaktivnom **Help (?)** modalu).

---

## 11. Canonical, Knowledge & Overlay model

Hijerarhija autoriteta: **Canonical Glossary** (najviši autoritet) → **Knowledge Runtime** → **Overlays** (nedestruktivne korekcije pre promocije).

---

## 12. Architecture Studios (P0–P2 Labs)

Interaktivni studiji za napredne obrasce integracije: **Schema Drift Studio**, **Type Coercion Studio**, **Entity Resolution**, **Transactional Outbox** i **Multi-Protocol Studio** (`GraphQL AST ⇄ gRPC FieldMask`).

---

## 13. Bezbednosni blueprinti i Data Contracts (ODC / GitOps)

Pored kontrola koje su **već aktivne na serveru** (Auth/RBAC, MCP Bearer HMAC, PII maskiranje, Circuit Breaker), aplikacija sadrži referentne blueprint prikaze za mTLS/ABAC/HSM i Open Data Contracts (ODC) GitOps integraciju.

---

## 14. Indeks tokova rada (WF-01 – WF-15)

Detaljna tabela svih tokova (`WF-01`–`WF-15`) i njihovo mapiranje na ekrane u levom meniju dostupna je u interaktivnom **Help (?)** modalu.

---

## 15. Deployment (AI Studio & Vercel) i v1 arhiva

- **AI Studio / lokalno:** `server.ts` pokreće `createApiApp()` iz `server/createApp.ts` uz Vite middleware na portu `3000`.
- **Vercel:** `api/mcp.ts` koristi isti `createApiApp()`, a `vercel.json` prosleđuje `/mcp`, `/api/auth/*`, `/api/mcp/*`, `/api/ai/*`, `/api/knowledge/*` i `/api/health`.
- **Baza i trajnost:** Lokalni SQLite fajl **ne** preživljava na Vercelu (read-only/privremeni `/tmp`). Za trajnu bazu na oba okruženja koristi **Turso (libSQL)**, **PostgreSQL (Neon/Supabase/Cloud SQL)** ili **Firebase Firestore**.
- **Legacy v1:** Stariji Python/FastAPI/Streamlit dokumenti su premešteni u `project_docs/archive_v1/` i `docs/archive_v1/`.
