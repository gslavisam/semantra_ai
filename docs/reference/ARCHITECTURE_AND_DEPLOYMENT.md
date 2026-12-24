# Architecture & Deployment (Semantra v2.0)

Tehnička referenca za trenutnu arhitekturu i dual-runtime deployment (**AI Studio / Node** i **Vercel Serverless**).

## Pregled arhitekture

```
┌──────────────────────────────────────────────────────────┐
│            React 18 Client (SPA + PWA, Warm Stone)       │
│  - Vite 5 + TypeScript + Tailwind CSS v4                 │
│  - vite-plugin-pwa (NetworkOnly za /api/* i /mcp)        │
│  - localStorage perzistencija (semantra_* ključevi)      │
│  - Lokalni parseri i HITL validator (batchValidator.ts)  │
└────────────────────────────┬─────────────────────────────┘
                             │  HTTP JSON / JSON-RPC 2.0 (/mcp)
        ┌────────────────────┴────────────────────┐
        ▼                                         ▼
┌──────────────────────┐              ┌───────────────────────┐
│  AI Studio / Local   │              │   Vercel Serverless   │
│  server.ts (Port3000)│              │   api/mcp.ts          │
│  + Vite middleware   │              │   + vercel.json       │
│  ili dist/server.cjs │              │   (?__path= rewrites) │
└──────────┬───────────┘              └───────────┬───────────┘
           └──────────────────┬───────────────────┘
                              ▼
               ┌────────────────────────────┐
               │    server/createApp.ts     │
               │  (Express 5, zero Vite)    │
               │  - 23 HTTP / JSON-RPC rute │
               │  - Gemini & Anthropic proxy│
               │  - PII masking & CB        │
               │  - server/mcpGateway.ts    │
               └────────────────────────────┘
```

## Ključni moduli

| Fajl | Uloga |
| --- | --- |
| `server/createApp.ts` | Zajednička Express aplikacija (sve `/api/*` i `/mcp` rute, PII masking, circuit breaker). Nema `vite` zavisnost. |
| `server/mcpGateway.ts` | Governed MCP engine: HMAC tokeni, RBAC matrice, 4 read-only alata, 5 ERP/EPM KPI-jeva, Eval `8/8`, YAML export. |
| `server.ts` | AI Studio / lokalni ulaz: poziva `createApiApp()`, dodaje Vite dev middleware (dev) ili `dist/` static (prod), sluša na portu `3000`. |
| `api/mcp.ts` | Vercel serverless ulaz: poziva `createApiApp()` i vraća JSON `404` za nepoznate API rute. |
| `vercel.json` | Gradi samo frontend (`vite build` → `dist/`) i preusmerava `/mcp`, `/mcp/:path*`, `/api/mcp/:path*`, `/api/ai/:path*`, `/api/knowledge/:path*` i `/api/health` na `/api/mcp?__path=...`. |
| `src/index.css` | Warm Stone paleta (`#ece8e0` canvas, `#f2efe8` topbar, `#f8f6f2` kartice, `#d5cfc4` okviri) + čist beli reset za PDF `@media print`. |

## Environment Variables (samo serverski)

| Varijabla | Obavezno? | Svrha |
| --- | --- | --- |
| `GEMINI_API_KEY` | Opciono | Live Gemini pozivi (`gemini-4-hydrogen`); bez nje radi deterministički fallback |
| `ANTHROPIC_API_KEY` | Opciono | Live Anthropic Claude pozivi (Messages API v1) |
| `ANTHROPIC_MODEL` | Opciono | Overrides default Anthropic modela (`claude-sonnet-4-5`) |
| `SEMANTRA_MCP_SIGNING_SECRET` | Preporučeno na Vercelu | Stabilan HMAC-SHA256 ključ za MCP tokene između serverless instanci |

> API ključevi se nikada ne unose kroz UI, ne šalju klijentu i ne čuvaju u `localStorage`.

## Specifičnosti Vercel Serverless okruženja

- `vercel.json` koristi eksplicitne prefiks rewrites sa `?__path=` parametrom; `createApp.ts` automatski vraća originalni `req.url` pre rutiranja (čuvajući query parametre kao što je `?inline=1`).
- **In-memory stanje** (circuit breaker brojači, MCP audit log, `/api/knowledge/*` ogledalo) je po serverless instanci i resetuje se pri cold start-u.
- `vite.config.ts` već ima `navigateFallbackDenylist: [/^\/api\//, /^\/mcp/]` i `NetworkOnly` pravilo, tako da PWA service worker nikada ne kešira API/MCP odgovore.

## Skripte

```bash
npm run dev        # Express + Vite na http://localhost:3000
npm run build      # vite build + esbuild server.ts -> dist/server.cjs
npm start          # produkcioni Node server (dist/server.cjs)
npm run lint       # tsc --noEmit --noUnusedLocals false --noUnusedParameters false
npm run typecheck  # strogi tsc --noEmit
```
