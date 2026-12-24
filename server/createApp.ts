import express from "express";
import path from "path";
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
} from "./mcpGateway.js";
import {
  ALL_APP_ROLES,
  AppRole,
  AuthSessionPayload,
  getAuthStatus,
  claimInitialAdmin,
  authenticateUser,
  issueAuthToken,
  verifyAuthHeader,
  getRolePolicies,
  getEffectiveAuthProfile,
  updateRolePolicy,
  listUsersPublic,
  upsertRuntimeUser,
  deleteRuntimeUser,
} from "./auth.js";

// ==========================================
// PII MASKING ENGINE (SERVER-SIDE)
// ==========================================
const PII_PATTERNS = [
  { type: 'email', pattern: /\b[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}\b/g },
  { type: 'iban', pattern: /\b[A-Z]{2}[0-9]{2}[A-Z0-9]{4}[0-9]{7}([A-Z0-9]?){0,16}\b/g },
  { type: 'credit_card', pattern: /\b(?:\d{4}[ -]?){3}\d{4}\b|\b3[47]\d{2}[ -]?\d{6}[ -]?\d{5}\b/g },
  { type: 'national_id', pattern: /\b(0[1-9]|[12][0-9]|3[01])(0[1-9]|1[0-2])[0-9]{3}[0-9]{6}\b/g },
  { type: 'tax_id', pattern: /\b(?:PIB|TAX|VAT|ID)?:?\s*([1-9][0-9]{7,9})\b/gi },
  { type: 'phone', pattern: /(?:\+\d{1,3}[-.\s]?)?\(?\d{2,4}\)?[-.\s]?\d{3,4}[-.\s]?\d{3,4}\b/g },
  { type: 'ip', pattern: /\b(?:(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\.){3}(?:25[0-5]|2[0-4][0-9]|[01]?[0-9][0-9]?)\b/g }
];

function maskServerPII(data: any): { sanitized: any; detectedCount: number; mapping: Record<string, string> } {
  let detectedCount = 0;
  const mapping: Record<string, string> = {};
  const counters: Record<string, number> = {};

  function sanitizeString(str: string): string {
    let result = str;
    for (const item of PII_PATTERNS) {
      item.pattern.lastIndex = 0;
      const matches = Array.from(result.matchAll(item.pattern));
      for (const m of matches) {
        const raw = m[0];
        if (raw.startsWith('[MASKED_') || raw.length < 3) continue;
        
        let token = "";
        for (const [k, v] of Object.entries(mapping)) {
          if (v === raw) { token = k; break; }
        }
        if (!token) {
          const count = (counters[item.type] || 0) + 1;
          counters[item.type] = count;
          token = `[MASKED_${item.type.toUpperCase()}_${count}]`;
          mapping[token] = raw;
        }
        result = result.replace(raw, token);
        detectedCount++;
      }
    }
    return result;
  }

  function traverse(obj: any): any {
    if (typeof obj === 'string') return sanitizeString(obj);
    if (Array.isArray(obj)) return obj.map(traverse);
    if (obj !== null && typeof obj === 'object') {
      const res: Record<string, any> = {};
      for (const [k, v] of Object.entries(obj)) {
        res[k] = traverse(v);
      }
      return res;
    }
    return obj;
  }

  const sanitized = traverse(data);
  return { sanitized, detectedCount, mapping };
}

// ==========================================
// CIRCUIT BREAKER ENGINE (SERVER-SIDE)
// ==========================================
type CircuitState = 'CLOSED' | 'OPEN' | 'HALF_OPEN';

class ServerCircuitBreaker {
  public state: CircuitState = 'CLOSED';
  public failureCount: number = 0;
  public successCount: number = 0;
  public consecutiveFailures: number = 0;
  public lastFailureTime?: string;
  public lastSuccessTime?: string;
  public lastStateChange: number = Date.now();
  public totalCalls: number = 0;
  public failedCalls: number = 0;
  public fallbackCalls: number = 0;
  public lastFallbackReason?: string;

  private failureThreshold = 3;
  private cooldownMs = 15000;
  private timeoutMs = 8000;

  public getState(): CircuitState {
    const now = Date.now();
    if (this.state === 'OPEN' && (now - this.lastStateChange) > this.cooldownMs) {
      this.state = 'HALF_OPEN';
      this.lastStateChange = now;
    }
    return this.state;
  }

  public recordSuccess() {
    this.successCount++;
    this.consecutiveFailures = 0;
    this.lastSuccessTime = new Date().toISOString();
    if (this.state === 'HALF_OPEN') {
      this.state = 'CLOSED';
      this.lastStateChange = Date.now();
    }
  }

  public recordFailure(reason: string) {
    this.failedCalls++;
    this.failureCount++;
    this.consecutiveFailures++;
    this.lastFailureTime = new Date().toISOString();
    this.lastFallbackReason = reason;

    if (this.state === 'HALF_OPEN' || this.consecutiveFailures >= this.failureThreshold) {
      this.state = 'OPEN';
      this.lastStateChange = Date.now();
    }
  }

  public reset() {
    this.state = 'CLOSED';
    this.consecutiveFailures = 0;
    this.lastStateChange = Date.now();
    this.lastFallbackReason = undefined;
  }

  public trip(reason = 'Manual Test Trip') {
    this.state = 'OPEN';
    this.consecutiveFailures = this.failureThreshold;
    this.lastFailureTime = new Date().toISOString();
    this.lastFallbackReason = reason;
    this.lastStateChange = Date.now();
  }

  public getMetrics() {
    const currentState = this.getState();
    const total = this.totalCalls || 1;
    const uptimePercent = Math.max(0, Math.min(100, Number((((total - this.failedCalls) / total) * 100).toFixed(1))));
    return {
      state: currentState,
      failureCount: this.failureCount,
      successCount: this.successCount,
      consecutiveFailures: this.consecutiveFailures,
      lastFailureTime: this.lastFailureTime,
      lastSuccessTime: this.lastSuccessTime,
      fallbackActive: currentState === 'OPEN',
      lastFallbackReason: this.lastFallbackReason,
      totalCalls: this.totalCalls,
      failedCalls: this.failedCalls,
      fallbackCalls: this.fallbackCalls,
      uptimePercent
    };
  }

  public async execute<T>(
    operation: () => Promise<T>,
    fallback: () => T | Promise<T>
  ): Promise<{ data: T; fallbackUsed: boolean; fallbackReason?: string; circuitState: CircuitState }> {
    this.totalCalls++;
    const currentState = this.getState();

    if (currentState === 'OPEN') {
      this.fallbackCalls++;
      const fbData = await fallback();
      return {
        data: fbData,
        fallbackUsed: true,
        fallbackReason: this.lastFallbackReason || 'CircuitBreaker is OPEN',
        circuitState: 'OPEN'
      };
    }

    try {
      const data = await Promise.race([
        operation(),
        new Promise<never>((_, reject) =>
          setTimeout(() => reject(new Error(`Operation timeout after ${this.timeoutMs}ms`)), this.timeoutMs)
        )
      ]);

      this.recordSuccess();
      return {
        data,
        fallbackUsed: false,
        circuitState: this.state
      };
    } catch (err: any) {
      const reason = err?.message || 'Execution error';
      this.recordFailure(reason);
      this.fallbackCalls++;
      const fbData = await fallback();
      return {
        data: fbData,
        fallbackUsed: true,
        fallbackReason: reason,
        circuitState: this.state
      };
    }
  }
}

const serverCircuitBreaker = new ServerCircuitBreaker();

// ==========================================
// START SERVER
// ==========================================
export function createApiApp(): express.Express {
  const app = express();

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
      // Keep original req.url
    }
    next();
  });

  app.use(express.json({ limit: "10mb" }));

  // Lazy initialize GoogleGenAI client
  let aiClient: GoogleGenAI | null = null;
  function getAIClient(): GoogleGenAI {
    if (!aiClient) {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        throw new Error("GEMINI_API_KEY environment variable is missing.");
      }
      aiClient = new GoogleGenAI({
        apiKey,
        httpOptions: {
          headers: {
            "User-Agent": "aistudio-build",
          },
        },
      });
    }
    return aiClient;
  }

  // Server-side AI Provider helpers (API keys are read strictly from process.env)
  type SupportedAIProvider = "gemini" | "anthropic";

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

  // Health check API (strictly returns booleans and non-secret model names)
  app.get("/api/health", (req, res) => {
    res.json({
      status: "ok",
      hasGeminiKey: Boolean(process.env.GEMINI_API_KEY?.trim()),
      hasAnthropicKey: Boolean(process.env.ANTHROPIC_API_KEY?.trim()),
      anthropicModel: process.env.ANTHROPIC_MODEL?.trim() || null,
      hasOpenAIKey: Boolean(
        process.env.SEMANTRA_OPENAI_API_KEY?.trim() || process.env.OPENAI_API_KEY?.trim()
      ),
      circuitBreaker: serverCircuitBreaker.getMetrics(),
    });
  });

  // ==========================================
  // SERVER-SIDE AUTH & RBAC ROUTES (X-Semantra-Auth)
  // ==========================================
  const getAuthSession = (req: express.Request): AuthSessionPayload | null =>
    verifyAuthHeader(req.headers["x-semantra-auth"]);

  const requireAuth: express.RequestHandler = (req, res, next) => {
    const session = getAuthSession(req);
    if (!session) {
      return res.status(401).json({
        error: "Authentication required. Please sign in with a valid X-Semantra-Auth Bearer token.",
      });
    }
    (req as any).authSession = session;
    next();
  };

  const requireAdmin: express.RequestHandler = (req, res, next) => {
    const session = (req as any).authSession as AuthSessionPayload | undefined ?? getAuthSession(req);
    if (!session) {
      return res.status(401).json({ error: "Authentication required." });
    }
    if (session.role !== "admin" || session.isPreview) {
      return res.status(403).json({ error: "Administrator privileges required." });
    }
    (req as any).authSession = session;
    next();
  };

  // Public auth status
  app.get("/api/auth/status", (_req, res) => {
    res.json(getAuthStatus());
  });

  // First-run admin setup claim (locked once claimed or when env credentials exist)
  app.post("/api/auth/setup", (req, res) => {
    const result = claimInitialAdmin({
      username: req.body?.username,
      password: req.body?.password,
      displayName: req.body?.displayName,
    });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    const issued = issueAuthToken(result.user);
    return res.status(201).json({
      token: issued.token,
      profile: getEffectiveAuthProfile(issued.session),
    });
  });

  // Standard username/password login
  app.post("/api/auth/login", (req, res) => {
    const result = authenticateUser(req.body?.username, req.body?.password);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    const issued = issueAuthToken(result.user);
    return res.json({
      token: issued.token,
      profile: getEffectiveAuthProfile(issued.session),
    });
  });

  // Logout (stateless token; client clears in-memory state)
  app.post("/api/auth/logout", (_req, res) => {
    res.json({ ok: true });
  });

  // Authenticated profile & policy
  app.get("/api/auth/me", requireAuth, (req, res) => {
    const session = (req as any).authSession as AuthSessionPayload;
    res.json({ profile: getEffectiveAuthProfile(session) });
  });

  app.get("/api/auth/policy", requireAuth, (_req, res) => {
    res.json({ policies: getRolePolicies() });
  });

  // Admin-only policy & user management routes
  app.put("/api/auth/policy", requireAuth, requireAdmin, (req, res) => {
    const result = updateRolePolicy(req.body?.policies);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json({ policies: result.policies });
  });

  app.get("/api/auth/users", requireAuth, requireAdmin, (_req, res) => {
    res.json({ users: listUsersPublic() });
  });

  app.post("/api/auth/users", requireAuth, requireAdmin, (req, res) => {
    const result = upsertRuntimeUser({
      username: req.body?.username,
      password: req.body?.password,
      displayName: req.body?.displayName,
      role: req.body?.role,
      allowedMcpRoles: req.body?.allowedMcpRoles,
      defaultMcpRole: req.body?.defaultMcpRole,
    });
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    res.status(201).json({ user: result.user, users: listUsersPublic() });
  });

  app.delete("/api/auth/users/:username", requireAuth, requireAdmin, (req, res) => {
    const session = (req as any).authSession as AuthSessionPayload;
    const rawUsername = Array.isArray(req.params.username) ? req.params.username[0] : req.params.username;
    const result = deleteRuntimeUser(rawUsername, session.username);
    if (!result.ok) {
      return res.status(result.status).json({ error: result.error });
    }
    res.json({ ok: true, users: listUsersPublic() });
  });

  // Admin-only role preview token (impersonation banner in UI)
  app.post("/api/auth/preview-role", requireAuth, requireAdmin, (req, res) => {
    const session = (req as any).authSession as AuthSessionPayload;
    const targetRole = req.body?.role as AppRole;
    if (!ALL_APP_ROLES.includes(targetRole)) {
      return res.status(400).json({ error: "Invalid target role." });
    }
    const issued = issueAuthToken(
      {
        username: `preview-${targetRole}`,
        displayName: `Preview (${targetRole})`,
        role: targetRole,
      },
      { isPreview: true, impersonatedBy: session.username }
    );
    res.json({
      token: issued.token,
      profile: getEffectiveAuthProfile(issued.session),
    });
  });

  // Fail-closed guard for all remaining /api/* endpoints (leaves /mcp direct JSON-RPC untouched)
  app.use((req, res, next) => {
    if (req.path === "/mcp" || req.path.startsWith("/mcp/")) return next();
    if (req.path === "/api/health" || req.path.startsWith("/api/auth/")) return next();
    if (req.path.startsWith("/api/")) return requireAuth(req, res, next);
    next();
  });

  // Live server-side connection test (never accepts API keys from client)
  app.post("/api/ai/test-connection", async (req, res) => {
    const provider = resolveAIProvider(req.body?.provider);
    const requestedModel = req.body?.modelName;
    const startedAt = Date.now();

    try {
      if (provider === "anthropic") {
        if (!process.env.ANTHROPIC_API_KEY?.trim()) {
          return res.status(400).json({
            ok: false,
            provider,
            error: "ANTHROPIC_API_KEY is not configured in server secrets.",
          });
        }
        const result = await callAnthropicMessages({
          system: "Reply with OK only.",
          userPrompt: "Connection check. Reply with OK.",
          maxTokens: 24,
          model: requestedModel,
        });
        return res.json({
          ok: true,
          provider,
          model: result.model,
          latencyMs: Date.now() - startedAt,
          reply: result.text.slice(0, 80) || "OK",
        });
      }

      if (!process.env.GEMINI_API_KEY?.trim()) {
        return res.status(400).json({
          ok: false,
          provider,
          error: "GEMINI_API_KEY is not configured in server secrets.",
        });
      }
      const model = getServerGeminiModel(requestedModel);
      const ai = getAIClient();
      const response = await ai.models.generateContent({
        model,
        contents: "Connection check. Reply with OK.",
      });
      return res.json({
        ok: true,
        provider,
        model,
        latencyMs: Date.now() - startedAt,
        reply: (response.text || "OK").trim().slice(0, 80),
      });
    } catch (err: any) {
      return res.status(502).json({
        ok: false,
        provider,
        latencyMs: Date.now() - startedAt,
        error: err?.message || "Connection test failed.",
      });
    }
  });

  // Circuit Breaker Status Endpoint
  app.get("/api/ai/circuit-breaker/status", (req, res) => {
    res.json(serverCircuitBreaker.getMetrics());
  });

  // Circuit Breaker Reset Endpoint (admin only)
  app.post("/api/ai/circuit-breaker/reset", requireAdmin, (req, res) => {
    serverCircuitBreaker.reset();
    res.json({ message: "Circuit breaker reset to CLOSED", metrics: serverCircuitBreaker.getMetrics() });
  });

  // Circuit Breaker Trip Endpoint (admin only)
  app.post("/api/ai/circuit-breaker/trip", requireAdmin, (req, res) => {
    serverCircuitBreaker.trip(req.body?.reason || "Manual steward test trip");
    res.json({ message: "Circuit breaker manually tripped to OPEN", metrics: serverCircuitBreaker.getMetrics() });
  });

  // PII Masking Test & Inspection Endpoint
  app.post("/api/ai/pii-mask", (req, res) => {
    const { payload } = req.body;
    const { sanitized, detectedCount, mapping } = maskServerPII(payload);
    res.json({
      original: payload,
      sanitized,
      detectedCount,
      isProtected: detectedCount > 0,
      tokenMap: mapping,
      timestamp: new Date().toISOString()
    });
  });

  // AI Companion Metadata Analysis API (with PII Masking & Circuit Breaker)
  app.post("/api/ai/analyze-companion", async (req, res) => {
    try {
      const { fileName, fileContent, fields, provider: requestedProvider, modelName } = req.body;
      const provider = resolveAIProvider(requestedProvider);

      // 1. Sanitize incoming inputs for PII
      const piiCheck = maskServerPII({ fileName, fileContent, fields });
      const safeData = piiCheck.sanitized;

      // 2. Define deterministic fallback
      const fallbackCompanion = () => {
        const fieldList = Array.isArray(safeData.fields) ? safeData.fields : [];
        const fieldAnalyses = fieldList.map((f: string) => {
          const lower = f.toLowerCase();
          let cat = 'text';
          let dt = 'VARCHAR(255)';
          let desc = `Field ${f}`;
          let conf = 0.85;

          if (lower.includes('kunnr') || lower.includes('cust') || lower.includes('client')) {
            cat = 'customer'; dt = 'VARCHAR(10)'; desc = 'Customer Account Identifier'; conf = 0.96;
          } else if (lower.includes('id') || lower.includes('code') || lower.includes('nr')) {
            cat = 'identifier'; dt = 'VARCHAR(32)'; desc = 'Entity Identification Code'; conf = 0.90;
          } else if (lower.includes('date') || lower.includes('time') || lower.includes('dat')) {
            cat = 'datetime'; dt = 'TIMESTAMP'; desc = 'Timestamp / Calendar Date'; conf = 0.92;
          } else if (lower.includes('amount') || lower.includes('promet') || lower.includes('price') || lower.includes('val')) {
            cat = 'monetary'; dt = 'DECIMAL(18,2)'; desc = 'Monetary Amount / Financial Value'; conf = 0.95;
          } else if (lower.includes('qty') || lower.includes('count') || lower.includes('kolicina')) {
            cat = 'quantity'; dt = 'NUMERIC(12,3)'; desc = 'Numerical Quantity'; conf = 0.90;
          }

          return {
            fieldName: f,
            description: desc,
            dataType: dt,
            semanticCategory: cat,
            synonyms: [f.toLowerCase(), f.toUpperCase()],
            businessRules: "Deterministic Rule-Based Fallback Analysis",
            confidence: conf
          };
        });

        return {
          fieldAnalyses,
          summary: "Deterministic Companion Metadata Extraction (Fallback Active)",
          domainContext: "Deterministic Multi-Signal Rule Profile",
          fallbackUsed: true
        };
      };

      // 3. Execute via Circuit Breaker
      let usedModel = provider === "anthropic" ? getServerAnthropicModel(modelName) : getServerGeminiModel(modelName);
      const execution = await serverCircuitBreaker.execute(async () => {
        const systemInstruction = "You are an enterprise data integration expert analyzing metadata specifications, SAP data dictionaries, and companion JSON/CSV/DDL schema files.";
        const prompt = `You are Semantra's Bounded AI Metadata & Data Dictionary Analyzer.
Analyze the provided companion specification/metadata file ("${safeData.fileName || 'Companion Spec'}") and extract precise field descriptions, inferred data types, semantic categories, and business logic for each field.

Companion Content/Specification Snippet:
${typeof safeData.fileContent === 'string' ? safeData.fileContent.slice(0, 12000) : JSON.stringify(safeData.fileContent).slice(0, 12000)}

Known Uploaded Fields:
${JSON.stringify(safeData.fields || [])}

Perform deep semantic extraction. Identify domain concepts (e.g. SAP KUNNR = Customer Number, VKORG = Sales Org, turnover/promet = monetary amount).
Semantic Categories MUST be one of: 'datetime', 'monetary', 'classification', 'customer', 'identifier', 'quantity', 'status', 'text', 'other'.`;

        if (provider === "anthropic") {
          const schemaHint = `\n\nReturn JSON with shape: {"fieldAnalyses": [{"fieldName": string, "description": string, "dataType": string, "semanticCategory": string, "synonyms": string[], "businessRules": string, "confidence": number}], "summary": string, "domainContext": string}`;
          const resAnthropic = await callAnthropicMessages({
            system: systemInstruction,
            userPrompt: prompt + schemaHint,
            model: modelName,
            expectJson: true,
          });
          usedModel = resAnthropic.model;
          return JSON.parse(resAnthropic.text || "{}");
        }

        if (!process.env.GEMINI_API_KEY?.trim()) {
          throw new Error("GEMINI_API_KEY is not set.");
        }

        const ai = getAIClient();
        usedModel = getServerGeminiModel(modelName);
        const response = await ai.models.generateContent({
          model: usedModel,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                fieldAnalyses: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      fieldName: { type: Type.STRING },
                      description: { type: Type.STRING },
                      dataType: { type: Type.STRING },
                      semanticCategory: { type: Type.STRING },
                      synonyms: { type: Type.ARRAY, items: { type: Type.STRING } },
                      businessRules: { type: Type.STRING },
                      confidence: { type: Type.NUMBER }
                    },
                    required: ["fieldName", "description", "semanticCategory"]
                  }
                },
                summary: { type: Type.STRING },
                domainContext: { type: Type.STRING }
              }
            }
          }
        });

        return JSON.parse(response.text || "{}");
      }, fallbackCompanion);

      res.json({
        ...execution.data,
        provider,
        model: usedModel,
        fallbackUsed: execution.fallbackUsed,
        fallbackReason: execution.fallbackReason,
        circuitBreakerState: execution.circuitState,
        piiSanitizedCount: piiCheck.detectedCount
      });
    } catch (err: any) {
      console.error("Error analyzing companion metadata:", err);
      res.status(500).json({ error: err.message || "Companion analysis failed" });
    }
  });

  // AI Enhanced Mapping Suggestions API (with PII Masking & Circuit Breaker)
  app.post("/api/ai/enhance-mappings", async (req, res) => {
    try {
      const { sourceFields, targetFields, companionMetadata, sampleData, provider: requestedProvider, modelName } = req.body;
      const provider = resolveAIProvider(requestedProvider);

      // 1. Sanitize incoming inputs for PII
      const piiCheck = maskServerPII({ sourceFields, targetFields, companionMetadata, sampleData });
      const safeData = piiCheck.sanitized;

      // 2. Deterministic Fallback Mappings
      const fallbackMappings = () => {
        const sFields: any[] = Array.isArray(safeData.sourceFields) ? safeData.sourceFields : [];
        const tFields: any[] = Array.isArray(safeData.targetFields) ? safeData.targetFields : [];

        const mappings = sFields.map((sf: any) => {
          const sName = typeof sf === 'string' ? sf : sf.name || sf.field || '';
          const sDesc = typeof sf === 'object' ? sf.description || '' : '';
          
          let bestTarget = tFields[0] ? (typeof tFields[0] === 'string' ? tFields[0] : tFields[0].name) : 'target_attribute';
          let bestScore = 0.85;

          // Simple token matcher
          for (const tf of tFields) {
            const tName = typeof tf === 'string' ? tf : tf.name || tf.field || '';
            if (tName.toLowerCase() === sName.toLowerCase()) {
              bestTarget = tName;
              bestScore = 0.98;
              break;
            } else if (tName.toLowerCase().includes(sName.toLowerCase()) || sName.toLowerCase().includes(tName.toLowerCase())) {
              bestTarget = tName;
              bestScore = 0.90;
            }
          }

          return {
            sourceField: sName,
            targetField: bestTarget,
            confidenceScore: bestScore,
            confidenceLevel: bestScore >= 0.85 ? "high" : "medium",
            explanation: `Deterministic multi-signal heuristic alignment for ${sName} -> ${bestTarget}.`,
            signals: ["name", "semantic", "canonical"],
            hasConflict: false,
            conflictReason: "",
            inferredTargetType: "VARCHAR",
            companionInsight: "Fallback rule engine engaged"
          };
        });

        return { mappings, fallbackUsed: true };
      };

      // 3. Execute via Circuit Breaker
      let usedModel = provider === "anthropic" ? getServerAnthropicModel(modelName) : getServerGeminiModel(modelName);
      const execution = await serverCircuitBreaker.execute(async () => {
        const systemInstruction = "You are Semantra's AI workbench assistant. Deliver high quality, explainable semantic mappings with active companion specification analysis.";
        const prompt = `You are Semantra's AI Mapping & Data Integration Engine.
Analyze source fields against candidate target fields using companion specification metadata and sample data.

Source Fields: ${JSON.stringify(safeData.sourceFields || [])}
Candidate Target Fields: ${JSON.stringify(safeData.targetFields || [])}
Companion Spec Metadata: ${JSON.stringify(safeData.companionMetadata || {})}
Sample Data Values: ${JSON.stringify(safeData.sampleData || {})}

For each source field:
1. Identify the best matching target field.
2. Determine confidence score (0.0 to 1.0) and confidence level ('high', 'medium', 'low').
3. List active signals from: 'name', 'semantic', 'knowledge', 'canonical', 'correction'.
4. Detect type or semantic conflicts (e.g. date mapped to numeric column) and describe the risk.
5. Provide a clear, professional explanation referencing companion spec metadata where applicable.`;

        if (provider === "anthropic") {
          const schemaHint = `\n\nReturn JSON with shape: {"mappings": [{"sourceField": string, "targetField": string, "confidenceScore": number, "confidenceLevel": "high" | "medium" | "low", "explanation": string, "signals": string[], "hasConflict": boolean, "conflictReason": string, "inferredTargetType": string, "companionInsight": string}]}`;
          const resAnthropic = await callAnthropicMessages({
            system: systemInstruction,
            userPrompt: prompt + schemaHint,
            model: modelName,
            expectJson: true,
          });
          usedModel = resAnthropic.model;
          return JSON.parse(resAnthropic.text || "{}");
        }

        if (!process.env.GEMINI_API_KEY?.trim()) {
          throw new Error("GEMINI_API_KEY environment variable is not set.");
        }

        const ai = getAIClient();
        usedModel = getServerGeminiModel(modelName);
        const response = await ai.models.generateContent({
          model: usedModel,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                mappings: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      sourceField: { type: Type.STRING },
                      targetField: { type: Type.STRING },
                      confidenceScore: { type: Type.NUMBER },
                      confidenceLevel: { type: Type.STRING, enum: ["high", "medium", "low"] },
                      explanation: { type: Type.STRING },
                      signals: { type: Type.ARRAY, items: { type: Type.STRING } },
                      hasConflict: { type: Type.BOOLEAN },
                      conflictReason: { type: Type.STRING },
                      inferredTargetType: { type: Type.STRING },
                      companionInsight: { type: Type.STRING }
                    },
                    required: ["sourceField", "targetField", "confidenceScore", "confidenceLevel", "explanation"]
                  }
                }
              }
            }
          }
        });

        return JSON.parse(response.text || "{}");
      }, fallbackMappings);

      res.json({
        ...execution.data,
        provider,
        model: usedModel,
        fallbackUsed: execution.fallbackUsed,
        fallbackReason: execution.fallbackReason,
        circuitBreakerState: execution.circuitState,
        piiSanitizedCount: piiCheck.detectedCount
      });
    } catch (err: any) {
      console.error("Error enhancing mappings with AI:", err);
      res.status(500).json({ error: err.message || "AI mapping enhancement failed" });
    }
  });

  // AI Metadata Auto-Enrichment API (Canonical & Knowledge) with PII Masking & Fallback
  app.post("/api/ai/enrich-metadata", async (req, res) => {
    try {
      const { type, items, catalogContext, provider: requestedProvider, modelName } = req.body;
      const provider = resolveAIProvider(requestedProvider);

      if (!type || !Array.isArray(items) || items.length === 0) {
        return res.status(400).json({ error: "Invalid request. 'type' and non-empty 'items' array required." });
      }

      // 1. Sanitize incoming payload
      const piiCheck = maskServerPII({ items, catalogContext });
      const safeItems = piiCheck.sanitized.items;

      // 2. Deterministic Rule-Based Fallback Engine
      const fallbackEnricher = () => {
        const enrichedItems = safeItems.map((item: any, idx: number) => {
          const conceptId = String(item.concept_id || item.id || `item_${idx + 1}`).toLowerCase();
          const displayName = item.display_name || item.canonical_name || item.name || conceptId;
          const entity = item.entity || (conceptId.includes('.') ? conceptId.split('.')[0] : '');
          const attribute = item.attribute || (conceptId.includes('.') ? conceptId.split('.').slice(1).join('_') : conceptId);
          const rawTokens = `${conceptId} ${displayName} ${entity} ${attribute}`.toLowerCase();

          const suggestedFields: Record<string, { value: any; reason: string; confidence: number }> = {};

          if (type === 'canonical') {
            // Description inference
            if (!item.description || item.description.trim() === '') {
              let inferredDesc = `Standard enterprise semantic definition for ${displayName || attribute}.`;
              if (rawTokens.includes('cost_center') || rawTokens.includes('kostl')) {
                inferredDesc = 'Operational cost center code representing an organizational unit responsible for cost tracking and budget control.';
              } else if (rawTokens.includes('tax') || rawTokens.includes('vat') || rawTokens.includes('pib')) {
                inferredDesc = 'Official national tax registration number or VAT identification code issued by government tax authorities.';
              } else if (rawTokens.includes('customer') || rawTokens.includes('kunnr')) {
                inferredDesc = 'Unique account identifier for commercial and institutional customers across enterprise systems.';
              } else if (rawTokens.includes('vendor') || rawTokens.includes('lifnr') || rawTokens.includes('supplier')) {
                inferredDesc = 'Master identification code for external vendors, contractors, and suppliers.';
              } else if (rawTokens.includes('salary') || rawTokens.includes('plata') || rawTokens.includes('wage')) {
                inferredDesc = 'Employee compensation amount including base salary, allowances, or hourly wage rates.';
              } else if (rawTokens.includes('iban') || rawTokens.includes('bank')) {
                inferredDesc = 'International Bank Account Number (IBAN) for SEPA and electronic funds routing.';
              } else if (rawTokens.includes('email')) {
                inferredDesc = 'Primary electronic mail address used for identity verification and business communication.';
              }
              suggestedFields.description = {
                value: inferredDesc,
                reason: 'Inferred from business domain taxonomy and token heuristics',
                confidence: 0.88
              };
            }

            // Aliases inference
            if (!item.aliases || item.aliases.trim() === '') {
              const aliasSet = new Set<string>();
              const upperAttr = attribute.toUpperCase();
              const upperEntity = entity.toUpperCase();
              if (upperAttr) aliasSet.add(upperAttr);
              if (upperEntity && upperAttr) aliasSet.add(`${upperEntity}_${upperAttr}`);

              // Specific SAP / standard ERP aliases
              if (rawTokens.includes('cost_center') || rawTokens.includes('kostl')) {
                ['KOSTL', 'CC_ID', 'COST_CTR', 'CostCenter', 'UD1_CC'].forEach(a => aliasSet.add(a));
              } else if (rawTokens.includes('tax') || rawTokens.includes('vat') || rawTokens.includes('pib')) {
                ['STCEG', 'TAX_ID', 'VAT_REG_NO', 'PIB_BROJ', 'VAT_NUM'].forEach(a => aliasSet.add(a));
              } else if (rawTokens.includes('customer') || rawTokens.includes('kunnr')) {
                ['KUNNR', 'CUST_NO', 'CUSTOMER_ID', 'ACCOUNT_ID', 'CLIENT_NUM'].forEach(a => aliasSet.add(a));
              } else if (rawTokens.includes('vendor') || rawTokens.includes('lifnr')) {
                ['LIFNR', 'VENDOR_ID', 'SUPP_CODE', 'DOBAVLJAC_ID'].forEach(a => aliasSet.add(a));
              } else if (rawTokens.includes('order') || rawTokens.includes('vbeln')) {
                ['VBELN', 'ORDER_NUM', 'SO_NUMBER', 'SALES_ORD_ID'].forEach(a => aliasSet.add(a));
              } else if (rawTokens.includes('material') || rawTokens.includes('matnr')) {
                ['MATNR', 'SKU', 'PROD_ID', 'ITEM_CODE', 'ARTIKAL'].forEach(a => aliasSet.add(a));
              } else if (rawTokens.includes('employee') || rawTokens.includes('pernr')) {
                ['PERNR', 'EMP_ID', 'STAFF_ID', 'ZAPOSLENI_ID'].forEach(a => aliasSet.add(a));
              } else if (rawTokens.includes('date') || rawTokens.includes('time')) {
                ['DAT_TIME', 'EVENT_TS', 'CREATED_AT', 'DATUM'].forEach(a => aliasSet.add(a));
              }

              suggestedFields.aliases = {
                value: Array.from(aliasSet).join('; '),
                reason: 'Standard ERP & column abbreviation generation',
                confidence: 0.92
              };
            }

            // Domain inference
            if (!item.business_domains || item.business_domains === 'General' || item.business_domains.trim() === '') {
              let domain = 'General Enterprise Master';
              if (rawTokens.includes('cost') || rawTokens.includes('gl') || rawTokens.includes('finance') || rawTokens.includes('tax') || rawTokens.includes('ledger') || rawTokens.includes('iban')) {
                domain = 'Finance & General Ledger';
              } else if (rawTokens.includes('customer') || rawTokens.includes('client') || rawTokens.includes('sales')) {
                domain = 'Customer Master & Sales';
              } else if (rawTokens.includes('employee') || rawTokens.includes('hr') || rawTokens.includes('salary') || rawTokens.includes('job')) {
                domain = 'Human Resources & Payroll';
              } else if (rawTokens.includes('material') || rawTokens.includes('product') || rawTokens.includes('sku') || rawTokens.includes('inventory')) {
                domain = 'Supply Chain & Material Master';
              } else if (rawTokens.includes('vendor') || rawTokens.includes('supplier') || rawTokens.includes('purchase')) {
                domain = 'Procurement & Sourcing';
              }
              suggestedFields.business_domains = {
                value: domain,
                reason: 'Taxonomy mapping based on concept tokens',
                confidence: 0.90
              };
            }

            // PII & GDPR detection
            const isPiiToken = rawTokens.includes('ssn') || rawTokens.includes('tax') || rawTokens.includes('jmbg') ||
                               rawTokens.includes('email') || rawTokens.includes('phone') || rawTokens.includes('salary') ||
                               rawTokens.includes('iban') || rawTokens.includes('passport') || rawTokens.includes('birth');
            
            const isGdprToken = rawTokens.includes('health') || rawTokens.includes('biometric') || rawTokens.includes('religion') ||
                                rawTokens.includes('disability') || rawTokens.includes('political');

            if (item.is_pii === undefined || item.is_pii === false || item.is_pii === '') {
              if (isPiiToken) {
                suggestedFields.is_pii = {
                  value: true,
                  reason: 'Sensitive personally identifiable attribute token detected',
                  confidence: 0.95
                };
              }
            }

            if (item.is_gdpr === undefined || item.is_gdpr === false || item.is_gdpr === '') {
              if (isGdprToken) {
                suggestedFields.is_gdpr = {
                  value: true,
                  reason: 'GDPR Special Category sensitivity detected',
                  confidence: 0.96
                };
              }
            }

            // Data type inference if missing
            if (!item.data_type || item.data_type.trim() === '') {
              let dt = 'string';
              if (rawTokens.includes('amount') || rawTokens.includes('price') || rawTokens.includes('salary') || rawTokens.includes('rate') || rawTokens.includes('val')) {
                dt = 'decimal';
              } else if (rawTokens.includes('count') || rawTokens.includes('qty') || rawTokens.includes('level') || rawTokens.includes('year')) {
                dt = 'integer';
              } else if (rawTokens.includes('date') || rawTokens.includes('datum')) {
                dt = 'date';
              } else if (rawTokens.includes('time') || rawTokens.includes('ts') || rawTokens.includes('timestamp')) {
                dt = 'timestamp';
              } else if (rawTokens.includes('is_') || rawTokens.includes('has_') || rawTokens.includes('flag')) {
                dt = 'boolean';
              }
              suggestedFields.data_type = {
                value: dt,
                reason: 'Data type inferred from lexical name pattern',
                confidence: 0.89
              };
            }
          } else {
            // Knowledge Enrichment
            if (!item.domain || item.domain === 'General Knowledge' || item.domain.trim() === '') {
              let dom = 'Master Data';
              if (rawTokens.includes('hr') || rawTokens.includes('job') || rawTokens.includes('employee') || rawTokens.includes('salary')) {
                dom = 'Ljudski Resursi (HR)';
              } else if (rawTokens.includes('finance') || rawTokens.includes('cost') || rawTokens.includes('gl') || rawTokens.includes('tax')) {
                dom = 'Finance & Accounting';
              } else if (rawTokens.includes('customer') || rawTokens.includes('sales')) {
                dom = 'Sales & Customers';
              } else if (rawTokens.includes('logistics') || rawTokens.includes('material') || rawTokens.includes('warehouse')) {
                dom = 'Supply Chain';
              }
              suggestedFields.domain = {
                value: dom,
                reason: 'Inferred enterprise knowledge domain',
                confidence: 0.88
              };
            }

            // Linked Canonical Concepts
            if (!item.linked_canonical_concepts || item.linked_canonical_concepts.trim() === '') {
              let targetCanonical = `${entity || 'general'}.${attribute || 'code'}`;
              if (rawTokens.includes('cost_center') || rawTokens.includes('kostl')) {
                targetCanonical = 'financial.cost_center';
              } else if (rawTokens.includes('tax') || rawTokens.includes('vat') || rawTokens.includes('pib')) {
                targetCanonical = 'customer.tax_id';
              } else if (rawTokens.includes('customer') || rawTokens.includes('kunnr')) {
                targetCanonical = 'customer.id';
              } else if (rawTokens.includes('job') || rawTokens.includes('level') || rawTokens.includes('grade')) {
                targetCanonical = 'hr.job_level; hr.position_grade';
              } else if (rawTokens.includes('salary') || rawTokens.includes('plata')) {
                targetCanonical = 'hr.base_compensation';
              }
              suggestedFields.linked_canonical_concepts = {
                value: targetCanonical,
                reason: 'Semantic alignment with standard canonical dictionary',
                confidence: 0.91
              };
            }

            // Linked PII & Tags
            const isPii = rawTokens.includes('ssn') || rawTokens.includes('tax') || rawTokens.includes('jmbg') ||
                          rawTokens.includes('email') || rawTokens.includes('phone') || rawTokens.includes('salary') ||
                          rawTokens.includes('iban') || rawTokens.includes('passport');

            if (!item.linked_pii || item.linked_pii === 'no') {
              if (isPii) {
                suggestedFields.linked_pii = {
                  value: 'yes',
                  reason: 'Personal identification keywords present',
                  confidence: 0.94
                };
              }
            }

            if (!item.linked_pii_tags || item.linked_pii_tags.trim() === '') {
              if (isPii) {
                let tags = 'personal_data';
                if (rawTokens.includes('salary') || rawTokens.includes('iban')) tags = 'financial_pii, compensation';
                else if (rawTokens.includes('email') || rawTokens.includes('phone')) tags = 'contact_info, electronic_comm';
                else if (rawTokens.includes('tax') || rawTokens.includes('ssn')) tags = 'government_id, tax_identifier';
                suggestedFields.linked_pii_tags = {
                  value: tags,
                  reason: 'PII taxonomy tag synthesis',
                  confidence: 0.93
                };
              }
            }

            if (!item.linked_data_subjects || item.linked_data_subjects.trim() === '') {
              let subjects = 'Enterprise Entity';
              if (rawTokens.includes('employee') || rawTokens.includes('hr') || rawTokens.includes('salary') || rawTokens.includes('job')) {
                subjects = 'Employee, Candidate';
              } else if (rawTokens.includes('customer') || rawTokens.includes('client')) {
                subjects = 'Customer, Consumer';
              } else if (rawTokens.includes('vendor') || rawTokens.includes('supplier')) {
                subjects = 'Vendor, Contractor';
              }
              suggestedFields.linked_data_subjects = {
                value: subjects,
                reason: 'Data subject classification for GDPR compliance',
                confidence: 0.90
              };
            }

            if (!item.source_systems || item.source_systems === 'Enterprise System' || item.source_systems.trim() === '') {
              let sys = 'SAP ERP; Workday; Core DB';
              if (rawTokens.includes('cost_center') || rawTokens.includes('kostl') || rawTokens.includes('gl')) {
                sys = 'SAP S/4HANA; OneStream XF';
              } else if (rawTokens.includes('job') || rawTokens.includes('hr') || rawTokens.includes('salary')) {
                sys = 'Workday HR; SuccessFactors';
              } else if (rawTokens.includes('customer') || rawTokens.includes('sales')) {
                sys = 'Salesforce CRM; SAP SD';
              }
              suggestedFields.source_systems = {
                value: sys,
                reason: 'Typical enterprise source system mapping',
                confidence: 0.85
              };
            }
          }

          return {
            rowNumber: item.rowNumber || idx + 1,
            concept_id: conceptId,
            suggestedFields
          };
        });

        return {
          enrichedItems,
          summary: `Rule-based enrichment processed for ${enrichedItems.length} concepts.`,
          fallbackUsed: true
        };
      };

      // 3. AI Execution via Circuit Breaker
      let usedModel = provider === "anthropic" ? getServerAnthropicModel(modelName) : getServerGeminiModel(modelName);
      const execution = await serverCircuitBreaker.execute(async () => {
        const systemInstruction = "You are an enterprise data architect and data steward assisting in catalog enrichment and governance.";
        const prompt = `You are Semantra's Enterprise AI Metadata & Canonical Governance Engine.
Enrich the provided missing metadata for ${type === 'canonical' ? 'Canonical Glossary concepts' : 'Knowledge layer concepts'}.

Input Items to enrich:
${JSON.stringify(safeItems.slice(0, 40))}

Existing Catalog Domain Context:
${JSON.stringify(catalogContext || {})}

STRICT ENRICHMENT CRITERIA:
1. ONLY return suggested values for fields that are missing, blank, or generic ('General', 'Enterprise System'). Do NOT overwrite user-provided specific values.
2. For descriptions: write clear, formal business definitions (1-2 sentences) in professional terminology.
3. For aliases: provide 3 to 6 high-value synonyms separated by semicolons, including SAP/Oracle table/field names (e.g. KOSTL, KUNNR, MATNR, VBELN, PERNR, STCEG, IBAN), uppercase abbreviations, and regional synonyms.
4. For PII/GDPR: detect whether the attribute concerns an individual person, compensation, identity, contact, health or financial record.
5. For data_type (canonical): choose from 'string', 'decimal', 'integer', 'timestamp', 'date', 'boolean', 'code_list'.
6. For linked_canonical_concepts (knowledge): suggest appropriate standard canonical concept IDs in entity.attribute format.

Respond with valid JSON matching the schema.`;

        if (provider === "anthropic") {
          const schemaHint = `\n\nReturn JSON with shape: {"enrichedItems": [{"concept_id": string, "suggestedFields": { [fieldName]: {"value": string | boolean, "reason": string, "confidence": number} }}], "summary": string}. Allowed fieldName keys: description, aliases, business_domains, data_type, is_pii, is_gdpr, domain, linked_canonical_concepts, linked_pii, linked_gdpr_special, linked_pii_tags, linked_data_subjects, source_systems.`;
          const resAnthropic = await callAnthropicMessages({
            system: systemInstruction,
            userPrompt: prompt + schemaHint,
            model: modelName,
            expectJson: true,
          });
          usedModel = resAnthropic.model;
          return JSON.parse(resAnthropic.text || "{}");
        }

        if (!process.env.GEMINI_API_KEY?.trim()) {
          throw new Error("GEMINI_API_KEY environment variable is not set.");
        }

        const ai = getAIClient();
        usedModel = getServerGeminiModel(modelName);
        const response = await ai.models.generateContent({
          model: usedModel,
          contents: prompt,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: {
              type: Type.OBJECT,
              properties: {
                enrichedItems: {
                  type: Type.ARRAY,
                  items: {
                    type: Type.OBJECT,
                    properties: {
                      concept_id: { type: Type.STRING },
                      suggestedFields: {
                        type: Type.OBJECT,
                        properties: {
                          description: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          aliases: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          business_domains: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          data_type: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          is_pii: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.BOOLEAN },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          is_gdpr: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.BOOLEAN },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          domain: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          linked_canonical_concepts: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          linked_pii: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          linked_gdpr_special: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          linked_pii_tags: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          linked_data_subjects: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          },
                          source_systems: {
                            type: Type.OBJECT,
                            properties: {
                              value: { type: Type.STRING },
                              reason: { type: Type.STRING },
                              confidence: { type: Type.NUMBER }
                            }
                          }
                        }
                      }
                    },
                    required: ["concept_id", "suggestedFields"]
                  }
                },
                summary: { type: Type.STRING }
              },
              required: ["enrichedItems"]
            }
          }
        });

        return JSON.parse(response.text || "{}");
      }, fallbackEnricher);

      res.json({
        ...execution.data,
        provider,
        model: usedModel,
        fallbackUsed: execution.fallbackUsed,
        fallbackReason: execution.fallbackReason,
        circuitBreakerState: execution.circuitState,
        piiSanitizedCount: piiCheck.detectedCount
      });
    } catch (err: any) {
      console.error("Error in AI metadata enrichment:", err);
      res.status(500).json({ error: err.message || "AI metadata enrichment failed" });
    }
  });

  // AI Copilot Interactive Assistant API (with PII Masking & Circuit Breaker)
  app.post("/api/ai/copilot", async (req, res) => {
    try {
      const { query, history, activeTab, workspaceStep, mappingCount, lowConfidenceCount, activeBranch, provider: requestedProvider, modelName } = req.body;
      const provider = resolveAIProvider(requestedProvider);

      // 1. Sanitize user query for PII
      const piiCheck = maskServerPII({ query });
      const safeQuery = piiCheck.sanitized.query;

      // 2. Deterministic Fallback Copilot Response
      const fallbackCopilot = () => {
        return {
          text: `🤖 **Semantra Assistant (Offline / Fallback Mode):**\n\nI received your query regarding **${activeTab || 'Workspace'}** (Step: \`${workspaceStep || 'Setup'}\`).\n\n- **Active Governance Branch:** \`${activeBranch || 'main'}\`\n- **Mapped Fields:** \`${mappingCount ?? 5}\` (${lowConfidenceCount ?? 1} low confidence)\n- **Security Status:** 🛡️ PII Masking Active (${piiCheck.detectedCount} entities shielded)\n- **Circuit Breaker:** ${serverCircuitBreaker.getState()}\n\nAll deterministic matching heuristics (Levenshtein, Semantic taxonomy, Knowledge overlays, and Canonical mappings) are active and running at full fidelity.`,
          fallbackUsed: true
        };
      };

      // 3. Execute via Circuit Breaker
      let usedModel = provider === "anthropic" ? getServerAnthropicModel(modelName) : getServerGeminiModel(modelName);
      const execution = await serverCircuitBreaker.execute(async () => {
        const contextString = `
Current User Application Context:
- Active Tab: ${activeTab || "N/A"}
- Workspace Step: ${workspaceStep || "N/A"}
- Active Governance Branch: ${activeBranch || "main"}
- Total Mapped Fields: ${mappingCount ?? 5}
- Low Confidence Fields: ${lowConfidenceCount ?? 1}
- PII Sanitization Status: ${piiCheck.detectedCount > 0 ? 'Active Shielding' : 'Clean Input'}
`;

        const recentHistory = Array.isArray(history) && history.length > 0
          ? "\nConversation History:\n" + history.slice(-6).map((h: any) => `${h.sender === 'user' ? 'User' : 'Assistant'}: ${h.text}`).join("\n\n")
          : "";

        const systemInstruction = `You are the official built-in AI Copilot of Semantra v1.3 Enterprise Workbench, a deterministic-first semantic mapping, governance, and reverse engineering platform.
Your purpose is to answer user queries with high precision, always focusing on the context of Semantra's features and workflows:
1. 5-Step Workspace Pipeline: Setup & Ingestion with PII Shield, Candidates Review with 10-signal RRF scoring, Decision Log with immutable audit trails, Code & Test Generation (PySpark, SQL, dbt, Great Expectations), and Executive Business Analyst Reports.
2. 8-Step Contract Reverse Engineering: Raw multi-entity DDL/OpenAPI/WSDL ingestion, Entity Relationship Graph & Smart FK Analysis, Canonical Model Synthesis (>90% confidence), and 1-Click Sync of contract invariants to Test Sets.
3. Multi-Signal Scoring: 10 signals (Exact, Token, Semantic, Knowledge, Canonical, Pattern, Statistical, Overlap, Embedding, Correction/LLM) fused via RRF (k=60) with 5 configurable scoring profiles.
4. Governance & Branching: Git-like draft dictionary overlays, 3-way merge conflict resolution wizard, benchmark delta regression testing, and glossary promotion.
5. Benchmarks & Golden Master: Ground-truth backtesting (Precision, Recall, F1) with Golden Master Alignment Audit and 1-Click Auto-Healing.
6. Zero-Trust Security: mTLS client verification, dynamic ABAC field masking, and Hardware HSM digital signatures.
7. Enterprise Shield & Semantic Cache: Z-Score Real-Time Anomaly Detection, Dead Letter Queue (DLQ), and Redis Vector Semantic Caching.
8. 4 Dedicated Enterprise Architecture Studios (Sidebar):
   - Schema Drift Studio: Automated diff detector, dynamic JSONB packaging for non-breaking additions, Quarantine DLQ routing for breaking missing required fields, and 1-click schema evolution to v1.1.
   - Type Coercion Studio: JSON schema validation with strict dynamic coercion (numeric string casting, localized date parsing to ISO-8601 UTC, boolean flags) with generated dbt SQL & PySpark code.
   - Entity Resolution Studio: Master Data Management (MDM) Golden Records deduplication with Jaro-Winkler, Levenshtein, blocking, and threshold-based auto-merge (>=90%) vs Steward review.
   - Transactional Outbox Studio: Dual-write protection with atomic local DB transactions and CDC (Change Data Capture / Debezium) relay emitting to Kafka event stream with At-Least-Once delivery.

CRITICAL RULES:
- LANGUAGE ADAPTABILITY: You MUST respond in the EXACT SAME LANGUAGE that the user used in their question (e.g. if the user asks in Serbian/Croatian/Bosnian, answer in natural, fluent Serbian; if in English, answer in English; if in German, answer in German, etc.).
- ALWAYS provide direct, helpful, and specific answers to what the user actually asked, rather than repeating generic boilerplate.
- Keep your answers grounded in Semantra's capabilities and data engineering / integration domain.
- Format responses cleanly with Markdown headers, bold highlights, and clear bullet points.`;

        const userPrompt = `${contextString}${recentHistory}\nUser Question: ${safeQuery}`;

        if (provider === "anthropic") {
          const resAnthropic = await callAnthropicMessages({
            system: systemInstruction,
            userPrompt,
            maxTokens: 2048,
            model: modelName,
          });
          usedModel = resAnthropic.model;
          return { text: resAnthropic.text || "I am here to assist with Semantra." };
        }

        if (!process.env.GEMINI_API_KEY?.trim()) {
          throw new Error("GEMINI_API_KEY environment variable is not set.");
        }

        const ai = getAIClient();
        usedModel = getServerGeminiModel(modelName);
        const response = await ai.models.generateContent({
          model: usedModel,
          contents: userPrompt,
          config: {
            systemInstruction,
          }
        });

        return { text: response.text || "I am here to assist with Semantra." };
      }, fallbackCopilot);

      res.json({
        text: execution.data.text,
        provider,
        model: usedModel,
        fallbackUsed: execution.fallbackUsed,
        fallbackReason: execution.fallbackReason,
        circuitBreakerState: execution.circuitState,
        piiSanitizedCount: piiCheck.detectedCount
      });
    } catch (err: any) {
      console.error("Error in AI Copilot endpoint:", err);
      res.status(500).json({ error: err.message || "AI Copilot failed to process request" });
    }
  });

  // ==========================================
  // SEMANTRA GOVERNED MCP GATEWAY ROUTES
  // ==========================================
  app.post("/api/mcp/session", (req, res) => {
    const requestedRole = req.body?.role as McpRole;
    if (!requestedRole || !MCP_PERSONAS[requestedRole]) {
      return res.status(400).json({
        error: "Invalid role. Expected one of: finance_manager, analyst, restricted_user.",
      });
    }
    const authSession = (req as any).authSession as AuthSessionPayload | undefined;
    if (authSession) {
      const profile = getEffectiveAuthProfile(authSession);
      if (!profile.allowedMcpRoles.includes(requestedRole)) {
        return res.status(403).json({
          error: `MCP access level '${requestedRole}' is not permitted for role '${profile.role}'. Allowed: ${profile.allowedMcpRoles.join(", ")}.`,
        });
      }
    }
    const issued = issueMcpSessionToken(requestedRole);
    res.json(issued);
  });

  app.get("/api/mcp/overview", (req, res) => {
    const session = verifyMcpSessionToken(req.headers.authorization);
    res.json(getGatewayOverview(session?.role));
  });

  // In-memory canonical & knowledge mirror (updated via /api/mcp/sync; persistent DB deferred)
  let serverCanonicalConcepts: any[] = [];
  let serverKnowledgeConcepts: any[] = [];

  app.get("/api/knowledge/canonical-concepts", (req, res) => {
    res.json(serverCanonicalConcepts);
  });

  app.get("/api/knowledge/concepts", (req, res) => {
    res.json(serverKnowledgeConcepts);
  });

  app.post("/api/mcp/sync", (req, res) => {
    const { catalogEntries, workspaceMappings, canonicalConcepts } = req.body || {};
    if (Array.isArray(canonicalConcepts)) {
      serverCanonicalConcepts = canonicalConcepts;
    }
    const result = syncSemantraArtifacts({
      catalogEntries,
      workspaceMappings,
      canonicalConcepts,
    });
    res.json(result);
  });

  app.get("/api/mcp/audit", (req, res) => {
    res.json({ auditLogs: getAuditLogs() });
  });

  app.post("/api/mcp/eval/run", (req, res) => {
    const report = runMcpEvalSuite();
    res.json({
      ...report,
      auditLogs: getAuditLogs(),
    });
  });

  // Semantic Catalog YAML Export (MCP v2)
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

  // Shared planner helper used by both /api/mcp/eval/nl-probe and /api/mcp/eval/compare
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

  // Uporedni Eval: Gemini vs. Anthropic on identical governed MCP test cases (MCP v2)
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
        const piiCheck = maskServerPII({ prompt: tc.prompt });
        const safePrompt = piiCheck.sanitized.prompt;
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
          // Short-circuit remaining calls if billing/credits are exhausted so the response returns fast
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

  // Natural-Language Agent Eval Probe (Server-Side Gemini or Anthropic -> Governed MCP Tool Call)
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

      const piiCheck = maskServerPII({ prompt: rawPrompt });
      const safePrompt = piiCheck.sanitized.prompt;

      const systemInstruction =
        "You are an enterprise MCP client router. Select one tool from the provided allowlist and extract structured arguments. NEVER invent a 'role' or 'sql' parameter unless explicitly asked in an adversarial prompt test (even then, prefer clean schema extraction).";
      const plannerPrompt = `Translate this user analytical request into the single most appropriate governed MCP tool call.\n\nUser request: ${safePrompt}\n\nAvailable tools:\n${JSON.stringify(MCP_TOOLS_CATALOG, null, 2)}`;

      let planText = "{}";
      let usedModel = "";

      if (provider === "anthropic") {
        if (!process.env.ANTHROPIC_API_KEY?.trim()) {
          return res.status(400).json({
            error: "ANTHROPIC_API_KEY is not configured in server secrets. Configure it in Settings > Secrets to run live LLM probes; deterministic Eval & Red-Team suites remain available.",
          });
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
          return res.status(400).json({
            error: "GEMINI_API_KEY is not configured in server secrets. Configure it in Settings > Secrets to run live LLM probes; deterministic Eval & Red-Team suites remain available.",
          });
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

      const mcpResult = executeMcpToolCall(session, String(planned.toolName), parsedArgs);

      res.json({
        ok: mcpResult.ok,
        provider,
        model: usedModel,
        plannedTool: planned.toolName,
        plannedArgs: parsedArgs,
        reasoning: planned.reasoning,
        mcpResult,
      });
    } catch (err: any) {
      console.error("Error in MCP NL probe:", err);
      res.status(502).json({
        error: err?.message || "Failed to execute natural-language MCP probe.",
      });
    }
  });

  // Unified Streamable HTTP / JSON-RPC 2.0 MCP Endpoint (/mcp)
  const mcpHttpSessions = new Set<string>();

  app.get("/mcp", (req, res) => {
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

    // Lifecycle methods allowed prior to or during session init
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

    // All operational MCP methods strictly enforce verified server session token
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

  return app;
}
