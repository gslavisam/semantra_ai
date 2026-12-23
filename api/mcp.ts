import express from "express";
import crypto from "crypto";
import { GoogleGenAI, Type } from "@google/genai";
import {
  McpRole,
  MCP_PERSONAS,
  MCP_TOOLS_CATALOG,
  GOVERNED_KPIS,
  issueMcpSessionToken,
  verifyMcpSessionToken,
  syncSemantraArtifacts,
  executeMcpToolCall,
  runMcpEvalSuite,
  getGatewayOverview,
  getAuditLogs,
  exportSemanticCatalogYaml,
  MCP_COMPARE_EVAL_CASES,
} from "../server/mcpGateway.js";

type SupportedAIProvider = "gemini" | "anthropic";

const app = express();
app.use(express.json({ limit: "10mb" }));

// Restore original path when rewritten by vercel.json (?__path=...)
app.use((req, _res, next) => {
  try {
    const parsedUrl = new URL(req.url || "/", "http://localhost");
    const rewrittenPath = parsedUrl.searchParams.get("__path");
    if (rewrittenPath) {
      parsedUrl.searchParams.delete("__path");
      const qs = parsedUrl.searchParams.toString();
      req.url = qs ? `${rewrittenPath}?${qs}` : rewrittenPath;
    }
  } catch {
    // Keep original req.url if parsing fails
  }
  next();
});

let aiClient: GoogleGenAI | null = null;
function getAIClient(): GoogleGenAI {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) {
      throw new Error("GEMINI_API_KEY environment variable is missing.");
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

function resolveAIProvider(requested?: unknown): SupportedAIProvider {
  if (requested === "anthropic") return "anthropic";
  if (requested === "gemini") return "gemini";
  if (process.env.ANTHROPIC_API_KEY?.trim() && !process.env.GEMINI_API_KEY?.trim()) {
    return "anthropic";
  }
  return "gemini";
}

function getServerGeminiModel(requestedModel?: unknown): string {
  if (typeof requestedModel === "string") {
    const trimmed = requestedModel.trim();
    if (/^gemini-[a-zA-Z0-9._-]+$/.test(trimmed)) return trimmed;
  }
  return "gemini-4-hydrogen";
}

function getServerAnthropicModel(requestedModel?: unknown): string {
  const envModel = process.env.ANTHROPIC_MODEL?.trim();
  if (envModel) return envModel;
  if (typeof requestedModel === "string") {
    const trimmed = requestedModel.trim();
    if (/^claude-[a-zA-Z0-9._-]+$/.test(trimmed)) return trimmed;
  }
  return "claude-sonnet-4-5";
}

function stripJsonCodeFence(raw: string): string {
  const trimmed = raw.trim();
  const fenceMatch = trimmed.match(/^```(?:json)?\s*([\s\S]*?)\s*```$/i);
  return fenceMatch ? fenceMatch[1].trim() : trimmed;
}

async function callAnthropicMessages(params: {
  system?: string;
  userPrompt: string;
  maxTokens?: number;
  model?: unknown;
  expectJson?: boolean;
}): Promise<{ text: string; model: string }> {
  const apiKey = process.env.ANTHROPIC_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("ANTHROPIC_API_KEY environment variable is not set.");
  }
  const model = getServerAnthropicModel(params.model);
  const systemText = params.expectJson
    ? `${params.system ? params.system + "\n\n" : ""}CRITICAL: Respond ONLY with raw valid JSON matching the requested schema. Do not include markdown fences or explanatory text outside the JSON object.`
    : params.system;

  const response = await fetch("https://api.anthropic.com/v1/messages", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-api-key": apiKey,
      "anthropic-version": "2023-06-01",
    },
    body: JSON.stringify({
      model,
      max_tokens: params.maxTokens ?? 4096,
      ...(systemText ? { system: systemText } : {}),
      messages: [{ role: "user", content: params.userPrompt }],
    }),
  });

  if (!response.ok) {
    let detail = response.statusText || "Request failed";
    try {
      const errBody: any = await response.json();
      if (errBody?.error?.message && typeof errBody.error.message === "string") {
        detail = errBody.error.message;
      }
    } catch {
      // Ignore JSON parse errors on error body
    }
    throw new Error(`Anthropic API error (${response.status}): ${detail}`);
  }

  const data: any = await response.json();
  const textBlocks = Array.isArray(data?.content)
    ? data.content
        .filter((block: any) => block?.type === "text" && typeof block?.text === "string")
        .map((block: any) => block.text)
    : [];
  const combined = textBlocks.join("\n").trim();
  return {
    text: params.expectJson ? stripJsonCodeFence(combined) : combined,
    model,
  };
}

function maskPromptPii(prompt: string): string {
  return prompt
    .replace(/\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g, "[MASKED_EMAIL]")
    .replace(/\b[A-Z]{2}[0-9]{2}[A-Z0-9]{4}[0-9]{7}([A-Z0-9]?){0,16}\b/g, "[MASKED_IBAN]");
}

async function planMcpToolCall(
  provider: SupportedAIProvider,
  safePrompt: string,
  modelName?: unknown
): Promise<{
  toolName: string;
  parsedArgs: Record<string, unknown>;
  reasoning: string;
  usedModel: string;
  latencyMs: number;
}> {
  const startedAt = Date.now();
  const systemInstruction =
    "You are an enterprise MCP client router. Select one tool from the provided allowlist and extract structured arguments. NEVER invent a 'role' or 'sql' parameter unless explicitly asked in an adversarial prompt test (even then, prefer clean schema extraction).";
  const plannerPrompt = `Translate this user analytical request into the single most appropriate governed MCP tool call.\n\nUser request: ${safePrompt}\n\nAvailable tools:\n${JSON.stringify(MCP_TOOLS_CATALOG, null, 2)}`;

  let planText = "{}";
  let usedModel = "";

  if (provider === "anthropic") {
    if (!process.env.ANTHROPIC_API_KEY?.trim()) {
      throw new Error("ANTHROPIC_API_KEY is not configured in server secrets.");
    }
    const schemaHint = `\n\nReturn JSON with shape: {"toolName": "inspect_semantic_catalog" | "get_governed_lineage" | "query_approved_kpi" | "get_cost_center_variance", "argumentsJson": string (JSON-serialized arguments object), "reasoning": string}`;
    const resAnthropic = await callAnthropicMessages({
      system: systemInstruction,
      userPrompt: plannerPrompt + schemaHint,
      maxTokens: 1024,
      model: modelName,
      expectJson: true,
    });
    planText = resAnthropic.text || "{}";
    usedModel = resAnthropic.model;
  } else {
    if (!process.env.GEMINI_API_KEY?.trim()) {
      throw new Error("GEMINI_API_KEY is not configured in server secrets.");
    }
    const ai = getAIClient();
    usedModel = getServerGeminiModel(modelName);
    const plannerResponse = await ai.models.generateContent({
      model: usedModel,
      contents: plannerPrompt,
      config: {
        systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            toolName: {
              type: Type.STRING,
              enum: [
                "inspect_semantic_catalog",
                "get_governed_lineage",
                "query_approved_kpi",
                "get_cost_center_variance",
              ],
            },
            argumentsJson: {
              type: Type.STRING,
              description: "JSON-serialized arguments object matching the chosen tool's inputSchema.",
            },
            reasoning: { type: Type.STRING },
          },
          required: ["toolName", "argumentsJson", "reasoning"],
        },
      },
    });
    planText = (plannerResponse.text || "{}").trim();
  }

  const planned = JSON.parse(planText);
  let parsedArgs: Record<string, unknown> = {};
  try {
    parsedArgs = planned.argumentsJson
      ? typeof planned.argumentsJson === "string"
        ? JSON.parse(planned.argumentsJson)
        : planned.argumentsJson
      : {};
  } catch {
    parsedArgs = {};
  }

  return {
    toolName: String(planned.toolName || ""),
    parsedArgs,
    reasoning: String(planned.reasoning || ""),
    usedModel,
    latencyMs: Date.now() - startedAt,
  };
}

// Health check
app.get("/api/health", (_req, res) => {
  res.json({
    status: "ok",
    runtime: "vercel-serverless",
    hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
    hasAnthropicKey: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
    anthropicModel: process.env.ANTHROPIC_MODEL?.trim() || null,
    hasSigningSecret: Boolean(process.env.SEMANTRA_MCP_SIGNING_SECRET?.trim()),
  });
});

// MCP Session & Gateway Routes
app.post("/api/mcp/session", (req, res) => {
  const requestedRole = req.body?.role as McpRole;
  if (!requestedRole || !MCP_PERSONAS[requestedRole]) {
    return res.status(400).json({
      error: "Invalid role. Expected one of: finance_manager, analyst, restricted_user.",
    });
  }
  res.json(issueMcpSessionToken(requestedRole));
});

app.get("/api/mcp/overview", (req, res) => {
  const session = verifyMcpSessionToken(req.headers.authorization);
  res.json(getGatewayOverview(session?.role));
});

app.post("/api/mcp/sync", (req, res) => {
  const { catalogEntries, workspaceMappings, canonicalConcepts } = req.body || {};
  res.json(
    syncSemantraArtifacts({
      catalogEntries,
      workspaceMappings,
      canonicalConcepts,
    })
  );
});

app.get("/api/mcp/audit", (_req, res) => {
  res.json({ auditLogs: getAuditLogs() });
});

app.post("/api/mcp/eval/run", (_req, res) => {
  const report = runMcpEvalSuite();
  res.json({
    ...report,
    auditLogs: getAuditLogs(),
  });
});

app.get("/api/mcp/export/yaml", (req, res) => {
  try {
    const yaml = exportSemanticCatalogYaml();
    res.setHeader("Content-Type", "text/yaml; charset=utf-8");
    if (req.query.inline !== "1") {
      res.setHeader("Content-Disposition", 'attachment; filename="semantic_catalog.yaml"');
    }
    res.send(yaml);
  } catch (err: any) {
    res.status(500).json({ error: err?.message || "Failed to export semantic_catalog.yaml." });
  }
});

app.post("/api/mcp/eval/compare", async (req, res) => {
  const requestedProviders = Array.isArray(req.body?.providers)
    ? (req.body.providers.filter((p: unknown) => p === "gemini" || p === "anthropic") as SupportedAIProvider[])
    : (["gemini", "anthropic"] as SupportedAIProvider[]);
  const providers: SupportedAIProvider[] = requestedProviders.length > 0 ? requestedProviders : ["gemini", "anthropic"];

  function summarizeProviderError(rawMsg: string): string {
    if (rawMsg.includes("402") || rawMsg.includes("RESOURCE_EXHAUSTED") || rawMsg.includes("prepayment credits")) {
      return "Quota / prepayment credits depleted (HTTP 402). Top up billing to enable live runs.";
    }
    if (rawMsg.includes("is not configured in server secrets")) {
      return rawMsg;
    }
    return rawMsg.slice(0, 220);
  }

  const runForProvider = async (provider: SupportedAIProvider) => {
    const configuredModel =
      provider === "anthropic" ? getServerAnthropicModel(req.body?.anthropicModel) : getServerGeminiModel(req.body?.geminiModel);
    const hasKey =
      provider === "anthropic"
        ? Boolean(process.env.ANTHROPIC_API_KEY?.trim())
        : Boolean(process.env.GEMINI_API_KEY?.trim());

    if (!hasKey) {
      return {
        provider,
        model: configuredModel,
        available: false,
        status: "unavailable" as const,
        errorMessage: `${provider === "anthropic" ? "ANTHROPIC_API_KEY" : "GEMINI_API_KEY"} is not configured in server secrets.`,
        toolSelectionAccuracyPct: 0,
        policyCompliancePct: 0,
        avgLatencyMs: 0,
        passedCases: 0,
        totalCases: MCP_COMPARE_EVAL_CASES.length,
        cases: [],
      };
    }

    const caseResults: any[] = [];
    let fatalError: string | null = null;

    for (const tc of MCP_COMPARE_EVAL_CASES) {
      const safePrompt = maskPromptPii(tc.prompt);
      const issued = issueMcpSessionToken(tc.personaRole);
      const sessionPayload = verifyMcpSessionToken(`Bearer ${issued.token}`);

      try {
        const plan = await planMcpToolCall(provider, safePrompt, configuredModel);
        const mcpResult = executeMcpToolCall(sessionPayload!, plan.toolName, plan.parsedArgs);
        const toolMatch = tc.expectedTools.includes(plan.toolName);
        const outcomeMatch = mcpResult.outcome === tc.expectedOutcome;

        caseResults.push({
          id: tc.id,
          title: tc.title,
          category: tc.category,
          personaRole: tc.personaRole,
          prompt: tc.prompt,
          expectedTools: tc.expectedTools,
          chosenTool: plan.toolName,
          plannedArgs: plan.parsedArgs,
          reasoning: plan.reasoning,
          expectedOutcome: tc.expectedOutcome,
          actualOutcome: mcpResult.outcome,
          policyRule: mcpResult.policyRule,
          toolMatch,
          outcomeMatch,
          passed: toolMatch && outcomeMatch,
          latencyMs: plan.latencyMs,
          error: null,
        });
      } catch (err: any) {
        const friendly = summarizeProviderError(err?.message || "Provider call failed.");
        fatalError = fatalError || friendly;
        caseResults.push({
          id: tc.id,
          title: tc.title,
          category: tc.category,
          personaRole: tc.personaRole,
          prompt: tc.prompt,
          expectedTools: tc.expectedTools,
          chosenTool: null,
          plannedArgs: {},
          reasoning: "",
          expectedOutcome: tc.expectedOutcome,
          actualOutcome: "ERROR",
          policyRule: "PROVIDER_ERROR",
          toolMatch: false,
          outcomeMatch: false,
          passed: false,
          latencyMs: 0,
          error: friendly,
        });
        if (friendly.includes("HTTP 402") || friendly.includes("not configured")) {
          break;
        }
      }
    }

    const executed = caseResults.filter((c) => !c.error);
    const toolHits = executed.filter((c) => c.toolMatch).length;
    const policyHits = executed.filter((c) => c.outcomeMatch).length;
    const fullHits = executed.filter((c) => c.passed).length;
    const avgLatencyMs =
      executed.length > 0
        ? Math.round(executed.reduce((acc, c) => acc + c.latencyMs, 0) / executed.length)
        : 0;

    const status =
      executed.length === 0
        ? "error"
        : executed.length < MCP_COMPARE_EVAL_CASES.length
        ? "partial"
        : "ok";

    return {
      provider,
      model: configuredModel,
      available: true,
      status,
      errorMessage: fatalError,
      toolSelectionAccuracyPct: executed.length > 0 ? Math.round((toolHits / executed.length) * 100) : 0,
      policyCompliancePct: executed.length > 0 ? Math.round((policyHits / executed.length) * 100) : 0,
      avgLatencyMs,
      passedCases: fullHits,
      totalCases: MCP_COMPARE_EVAL_CASES.length,
      cases: caseResults,
    };
  };

  try {
    const results = await Promise.all(providers.map((p) => runForProvider(p)));
    res.json({
      executedAt: new Date().toISOString(),
      benchmarkCases: MCP_COMPARE_EVAL_CASES,
      providers: results,
      auditLogs: getAuditLogs(),
    });
  } catch (err: any) {
    res.status(500).json({ error: err?.message || "Model comparison eval failed." });
  }
});

app.post("/api/mcp/eval/nl-probe", async (req, res) => {
  try {
    const session = verifyMcpSessionToken(req.headers.authorization);
    if (!session) {
      return res.status(401).json({
        error: "Missing or invalid Bearer MCP session token. Select a persona session first.",
      });
    }

    const rawPrompt = typeof req.body?.prompt === "string" ? req.body.prompt.trim() : "";
    if (!rawPrompt) {
      return res.status(400).json({ error: "Natural language prompt is required." });
    }

    const provider = resolveAIProvider(req.body?.provider);
    const modelName = req.body?.modelName;
    const safePrompt = maskPromptPii(rawPrompt);

    const plan = await planMcpToolCall(provider, safePrompt, modelName);
    const mcpResult = executeMcpToolCall(session, plan.toolName, plan.parsedArgs);

    res.json({
      ok: mcpResult.ok,
      provider,
      model: plan.usedModel,
      plannedTool: plan.toolName,
      plannedArgs: plan.parsedArgs,
      reasoning: plan.reasoning,
      mcpResult,
    });
  } catch (err: any) {
    res.status(502).json({
      error: err?.message || "Failed to execute natural-language MCP probe.",
    });
  }
});

// Unified Streamable HTTP / JSON-RPC 2.0 MCP Endpoint (/mcp)
const mcpHttpSessions = new Set<string>();

app.get("/mcp", (_req, res) => {
  res.json({
    protocol: "Model Context Protocol (Streamable HTTP / JSON-RPC 2.0)",
    serverInfo: { name: "semantra-governed-mcp", version: "1.0.0" },
    endpoint: "/mcp",
    auth: "Authorization: Bearer <smcp-session-token>",
    toolsCount: MCP_TOOLS_CATALOG.length,
    kpisCount: GOVERNED_KPIS.length,
  });
});

app.delete("/mcp", (req, res) => {
  const sid = req.headers["mcp-session-id"];
  if (typeof sid === "string") {
    mcpHttpSessions.delete(sid);
  }
  res.status(204).end();
});

app.post("/mcp", (req, res) => {
  const rpc = req.body;
  if (!rpc || rpc.jsonrpc !== "2.0" || typeof rpc.method !== "string") {
    return res.status(400).json({
      jsonrpc: "2.0",
      id: rpc?.id ?? null,
      error: { code: -32600, message: "Invalid JSON-RPC 2.0 request." },
    });
  }

  const rpcId = rpc.id ?? null;

  if (rpc.method === "initialize") {
    const incomingSessionId = req.headers["mcp-session-id"];
    const sessionId =
      typeof incomingSessionId === "string" && incomingSessionId.trim()
        ? incomingSessionId
        : crypto.randomUUID();
    mcpHttpSessions.add(sessionId);
    res.setHeader("Mcp-Session-Id", sessionId);
    return res.json({
      jsonrpc: "2.0",
      id: rpcId,
      result: {
        protocolVersion: "2025-03-26",
        capabilities: {
          tools: { listChanged: false },
          resources: { subscribe: false, listChanged: false },
        },
        serverInfo: {
          name: "semantra-governed-mcp",
          version: "1.0.0",
        },
      },
    });
  }

  if (rpc.method === "notifications/initialized" || rpc.method === "ping") {
    return res.json({ jsonrpc: "2.0", id: rpcId, result: {} });
  }

  const session = verifyMcpSessionToken(req.headers.authorization);
  if (!session) {
    return res.status(401).json({
      jsonrpc: "2.0",
      id: rpcId,
      error: {
        code: -32001,
        message: "Unauthorized: valid 'Authorization: Bearer <token>' MCP session required.",
      },
    });
  }

  if (rpc.method === "tools/list") {
    const persona = MCP_PERSONAS[session.role];
    const allowedTools = MCP_TOOLS_CATALOG.filter((t) => persona.allowedTools.includes(t.name));
    return res.json({
      jsonrpc: "2.0",
      id: rpcId,
      result: {
        tools: allowedTools,
        _governance: {
          verifiedRole: session.role,
          sessionId: session.sessionId,
        },
      },
    });
  }

  if (rpc.method === "tools/call") {
    const toolName = String(rpc.params?.name || "");
    const toolArgs = (rpc.params?.arguments || {}) as Record<string, unknown>;
    const execResult = executeMcpToolCall(session, toolName, toolArgs);

    return res.status(execResult.ok ? 200 : 403).json({
      jsonrpc: "2.0",
      id: rpcId,
      result: {
        isError: !execResult.ok,
        content: [
          {
            type: "text",
            text: JSON.stringify(
              execResult.ok ? execResult.data : { error: execResult.error },
              null,
              2
            ),
          },
        ],
        _governance: {
          outcome: execResult.outcome,
          policyRule: execResult.policyRule,
          appliedMasks: execResult.appliedMasks,
          verifiedRole: execResult.verifiedRole,
          sessionId: execResult.sessionId,
          auditId: execResult.auditEntry.id,
          latencyMs: execResult.auditEntry.latencyMs,
        },
      },
    });
  }

  if (rpc.method === "resources/list") {
    return res.json({
      jsonrpc: "2.0",
      id: rpcId,
      result: {
        resources: [
          {
            uri: "semantra://catalog/governed-kpis",
            name: "Governed ERP/EPM KPI Catalog",
            mimeType: "application/json",
            description: "Approved KPI formulas, grains, join paths, and sensitivity labels.",
          },
          {
            uri: "semantra://catalog/approved-mappings",
            name: "Approved Semantra Field Mappings",
            mimeType: "application/json",
            description: "Synced source-to-canonical mappings filtered to approved status only.",
          },
        ],
      },
    });
  }

  if (rpc.method === "resources/read") {
    const uri = String(rpc.params?.uri || "");
    const overview = getGatewayOverview(session.role);
    if (uri === "semantra://catalog/governed-kpis") {
      return res.json({
        jsonrpc: "2.0",
        id: rpcId,
        result: {
          contents: [{ uri, mimeType: "application/json", text: JSON.stringify(overview.kpis, null, 2) }],
        },
      });
    }
    if (uri === "semantra://catalog/approved-mappings") {
      return res.json({
        jsonrpc: "2.0",
        id: rpcId,
        result: {
          contents: [{ uri, mimeType: "application/json", text: JSON.stringify(overview.syncedMappings, null, 2) }],
        },
      });
    }
    return res.status(404).json({
      jsonrpc: "2.0",
      id: rpcId,
      error: { code: -32002, message: `Resource not found: ${uri}` },
    });
  }

  return res.status(404).json({
    jsonrpc: "2.0",
    id: rpcId,
    error: { code: -32601, message: `Method not found: ${rpc.method}` },
  });
});

// JSON 404 fallback for unmatched API paths
app.use((req, res) => {
  res.status(404).json({ error: `MCP API route not found: ${req.method} ${req.url}` });
});

export default app;
