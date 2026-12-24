# API & MCP Gateway Reference (Semantra v2.0)

Kompletan pregled svih **23 rute** koje izlaže `server/createApp.ts` (identično na AI Studio `server.ts` i Vercel `api/mcp.ts`).

## 1. System & Health

| Metoda | Ruta | Opis |
| --- | --- | --- |
| `GET` | `/api/health` | Status servera, prisustvo serverskih tajni (samo boolean!) i metrike circuit breaker-a |

## 2. Bounded AI, PII Masking & Circuit Breaker

| Metoda | Ruta | Opis |
| --- | --- | --- |
| `POST` | `/api/ai/test-connection` | Live provera konekcije za `gemini` ili `anthropic` |
| `GET` | `/api/ai/circuit-breaker/status` | Trenutno stanje (`CLOSED` / `OPEN` / `HALF_OPEN`) i brojači |
| `POST` | `/api/ai/circuit-breaker/reset` | Ručni reset circuit breaker-a |
| `POST` | `/api/ai/circuit-breaker/trip` | Testno otvaranje circuit breaker-a |
| `POST` | `/api/ai/pii-mask` | Test/inspekcija serverskog maskiranja PII tokena (email, IBAN, kartice, PIB, telefon, IP) |
| `POST` | `/api/ai/analyze-companion` | Semantička analiza companion metadata fajla (sa PII masking + determinističkim fallback-om) |
| `POST` | `/api/ai/enhance-mappings` | AI predlozi dopune mapiranja nad aktivnim poljima (sa fallback-om) |
| `POST` | `/api/ai/enrich-metadata` | Auto-enrichment za Canonical i Knowledge zapise |
| `POST` | `/api/ai/copilot` | Kontekstualni `SemantraCopilot` odgovor na jeziku korisnika |

## 3. Knowledge Mirror

| Metoda | Ruta | Opis |
| --- | --- | --- |
| `GET` | `/api/knowledge/canonical-concepts` | In-memory ogledalo kanonskih pojmova sinhronizovano preko `/api/mcp/sync` |
| `GET` | `/api/knowledge/concepts` | In-memory ogledalo knowledge pojmova |

## 4. Governed MCP Management API (`/api/mcp/*`)

| Metoda | Ruta | Opis |
| --- | --- | --- |
| `POST` | `/api/mcp/session` | Izdaje HMAC-SHA256 Bearer token za rolu (`finance_manager`, `analyst`, `restricted_user`) |
| `GET` | `/api/mcp/overview` | Vraća persone, KPI definicije, sinhronizovana mapiranja i audit log (filtrirano po token roli) |
| `POST` | `/api/mcp/sync` | Sinhronizuje odobrene artefakte iz Workspace/Catalog u MCP gateway (neodobreni su isključeni) |
| `GET` | `/api/mcp/audit` | Lista audit događaja MCP poziva |
| `POST` | `/api/mcp/eval/run` | Pokreće deterministički Eval & Red-Team paket (`8/8` scenarija) |
| `GET` | `/api/mcp/export/yaml` | Izvozi `semantic_catalog.yaml` (`?inline=1` za preview u browseru) |
| `POST` | `/api/mcp/eval/nl-probe` | Natural-language zahtev → AI izbor alata → izvršenje kroz serverski RBAC |
| `POST` | `/api/mcp/eval/compare` | Uporedni eval: Gemini vs. Anthropic nad istim MCP test slučajevima |

## 5. Streamable HTTP / JSON-RPC 2.0 Endpoint (`/mcp`)

| Metoda | Ruta | Opis |
| --- | --- | --- |
| `GET` | `/mcp` | Metadata o MCP serveru (`serverInfo`, broj alata i KPI-jeva) |
| `DELETE` | `/mcp` | Zatvaranje sesije (`Mcp-Session-Id`) |
| `POST` | `/mcp` | JSON-RPC 2.0: `initialize`, `ping`, `notifications/initialized`, `tools/list`, `tools/call`, `resources/list`, `resources/read` |

### RBAC & Bezbednosni ugovor
- Svi operativni MCP pozivi zahtevaju `Authorization: Bearer <token>`.
- Rola se čita isključivo iz verifikovanog HMAC tokena; pokušaj prosleđivanja `role` ili sirovog SQL-a kroz argumente alata biva odbijen (`DENIED`) i zabeležen u audit logu.
- Tri ugrađene persone:
  - **`finance_manager`**: pun pristup dozvoljenim finansijskim KPI-jevima i ograničenim cost center-ima.
  - **`analyst`**: agregirani pregled bez ograničenih cost center-a; osetljiva polja maskirana (`MASKED`).
  - **`restricted_user`**: minimalni javni pregled kataloga; osetljivi KPI-jevi odbijeni (`DENIED`).

### Bezbedno parsiranje na frontendu
`src/components/McpGatewayStudio.tsx` koristi `parseJsonSafe()` helper koji proverava `Content-Type` pre `JSON.parse()` — u slučaju proxy/404/HTML odgovora korisnik vidi jasan HTTP status umesto `Unexpected token`.
