# Semantra Epics (v2.0 Backlog Map)

Pregled epika grupisan po statusu za **Semantra v2.0 Workbench**. Za detaljnu hronologiju vidi `completed_slices.md`, a za trenutne granice `current_state.md`.

## Završeni v2.0 epici

| Epic | Naziv | Status | Ključni fajlovi |
| --- | --- | --- | --- |
| **V2-E1** | Core Tabular Pipeline (Setup → Review → Decisions → Output → BA Report) | Isporučeno | `WorkspaceSetup.tsx`, `WorkspaceReview.tsx`, `WorkspaceDecisions.tsx`, `WorkspaceOutput.tsx`, `WorkspaceBAReport.tsx` |
| **V2-E2** | Contract Reverse Engineering (7 koraka, JSON/XML/YAML) | Isporučeno | `ContractReverseEngineeringView.tsx` |
| **V2-E3** | Governed MCP Gateway & Eval Studio (`/mcp`, RBAC, Connect Clients, YAML) | Isporučeno | `McpGatewayStudio.tsx`, `server/mcpGateway.ts` |
| **V2-E4** | HITL Batch Validation & Destination Preview (CSV/JSON, 720-row sim, DLQ) | Isporučeno | `HumanInTheLoopExecutionConsole.tsx`, `src/utils/batchValidator.ts` |
| **V2-E5** | Architecture Studios Sandbox (Drift, Coercion, MDM, Outbox, Multi-Protocol) | Isporučeno (simulacija) | `SchemaDriftStudio.tsx`, `JsonSchemaCoercionStudio.tsx`, `EntityResolutionStudio.tsx`, `TransactionalOutboxStudio.tsx`, `MultiProtocolTranslationStudio.tsx` |
| **V2-E6** | Multi-Provider AI Proxy, PII Masking & Circuit Breaker (Gemini + Anthropic) | Isporučeno | `server/createApp.ts`, `SystemConfigView.tsx`, `SemantraCopilot.tsx` |
| **V2-E7** | UI/UX v2.0 Polish & Warm Stone Theme | Isporučeno | `src/index.css`, `Sidebar.tsx`, `AdminView.tsx`, `App.tsx` |
| **V2-E8** | Dual Runtime Parity (AI Studio + Vercel Serverless) | Isporučeno | `server/createApp.ts`, `server.ts`, `api/mcp.ts`, `vercel.json` |

## Aktivni i planirani v2.0 epici

| Epic | Naziv | Status | Opis |
| --- | --- | --- | --- |
| **V2-E9** | Vercel Live Verification & External File Pilot | Spreman za izvršenje | Env varijable na Vercelu, test sa realnim neviđenim fajlovima i spoljnim MCP klijentom |
| **V2-E10** | Persistent Storage & User Authentication | Planirano | Zamena `localStorage`/in-memory stanja pravom bazom i autentifikacijom |
| **V2-E11** | Advanced HITL Transform & Bulk Repair | Planirano | EU/US decimal parsing, custom pravila validacije, grupne popravke redova |
| **V2-E12** | Automated Test Suite & CI Parity | Planirano | Vitest unit testovi za validator i MCP RBAC, API route smoke check |
| **V2-E13** | Live ERP/EPM Connectors & Real Code Execution | Dugoročno | Pravi izvori iza MCP alata, dbt paket export, sandbox izvršenje koda |

## Arhivirani v1 epici (Python / FastAPI / Streamlit)

Epici 1–16 iz perioda maj–jun 2026 (SQLite persistence, Streamlit UI, `semantra_agent` LangChain/LangGraph SDK) odnose se na prethodnu arhitekturu i zamenjeni su v2.0 epikom V2-E1 do V2-E8. Njihova istorija ostaje sačuvana u `completed_slices.md` (sekcija *Legacy v1 Archive*).