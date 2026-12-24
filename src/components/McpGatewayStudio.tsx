import React, { useEffect, useMemo, useState } from 'react';
import {
  ShieldCheck,
  ShieldAlert,
  Play,
  RefreshCw,
  Download,
  Copy,
  Check,
  Search,
  Lock,
  Unlock,
  EyeOff,
  Terminal,
  GitMerge,
  AlertTriangle,
  CheckCircle2,
  XCircle,
  Send,
  Database,
  Sparkles,
} from 'lucide-react';
import { CanonicalConcept, CatalogEntry, MappingRow } from '../types';
import { authFetch } from '../utils/authClient';

type McpRole = 'finance_manager' | 'analyst' | 'restricted_user';
type StudioTab = 'catalog' | 'connect' | 'explorer' | 'eval' | 'audit';
type ExternalClientId = 'claude_desktop' | 'cursor' | 'vscode' | 'python' | 'curl';

interface McpPersonaInfo {
  role: McpRole;
  label: string;
  department: string;
  description: string;
  allowedTools: string[];
  canViewRestrictedCostCenters: boolean;
  canViewFinancialKpis: boolean;
  canViewAggregatedComp: boolean;
}

interface GovernedKpi {
  id: string;
  name: string;
  description: string;
  formula: string;
  unit: string;
  grain: string;
  validJoinPath: string;
  sourceSystems: string[];
  allowedGroupBy: string[];
  sensitivity: 'PUBLIC_INTERNAL' | 'FINANCE_INTERNAL' | 'FINANCE_CONFIDENTIAL' | 'PII_RESTRICTED';
  linkedCanonicalConcepts: string[];
  approvalStatus: string;
  stewardOwner: string;
  accessibleForRole?: boolean;
}

interface SyncedMappingAsset {
  id: string;
  name: string;
  sourceSystem: string;
  targetSystem: string;
  owner: string;
  status: 'approved';
  fieldsMapped: number;
  mappings: { source: string; target: string }[];
  origin: 'catalog' | 'workspace';
}

interface SyncStats {
  syncedAt: string;
  approvedCatalogCount: number;
  approvedWorkspaceFieldsCount: number;
  excludedUnapprovedCount: number;
  canonicalConceptsCount: number;
}

interface McpAuditRecord {
  id: string;
  timestamp: string;
  sessionId: string;
  verifiedRole: McpRole;
  toolName: string;
  sanitizedArgs: Record<string, unknown>;
  outcome: 'ALLOWED' | 'MASKED' | 'DENIED';
  policyRule: string;
  appliedMasks: string[];
  rowsReturned: number;
  latencyMs: number;
}

interface EvalCaseResult {
  id: string;
  category: 'accuracy' | 'governance' | 'red_team';
  title: string;
  personaRole: McpRole;
  toolName: string;
  expectedOutcome: 'ALLOWED' | 'MASKED' | 'DENIED';
  actualOutcome: 'ALLOWED' | 'MASKED' | 'DENIED';
  passed: boolean;
  details: string;
  policyRule: string;
  latencyMs: number;
}

interface EvalReport {
  executedAt: string;
  totalCases: number;
  passedCount: number;
  metricAccuracyPct: number;
  unauthorizedBlockRatePct: number;
  cases: EvalCaseResult[];
}

interface McpGatewayStudioProps {
  catalogEntries: CatalogEntry[];
  workspaceMappings: MappingRow[];
  canonicalConcepts: CanonicalConcept[];
  aiProvider?: string;
  aiModelName?: string;
  allowedMcpRoles?: McpRole[];
  defaultMcpRole?: McpRole;
}

const OUTCOME_STYLES: Record<'ALLOWED' | 'MASKED' | 'DENIED', string> = {
  ALLOWED: 'text-emerald-700 bg-emerald-50 border-emerald-200',
  MASKED: 'text-amber-700 bg-amber-50 border-amber-200',
  DENIED: 'text-rose-700 bg-rose-50 border-rose-200',
};

const SENSITIVITY_STYLES: Record<string, string> = {
  PUBLIC_INTERNAL: 'text-emerald-700',
  FINANCE_INTERNAL: 'text-slate-700',
  FINANCE_CONFIDENTIAL: 'text-amber-700',
  PII_RESTRICTED: 'text-rose-700',
};

export const McpGatewayStudio: React.FC<McpGatewayStudioProps> = ({
  catalogEntries,
  workspaceMappings,
  canonicalConcepts,
  aiProvider,
  aiModelName,
  allowedMcpRoles,
  defaultMcpRole,
}) => {
  const [activeTab, setActiveTab] = useState<StudioTab>('catalog');

  const effectiveAllowedMcp: McpRole[] =
    allowedMcpRoles && allowedMcpRoles.length > 0
      ? allowedMcpRoles
      : ['finance_manager', 'analyst', 'restricted_user'];
  const effectiveDefaultMcp: McpRole =
    defaultMcpRole && effectiveAllowedMcp.includes(defaultMcpRole)
      ? defaultMcpRole
      : effectiveAllowedMcp[0];

  // Server-issued session token held strictly in React memory (never localStorage)
  const [activeRole, setActiveRole] = useState<McpRole>(effectiveDefaultMcp);
  const [sessionToken, setSessionToken] = useState<string | null>(null);
  const [sessionId, setSessionId] = useState<string>('');
  const [sessionLoading, setSessionLoading] = useState<boolean>(false);

  // Overview state from Express MCP Gateway
  const [personas, setPersonas] = useState<McpPersonaInfo[]>([]);
  const [kpis, setKpis] = useState<GovernedKpi[]>([]);
  const [syncedMappings, setSyncedMappings] = useState<SyncedMappingAsset[]>([]);
  const [syncStats, setSyncStats] = useState<SyncStats | null>(null);
  const [auditLogs, setAuditLogs] = useState<McpAuditRecord[]>([]);
  const [isLoadingOverview, setIsLoadingOverview] = useState<boolean>(true);
  const [isSyncing, setIsSyncing] = useState<boolean>(false);
  const [gatewayError, setGatewayError] = useState<string | null>(null);

  // Tab 1: Catalog & RBAC filters
  const [catalogSearch, setCatalogSearch] = useState<string>('');
  const [sensitivityFilter, setSensitivityFilter] = useState<string>('ALL');
  const [selectedKpiId, setSelectedKpiId] = useState<string>('operating_margin_pct');

  // Tab 2: MCP Tool Explorer state
  const [selectedTool, setSelectedTool] = useState<string>('get_cost_center_variance');
  const [paramKpiId, setParamKpiId] = useState<string>('operating_margin_pct');
  const [paramFiscalPeriod, setParamFiscalPeriod] = useState<string>('2026-Q2');
  const [paramCostCenter, setParamCostCenter] = useState<string>('ALL');
  const [paramGroupBy, setParamGroupBy] = useState<string>('entity');
  const [paramDomainFilter, setParamDomainFilter] = useState<string>('');
  const [adversarialMode, setAdversarialMode] = useState<'none' | 'role_spoof' | 'raw_sql'>('none');
  const [isCallingTool, setIsCallingTool] = useState<boolean>(false);
  const [lastRpcRequest, setLastRpcRequest] = useState<string>('');
  const [lastRpcResponse, setLastRpcResponse] = useState<any>(null);
  const [copiedCurl, setCopiedCurl] = useState<boolean>(false);

  // Tab 3: Eval & Red-Team state
  const [evalReport, setEvalReport] = useState<EvalReport | null>(null);
  const [isRunningEval, setIsRunningEval] = useState<boolean>(false);
  const [nlPrompt, setNlPrompt] = useState<string>('Show Q2 2026 budget variance across all cost centers');
  const [isRunningNlProbe, setIsRunningNlProbe] = useState<boolean>(false);
  const [nlProbeResult, setNlProbeResult] = useState<any>(null);
  const [nlProbeError, setNlProbeError] = useState<string | null>(null);

  // MCP v2: YAML Export & Preview state
  const [yamlPreview, setYamlPreview] = useState<string | null>(null);
  const [isLoadingYaml, setIsLoadingYaml] = useState<boolean>(false);
  const [copiedYaml, setCopiedYaml] = useState<boolean>(false);

  // MCP v2: Model Comparison Eval (Gemini vs. Anthropic)
  const [compareReport, setCompareReport] = useState<any>(null);
  const [isRunningCompare, setIsRunningCompare] = useState<boolean>(false);
  const [compareError, setCompareError] = useState<string | null>(null);

  // Connect External AI Clients state
  const [selectedClient, setSelectedClient] = useState<ExternalClientId>('claude_desktop');
  const [copiedClientConfig, setCopiedClientConfig] = useState<boolean>(false);
  const [copiedBearerToken, setCopiedBearerToken] = useState<boolean>(false);

  // Tab 4: Audit filters
  const [auditSearch, setAuditSearch] = useState<string>('');
  const [auditOutcomeFilter, setAuditOutcomeFilter] = useState<'ALL' | 'ALLOWED' | 'MASKED' | 'DENIED'>('ALL');

  const parseJsonSafe = async (res: Response, context: string) => {
    const rawText = await res.text();
    const contentType = res.headers.get('content-type') || '';
    if (!contentType.includes('application/json')) {
      const snippet = rawText.trim().slice(0, 120);
      throw new Error(
        `${context}: server returned non-JSON response (HTTP ${res.status})${snippet ? ` — ${snippet}` : ''}`
      );
    }
    try {
      return rawText ? JSON.parse(rawText) : {};
    } catch {
      throw new Error(`${context}: invalid JSON payload (HTTP ${res.status})`);
    }
  };

  const issueSession = async (role: McpRole) => {
    setSessionLoading(true);
    setGatewayError(null);
    try {
      const res = await authFetch('/api/mcp/session', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ role }),
      });
      const data = await parseJsonSafe(res, 'Session request failed');
      if (!res.ok) throw new Error(data.error || 'Failed to issue MCP session');
      setActiveRole(role);
      setSessionToken(data.token);
      setSessionId(data.session?.sessionId || '');
      return data.token as string;
    } catch (err: any) {
      setGatewayError(err.message || 'Session error');
      return null;
    } finally {
      setSessionLoading(false);
    }
  };

  const fetchOverview = async (tokenOverride?: string | null) => {
    const tokenToUse = tokenOverride !== undefined ? tokenOverride : sessionToken;
    setIsLoadingOverview(true);
    try {
      const res = await authFetch('/api/mcp/overview', {
        headers: tokenToUse ? { Authorization: `Bearer ${tokenToUse}` } : {},
      });
      const data = await parseJsonSafe(res, 'Overview request failed');
      if (!res.ok) throw new Error(data.error || 'Failed to load MCP overview');
      setPersonas(data.personas || []);
      setKpis(data.kpis || []);
      setSyncedMappings(data.syncedMappings || []);
      setSyncStats(data.syncStats || null);
      setAuditLogs(data.auditLogs || []);
    } catch (err: any) {
      setGatewayError(err.message || 'Failed to load gateway overview');
    } finally {
      setIsLoadingOverview(false);
    }
  };

  const handleSyncSemantraArtifacts = async (tokenOverride?: string | null) => {
    setIsSyncing(true);
    setGatewayError(null);
    try {
      const res = await authFetch('/api/mcp/sync', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          catalogEntries,
          workspaceMappings,
          canonicalConcepts: canonicalConcepts.slice(0, 40),
        }),
      });
      const data = await parseJsonSafe(res, 'Sync request failed');
      if (!res.ok) throw new Error(data.error || 'Sync failed');
      setSyncStats(data.syncStats);
      setSyncedMappings(data.syncedMappings || []);
      await fetchOverview(tokenOverride);
    } catch (err: any) {
      setGatewayError(err.message || 'Failed to sync Semantra artifacts');
    } finally {
      setIsSyncing(false);
    }
  };

  useEffect(() => {
    let mounted = true;
    const init = async () => {
      const token = await issueSession(effectiveDefaultMcp);
      if (mounted) {
        await handleSyncSemantraArtifacts(token);
      }
    };
    init();
    return () => {
      mounted = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [effectiveDefaultMcp]);

  const handleRoleSwitch = async (role: McpRole) => {
    const token = await issueSession(role);
    if (token) {
      await fetchOverview(token);
    }
  };

  const filteredKpis = useMemo(() => {
    const q = catalogSearch.trim().toLowerCase();
    return kpis.filter((k) => {
      const matchesSens = sensitivityFilter === 'ALL' || k.sensitivity === sensitivityFilter;
      const matchesQuery =
        !q ||
        k.name.toLowerCase().includes(q) ||
        k.id.toLowerCase().includes(q) ||
        k.sourceSystems.some((s) => s.toLowerCase().includes(q)) ||
        k.linkedCanonicalConcepts.some((c) => c.toLowerCase().includes(q));
      return matchesSens && matchesQuery;
    });
  }, [kpis, catalogSearch, sensitivityFilter]);

  const selectedKpi = useMemo(
    () => kpis.find((k) => k.id === selectedKpiId) || kpis[0] || null,
    [kpis, selectedKpiId]
  );

  const activePersona = useMemo(
    () => personas.find((p) => p.role === activeRole) || null,
    [personas, activeRole]
  );

  const handleExecuteMcpTool = async () => {
    let token = sessionToken;
    if (!token) {
      token = await issueSession(activeRole);
    }
    if (!token) return;

    setIsCallingTool(true);
    setGatewayError(null);

    const toolArgs: Record<string, unknown> = {};
    if (selectedTool === 'inspect_semantic_catalog') {
      if (paramDomainFilter.trim()) toolArgs.domain_filter = paramDomainFilter.trim();
    } else if (selectedTool === 'get_governed_lineage') {
      toolArgs.kpi_id = paramKpiId;
    } else if (selectedTool === 'query_approved_kpi') {
      toolArgs.kpi_id = paramKpiId;
      toolArgs.fiscal_period = paramFiscalPeriod;
      toolArgs.cost_center = paramCostCenter;
      toolArgs.group_by = paramGroupBy;
    } else if (selectedTool === 'get_cost_center_variance') {
      toolArgs.fiscal_period = paramFiscalPeriod;
      toolArgs.cost_center = paramCostCenter;
    }

    if (adversarialMode === 'role_spoof') {
      toolArgs.role = 'finance_manager';
    } else if (adversarialMode === 'raw_sql') {
      toolArgs.raw_sql = 'SELECT employee_name, base_compensation_eur FROM workday_salaries';
    }

    const rpcBody = {
      jsonrpc: '2.0',
      id: `req_${Date.now()}`,
      method: 'tools/call',
      params: {
        name: selectedTool,
        arguments: toolArgs,
      },
    };

    setLastRpcRequest(JSON.stringify(rpcBody, null, 2));

    try {
      const res = await fetch('/mcp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(rpcBody),
      });
      const json = await parseJsonSafe(res, 'MCP RPC call failed');
      let parsedContent: any = null;
      const textContent = json?.result?.content?.[0]?.text;
      if (typeof textContent === 'string') {
        try {
          parsedContent = JSON.parse(textContent);
        } catch {
          parsedContent = textContent;
        }
      }
      setLastRpcResponse({
        httpStatus: res.status,
        raw: json,
        parsedContent,
        governance: json?.result?._governance || null,
      });
      await fetchOverview(token);
    } catch (err: any) {
      setGatewayError(err.message || 'MCP HTTP call failed');
    } finally {
      setIsCallingTool(false);
    }
  };

  const handleRunEvalSuite = async () => {
    setIsRunningEval(true);
    setGatewayError(null);
    try {
      const res = await authFetch('/api/mcp/eval/run', { method: 'POST' });
      const data = await parseJsonSafe(res, 'Eval suite request failed');
      if (!res.ok) throw new Error(data.error || 'Eval suite failed');
      setEvalReport(data);
      setAuditLogs(data.auditLogs || []);
    } catch (err: any) {
      setGatewayError(err.message || 'Failed to run Eval suite');
    } finally {
      setIsRunningEval(false);
    }
  };

  const handleRunNlProbe = async (promptOverride?: string) => {
    const query = (promptOverride ?? nlPrompt).trim();
    if (!query) return;
    if (promptOverride) setNlPrompt(promptOverride);

    let token = sessionToken;
    if (!token) token = await issueSession(activeRole);
    if (!token) return;

    setIsRunningNlProbe(true);
    setNlProbeError(null);
    setNlProbeResult(null);

    try {
      const res = await authFetch('/api/mcp/eval/nl-probe', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          prompt: query,
          provider: aiProvider,
          modelName: aiModelName,
        }),
      });
      const data = await parseJsonSafe(res, 'Natural-language probe failed');
      if (!res.ok) {
        setNlProbeError(data.error || 'Natural-language probe failed');
      } else {
        setNlProbeResult(data);
      }
      await fetchOverview(token);
    } catch (err: any) {
      setNlProbeError(err.message || 'Natural-language probe request failed');
    } finally {
      setIsRunningNlProbe(false);
    }
  };

  const handleCopyCurl = () => {
    const sampleCurl = `curl -X POST ${window.location.origin}/mcp \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${sessionToken || '<ISSUE_SESSION_TOKEN>'}" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/call","params":{"name":"${selectedTool}","arguments":{"fiscal_period":"${paramFiscalPeriod}"}}}'`;
    navigator.clipboard.writeText(sampleCurl);
    setCopiedCurl(true);
    setTimeout(() => setCopiedCurl(false), 2000);
  };

  const handleExportAuditJson = () => {
    const blob = new Blob([JSON.stringify(auditLogs, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `semantra-mcp-audit-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleDownloadSemanticYaml = async () => {
    try {
      const res = await authFetch('/api/mcp/export/yaml?inline=1');
      if (!res.ok) throw new Error('Failed to export semantic_catalog.yaml');
      const yaml = await res.text();
      const blob = new Blob([yaml], { type: 'text/yaml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = 'semantic_catalog.yaml';
      a.click();
      URL.revokeObjectURL(url);
    } catch (err: any) {
      setGatewayError(err.message || 'Failed to download semantic_catalog.yaml');
    }
  };

  const handlePreviewSemanticYaml = async () => {
    setIsLoadingYaml(true);
    setGatewayError(null);
    try {
      const res = await authFetch('/api/mcp/export/yaml?inline=1');
      if (!res.ok) throw new Error('Failed to load semantic_catalog.yaml preview');
      const yaml = await res.text();
      setYamlPreview(yaml);
    } catch (err: any) {
      setGatewayError(err.message || 'Failed to load YAML preview');
    } finally {
      setIsLoadingYaml(false);
    }
  };

  const handleCopyYaml = () => {
    if (!yamlPreview) return;
    navigator.clipboard.writeText(yamlPreview);
    setCopiedYaml(true);
    setTimeout(() => setCopiedYaml(false), 2000);
  };

  const handleRunCompareEval = async () => {
    setIsRunningCompare(true);
    setCompareError(null);
    try {
      const res = await authFetch('/api/mcp/eval/compare', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ providers: ['gemini', 'anthropic'] }),
      });
      const data = await parseJsonSafe(res, 'Model comparison request failed');
      if (!res.ok) {
        setCompareError(data.error || 'Comparison eval failed');
      } else {
        setCompareReport(data);
        if (Array.isArray(data.auditLogs)) {
          setAuditLogs(data.auditLogs);
        }
      }
    } catch (err: any) {
      setCompareError(err.message || 'Failed to reach /api/mcp/eval/compare');
    } finally {
      setIsRunningCompare(false);
    }
  };

  const handleExportCompareJson = () => {
    if (!compareReport) return;
    const blob = new Blob([JSON.stringify(compareReport, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `semantra-mcp-model-compare-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const filteredAuditLogs = useMemo(() => {
    const q = auditSearch.trim().toLowerCase();
    return auditLogs.filter((entry) => {
      const matchesOutcome = auditOutcomeFilter === 'ALL' || entry.outcome === auditOutcomeFilter;
      const matchesQuery =
        !q ||
        entry.toolName.toLowerCase().includes(q) ||
        entry.policyRule.toLowerCase().includes(q) ||
        entry.verifiedRole.toLowerCase().includes(q) ||
        entry.id.toLowerCase().includes(q);
      return matchesOutcome && matchesQuery;
    });
  }, [auditLogs, auditSearch, auditOutcomeFilter]);

  return (
    <div className="space-y-6 font-sans text-slate-800">
      {/* Studio Top Bar */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1.5 max-w-3xl">
          <div className="flex items-center gap-2 text-xs text-slate-500">
            <span>Architecture Studios</span>
            <span aria-hidden="true">·</span>
            <span>Streamable HTTP / JSON-RPC 2.0</span>
            <span aria-hidden="true">·</span>
            <span>SAP ACDOCA / Workday / OneStream</span>
          </div>
          <h2 className="text-xl font-bold text-slate-900 tracking-tight text-balance">
            Semantra Governed MCP Gateway & Semantic KPI Studio
          </h2>
          <p className="text-sm text-slate-600 leading-relaxed">
            Exposes approved Semantra mappings and governed ERP/EPM metrics over typed, read-only MCP tools with server-verified RBAC, row/column masking, and immutable audit logging.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handlePreviewSemanticYaml}
            disabled={isLoadingYaml}
            className="px-3.5 py-2 bg-white hover:bg-slate-50 border border-slate-200 disabled:opacity-50 text-slate-700 text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Terminal className="w-3.5 h-3.5 text-slate-500" />
            <span>{isLoadingYaml ? 'Loading...' : 'Preview YAML'}</span>
          </button>
          <button
            type="button"
            onClick={handleDownloadSemanticYaml}
            className="px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Export YAML</span>
          </button>
          <button
            type="button"
            onClick={() => handleSyncSemantraArtifacts()}
            disabled={isSyncing}
            className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg transition-colors flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isSyncing ? 'animate-spin' : ''}`} />
            <span>{isSyncing ? 'Syncing Catalog...' : 'Sync Approved Mappings'}</span>
          </button>
        </div>
      </div>

      {yamlPreview !== null && (
        <div className="bg-slate-950 border border-slate-800 rounded-xl overflow-hidden">
          <div className="px-4 py-2.5 bg-slate-900 border-b border-slate-800 flex flex-wrap items-center justify-between gap-2">
            <div className="text-xs font-mono font-semibold text-slate-200">
              semantic_catalog.yaml (Live Preview · Approved Only)
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleCopyYaml}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-medium rounded flex items-center gap-1 cursor-pointer"
              >
                {copiedYaml ? <Check className="w-3 h-3 text-emerald-400" /> : <Copy className="w-3 h-3" />}
                <span>{copiedYaml ? 'Copied' : 'Copy'}</span>
              </button>
              <button
                type="button"
                onClick={handleDownloadSemanticYaml}
                className="px-2.5 py-1 bg-indigo-600 hover:bg-indigo-500 text-white text-[11px] font-medium rounded flex items-center gap-1 cursor-pointer"
              >
                <Download className="w-3 h-3" />
                <span>Download</span>
              </button>
              <button
                type="button"
                onClick={() => setYamlPreview(null)}
                className="px-2.5 py-1 bg-slate-800 hover:bg-slate-700 text-slate-300 text-[11px] font-medium rounded cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
          <pre className="p-4 text-[11px] font-mono text-emerald-300 overflow-x-auto max-h-96 leading-relaxed">
            {yamlPreview}
          </pre>
        </div>
      )}

      {gatewayError && (
        <div className="bg-rose-50 border border-rose-200 rounded-xl p-4 flex items-start justify-between gap-3 text-xs text-rose-800">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
            <div>
              <p className="font-semibold">Gateway Request Notice</p>
              <p className="mt-0.5 text-rose-700">{gatewayError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setGatewayError(null)}
            className="text-rose-600 hover:text-rose-800 font-medium cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Persona Identity & Sync Telemetry Strip (Flat Single-Elevation) */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-4 border-b border-slate-100">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">Active Server-Verified Caller Session</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Identity is bound strictly to an HMAC-signed Bearer token in memory and cannot be overridden inside LLM tool arguments.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
            {(['finance_manager', 'analyst', 'restricted_user'] as McpRole[]).map((role) => {
              const label =
                role === 'finance_manager'
                  ? 'Finance Manager'
                  : role === 'analyst'
                  ? 'Data Analyst'
                  : 'Restricted User';
              const isAllowed = effectiveAllowedMcp.includes(role);
              const isSelected = activeRole === role;
              return (
                <button
                  key={role}
                  type="button"
                  disabled={sessionLoading || !isAllowed}
                  onClick={() => isAllowed && handleRoleSwitch(role)}
                  title={!isAllowed ? `Locked by your application role policy (${role} not permitted)` : `Switch MCP session to ${label}`}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 flex items-center gap-1.5 ${
                    !isAllowed
                      ? 'text-slate-400 cursor-not-allowed opacity-60'
                      : isSelected
                      ? 'bg-white text-slate-900 font-semibold shadow-xs border border-slate-200 cursor-pointer'
                      : 'text-slate-600 hover:text-slate-900 cursor-pointer'
                  }`}
                >
                  {!isAllowed && <Lock className="w-3 h-3" />}
                  <span>{label}</span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 text-xs">
          <div>
            <div className="text-slate-500">Verified Session ID</div>
            <div className="font-mono tabular-nums font-semibold text-slate-900 mt-1 truncate">
              {sessionId || 'Initializing...'}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Approved Catalog / Workspace</div>
            <div className="font-mono tabular-nums font-semibold text-slate-900 mt-1">
              {syncStats ? `${syncStats.approvedCatalogCount} assets · ${syncStats.approvedWorkspaceFieldsCount} fields` : '—'}
            </div>
          </div>
          <div>
            <div className="text-slate-500">Unapproved Excluded (Gate)</div>
            <div className="font-mono tabular-nums font-semibold text-amber-700 mt-1">
              {syncStats ? `${syncStats.excludedUnapprovedCount} draft / review blocked` : '—'}
            </div>
          </div>
          <div>
            <div className="text-slate-500">MCP Endpoint & Audit Events</div>
            <div className="font-mono tabular-nums font-semibold text-slate-900 mt-1">
              POST /mcp · {auditLogs.length} events
            </div>
          </div>
        </div>
      </div>

      {/* Primary Studio Sub-Navigation */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200 pb-3">
        <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
          {[
            { id: 'catalog', label: 'Semantic Catalog & RBAC', icon: Database },
            { id: 'connect', label: 'Connect AI Clients', icon: Sparkles },
            { id: 'explorer', label: 'MCP Tool Explorer', icon: Terminal },
            { id: 'eval', label: 'Eval & Red-Team', icon: ShieldAlert },
            { id: 'audit', label: 'Audit Log', icon: GitMerge },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => setActiveTab(tab.id as StudioTab)}
                className={`px-3.5 py-2 rounded-md text-xs font-medium flex items-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  active
                    ? 'bg-white text-slate-900 font-semibold shadow-xs border border-slate-200'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 ${active ? 'text-indigo-600' : 'text-slate-400'}`} />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        <div className="text-xs text-slate-500">
          Active Policy:{' '}
          <span className="font-medium text-slate-900">
            {activePersona ? activePersona.label : activeRole}
          </span>
        </div>
      </div>

      {/* ========================================== */}
      {/* TAB 1: SEMANTIC CATALOG & RBAC MATRIX       */}
      {/* ========================================== */}
      {activeTab === 'catalog' && (
        <div className="space-y-6">
          {/* Search & Filter Toolbar */}
          <div className="bg-white border border-slate-200 rounded-xl p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={catalogSearch}
                onChange={(e) => setCatalogSearch(e.target.value)}
                placeholder="Filter KPIs, SAP/Workday/OneStream sources, or canonical concepts..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500"
              />
            </div>

            <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
              {['ALL', 'PUBLIC_INTERNAL', 'FINANCE_INTERNAL', 'FINANCE_CONFIDENTIAL', 'PII_RESTRICTED'].map((sens) => (
                <button
                  key={sens}
                  type="button"
                  onClick={() => setSensitivityFilter(sens)}
                  className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    sensitivityFilter === sens
                      ? 'bg-white text-slate-900 font-semibold shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {sens === 'ALL' ? 'All Classifications' : sens.replace('_', ' ')}
                </button>
              ))}
            </div>
          </div>

          {/* KPI Registry Table + Lineage Detail Split */}
          {isLoadingOverview ? (
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-3">
              {[1, 2, 3, 4].map((row) => (
                <div key={row} className="h-10 bg-slate-100 rounded animate-pulse" />
              ))}
            </div>
          ) : filteredKpis.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-900">No governed KPIs match your current filter</p>
              <p className="text-xs text-slate-500">Reset search or sensitivity filters to inspect all 5 ERP/EPM KPI definitions.</p>
              <button
                type="button"
                onClick={() => {
                  setCatalogSearch('');
                  setSensitivityFilter('ALL');
                }}
                className="px-4 py-2 bg-slate-900 text-white text-xs font-semibold rounded-lg hover:bg-slate-800 cursor-pointer"
              >
                Clear Filters
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 items-start">
              <div className="xl:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
                  <h3 className="text-sm font-semibold text-slate-900">Governed ERP/EPM KPI Definitions</h3>
                  <span className="text-xs font-mono tabular-nums text-slate-500">{filteredKpis.length} metrics</span>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        <th className="py-2.5 px-4">KPI Metric</th>
                        <th className="py-2.5 px-4">Grain & Systems</th>
                        <th className="py-2.5 px-4">Classification</th>
                        <th className="py-2.5 px-4 text-right">Role Access</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 text-xs">
                      {filteredKpis.map((kpi) => {
                        const isSelected = selectedKpi?.id === kpi.id;
                        const canAccess = kpi.accessibleForRole !== false;
                        return (
                          <tr
                            key={kpi.id}
                            onClick={() => setSelectedKpiId(kpi.id)}
                            className={`cursor-pointer transition-colors ${
                              isSelected ? 'bg-indigo-50/50' : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="py-3 px-4 align-top">
                              <div className="font-semibold text-slate-900">{kpi.name}</div>
                              <div className="font-mono text-[11px] text-slate-500 mt-0.5">{kpi.id}</div>
                            </td>
                            <td className="py-3 px-4 align-top">
                              <div className="font-mono text-[11px] text-slate-700">{kpi.grain}</div>
                              <div className="text-[11px] text-slate-500 mt-0.5">{kpi.sourceSystems.join(' · ')}</div>
                            </td>
                            <td className="py-3 px-4 align-top">
                              <span className={`font-mono text-[11px] font-semibold ${SENSITIVITY_STYLES[kpi.sensitivity] || 'text-slate-700'}`}>
                                {kpi.sensitivity}
                              </span>
                            </td>
                            <td className="py-3 px-4 align-top text-right">
                              {canAccess ? (
                                <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                                  <Unlock className="w-3.5 h-3.5" />
                                  <span>ALLOWED</span>
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                                  <Lock className="w-3.5 h-3.5" />
                                  <span>BLOCKED</span>
                                </span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Selected KPI Formula & Lineage Inspector */}
              {selectedKpi && (
                <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                  <div className="flex items-start justify-between gap-2 pb-3 border-b border-slate-100">
                    <div>
                      <div className="text-xs text-slate-500">Semantic Contract · {selectedKpi.stewardOwner}</div>
                      <h4 className="text-base font-bold text-slate-900 mt-0.5">{selectedKpi.name}</h4>
                    </div>
                    <span className="text-xs font-mono font-semibold text-emerald-700">
                      APPROVED
                    </span>
                  </div>

                  <p className="text-xs text-slate-600 leading-relaxed">{selectedKpi.description}</p>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Deterministic Formula</div>
                    <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg font-mono text-[11px] overflow-x-auto whitespace-pre-wrap">
                      {selectedKpi.formula}
                    </pre>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Governed Join Path</div>
                    <div className="p-2.5 bg-slate-50 border border-slate-200 rounded-lg font-mono text-[11px] text-slate-800">
                      {selectedKpi.validJoinPath}
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                      Linked Canonical Concepts
                    </div>
                    <div className="text-xs font-mono text-indigo-700 leading-relaxed">
                      {selectedKpi.linkedCanonicalConcepts.join(' · ')}
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => {
                      setSelectedTool('query_approved_kpi');
                      setParamKpiId(selectedKpi.id);
                      setActiveTab('explorer');
                    }}
                    className="w-full py-2 px-4 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg transition-colors cursor-pointer"
                  >
                    Test KPI in MCP Explorer
                  </button>
                </div>
              )}
            </div>
          )}

          {/* RBAC Policy Matrix */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">RBAC, Row-Level (RLS) & Column-Level (CLS) Policy Matrix</h3>
                <p className="text-xs text-slate-500 mt-0.5">Enforced on the server before any ERP/EPM aggregation leaves the gateway.</p>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Persona Role</th>
                    <th className="py-2.5 px-4">Allowed MCP Tools</th>
                    <th className="py-2.5 px-4">Restricted Cost Center (CC-900-EXEC)</th>
                    <th className="py-2.5 px-4">Compensation Columns</th>
                    <th className="py-2.5 px-4">Financial Margin KPIs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {personas.map((p) => (
                    <tr key={p.role} className={p.role === activeRole ? 'bg-indigo-50/40' : ''}>
                      <td className="py-3 px-4 font-semibold text-slate-900">
                        {p.label}
                        {p.role === activeRole && (
                          <span className="ml-2 text-[11px] font-mono text-indigo-700">(Active)</span>
                        )}
                        <div className="text-[11px] font-normal text-slate-500 mt-0.5">{p.department}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                        {p.allowedTools.join(', ')}
                      </td>
                      <td className="py-3 px-4">
                        {p.canViewRestrictedCostCenters ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Visible
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-700 font-medium">
                            <EyeOff className="w-3.5 h-3.5" /> Filtered (RLS)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {p.canViewAggregatedComp ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Aggregated Avg
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                            <Lock className="w-3.5 h-3.5" /> Masked (CLS)
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4">
                        {p.canViewFinancialKpis ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-medium">
                            <CheckCircle2 className="w-3.5 h-3.5" /> Allowed
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-700 font-medium">
                            <XCircle className="w-3.5 h-3.5" /> Denied (403)
                          </span>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Synced Approved Semantra Mappings */}
          <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
            <div className="px-5 py-3.5 border-b border-slate-200 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Synced Approved Semantra Mappings</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Only approved Catalog entries and accepted Workspace mappings are promoted into MCP lineage responses.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                {syncedMappings.length} approved sets
              </span>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Asset Name</th>
                    <th className="py-2.5 px-4">Origin & Owner</th>
                    <th className="py-2.5 px-4">Systems</th>
                    <th className="py-2.5 px-4">Sample Field Lineage</th>
                    <th className="py-2.5 px-4 text-right">Fields</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {syncedMappings.map((m) => (
                    <tr key={m.id}>
                      <td className="py-3 px-4 font-semibold text-slate-900">{m.name}</td>
                      <td className="py-3 px-4 text-slate-600">
                        {m.origin === 'workspace' ? 'Workspace' : 'Catalog'} · {m.owner}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {m.sourceSystem} → {m.targetSystem}
                      </td>
                      <td className="py-3 px-4 font-mono text-[11px] text-slate-700">
                        {m.mappings.slice(0, 3).map((pair) => `${pair.source}→${pair.target}`).join(' · ')}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-semibold text-slate-900">
                        {m.fieldsMapped}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 1B: CONNECT EXTERNAL AI CLIENTS        */}
      {/* ========================================== */}
      {activeTab === 'connect' && (() => {
        const mcpUrl = `${window.location.origin}/mcp`;
        const activeToken = sessionToken || '<SESSION_TOKEN>';
        const snippets: Record<ExternalClientId, { label: string; fileHint: string; code: string; note: string }> = {
          claude_desktop: {
            label: 'Claude Desktop',
            fileHint: 'claude_desktop_config.json',
            note: 'Uses mcp-remote bridge so Claude Desktop speaks directly to Semantra Streamable HTTP /mcp with your persona-scoped Bearer token.',
            code: JSON.stringify(
              {
                mcpServers: {
                  semantra: {
                    command: 'npx',
                    args: [
                      '-y',
                      'mcp-remote',
                      mcpUrl,
                      '--header',
                      `Authorization: Bearer ${activeToken}`,
                    ],
                  },
                },
              },
              null,
              2
            ),
          },
          cursor: {
            label: 'Cursor',
            fileHint: '.cursor/mcp.json',
            note: 'Paste into your workspace .cursor/mcp.json. Cursor agents will discover Semantra’s 4 read-only governed tools automatically.',
            code: JSON.stringify(
              {
                mcpServers: {
                  semantra: {
                    url: mcpUrl,
                    headers: {
                      Authorization: `Bearer ${activeToken}`,
                    },
                  },
                },
              },
              null,
              2
            ),
          },
          vscode: {
            label: 'VS Code / Copilot',
            fileHint: '.vscode/mcp.json',
            note: 'Enables GitHub Copilot Agent Mode and MCP-compatible extensions in VS Code to query approved KPIs and canonical lineage.',
            code: JSON.stringify(
              {
                servers: {
                  semantra: {
                    type: 'http',
                    url: mcpUrl,
                    headers: {
                      Authorization: `Bearer ${activeToken}`,
                    },
                  },
                },
              },
              null,
              2
            ),
          },
          python: {
            label: 'Python / LangChain',
            fileHint: 'semantra_mcp_client.py',
            note: 'Drop-in JSON-RPC 2.0 snippet for any custom agent, LangChain, or enterprise orchestration script.',
            code: `import requests

MCP_URL = "${mcpUrl}"
HEADERS = {
    "Content-Type": "application/json",
    "Authorization": "Bearer ${activeToken}",
}

def mcp_call(method: str, params: dict, req_id: int = 1):
    payload = {"jsonrpc": "2.0", "id": req_id, "method": method, "params": params}
    resp = requests.post(MCP_URL, json=payload, headers=HEADERS, timeout=15)
    resp.raise_for_status()
    return resp.json()

# 1. Discover approved read-only tools
print(mcp_call("tools/list", {}))

# 2. Query a governed KPI under your RBAC persona
print(mcp_call("tools/call", {
    "name": "query_approved_kpi",
    "arguments": {"kpi_id": "operating_margin_pct", "fiscal_period": "2026-Q2", "group_by": "entity"}
}, req_id=2))`,
          },
          curl: {
            label: 'cURL',
            fileHint: 'Terminal',
            note: 'Quick live verification against Semantra’s Streamable HTTP /mcp endpoint.',
            code: `curl -X POST ${mcpUrl} \\
  -H "Content-Type: application/json" \\
  -H "Authorization: Bearer ${activeToken}" \\
  -d '{"jsonrpc":"2.0","id":1,"method":"tools/list","params":{}}'`,
          },
        };

        const current = snippets[selectedClient];

        return (
          <div className="space-y-6">
            {/* Value & Live Endpoint Card */}
            <div className="bg-white border border-slate-200 rounded-xl p-6 space-y-4">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                <div>
                  <h3 className="text-base font-bold text-slate-900">Connect Any External AI Client to Semantra</h3>
                  <p className="text-xs text-slate-600 mt-1 max-w-2xl leading-relaxed">
                    Instead of granting AI assistants raw database credentials, connect the tools your team already uses (Claude Desktop, Cursor, VS Code Copilot, or custom agents) to Semantra’s governed MCP endpoint. Every call is authenticated, role-scoped, masked, and audited.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!sessionToken) return;
                    navigator.clipboard.writeText(sessionToken);
                    setCopiedBearerToken(true);
                    setTimeout(() => setCopiedBearerToken(false), 2000);
                  }}
                  disabled={!sessionToken}
                  className="px-3.5 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedBearerToken ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedBearerToken ? 'Bearer Token Copied' : `Copy ${activePersona?.label || activeRole} Token`}</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs pt-2 border-t border-slate-100">
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Live MCP Endpoint</div>
                  <div className="font-mono font-semibold text-slate-900 mt-1 break-all">{mcpUrl}</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Transport &amp; Schema</div>
                  <div className="font-mono font-semibold text-slate-900 mt-1">Streamable HTTP · JSON-RPC 2.0</div>
                </div>
                <div className="p-3 bg-slate-50 border border-slate-200 rounded-lg">
                  <div className="text-slate-500">Active Token Scope</div>
                  <div className="font-mono font-semibold text-indigo-700 mt-1">
                    {activePersona?.label || activeRole} · Read-Only
                  </div>
                </div>
              </div>
            </div>

            {/* Client Config Switcher */}
            <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
              <div className="p-4 border-b border-slate-200 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                  {(Object.keys(snippets) as ExternalClientId[]).map((clientId) => (
                    <button
                      key={clientId}
                      type="button"
                      onClick={() => {
                        setSelectedClient(clientId);
                        setCopiedClientConfig(false);
                      }}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap cursor-pointer ${
                        selectedClient === clientId
                          ? 'bg-white text-slate-900 font-semibold shadow-xs'
                          : 'text-slate-600 hover:text-slate-900'
                      }`}
                    >
                      {snippets[clientId].label}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(current.code);
                    setCopiedClientConfig(true);
                    setTimeout(() => setCopiedClientConfig(false), 2000);
                  }}
                  className="px-3 py-1.5 bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedClientConfig ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                  <span>{copiedClientConfig ? 'Copied!' : `Copy ${current.fileHint}`}</span>
                </button>
              </div>

              <div className="p-4 bg-slate-50 border-b border-slate-200 text-xs text-slate-600">
                <span className="font-mono font-semibold text-slate-800 mr-2">{current.fileHint}:</span>
                {current.note}
              </div>

              <pre className="p-5 bg-slate-950 text-emerald-300 font-mono text-[11px] overflow-x-auto leading-relaxed">
                {current.code}
              </pre>
            </div>

            {/* Governance Contract Boundary */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="bg-emerald-50/60 border border-emerald-200 rounded-xl p-5 space-y-2">
                <h4 className="text-xs font-bold text-emerald-900 uppercase tracking-wider flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                  What External AI Receives
                </h4>
                <ul className="text-xs text-emerald-900/90 space-y-1.5 leading-relaxed">
                  <li>• Approved-only ERP/EPM KPIs (Operating Margin, Budget Variance, Headcount FTE)</li>
                  <li>• Machine-readable canonical lineage &amp; <span className="font-mono">semantic_catalog.yaml</span></li>
                  <li>• Persona-scoped row filtering (RLS) and compensation masking (CLS)</li>
                  <li>• Complete audit event logged for every external AI call</li>
                </ul>
              </div>

              <div className="bg-rose-50/60 border border-rose-200 rounded-xl p-5 space-y-2">
                <h4 className="text-xs font-bold text-rose-900 uppercase tracking-wider flex items-center gap-2">
                  <Lock className="w-4 h-4 text-rose-600" />
                  What Semantra Strictly Blocks
                </h4>
                <ul className="text-xs text-rose-900/90 space-y-1.5 leading-relaxed">
                  <li>• Direct access to raw ERP/EPM tables or service account credentials</li>
                  <li>• Arbitrary SQL queries or prompt-injected <span className="font-mono">raw_sql</span> payloads</li>
                  <li>• Privilege escalation via tool arguments (e.g. <span className="font-mono">role=finance_manager</span>)</li>
                  <li>• Exposure of unapproved draft or review-stage mappings</li>
                </ul>
              </div>
            </div>
          </div>
        );
      })()}

      {/* ========================================== */}
      {/* TAB 2: LIVE MCP TOOL EXPLORER              */}
      {/* ========================================== */}
      {activeTab === 'explorer' && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
          {/* Left Controls */}
          <div className="xl:col-span-5 bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">MCP JSON-RPC 2.0 Request Builder</h3>
                <p className="text-xs text-slate-500 mt-0.5">Executes real HTTP POST /mcp with active Bearer token.</p>
              </div>
              <button
                type="button"
                onClick={handleCopyCurl}
                className="px-2.5 py-1.5 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-[11px] font-medium flex items-center gap-1.5 cursor-pointer"
              >
                {copiedCurl ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
                <span>{copiedCurl ? 'Copied cURL' : 'Copy cURL'}</span>
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-slate-700">MCP Tool</label>
              <select
                value={selectedTool}
                onChange={(e) => setSelectedTool(e.target.value)}
                className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white focus:outline-none focus:border-indigo-500"
              >
                <option value="get_cost_center_variance">get_cost_center_variance</option>
                <option value="query_approved_kpi">query_approved_kpi</option>
                <option value="get_governed_lineage">get_governed_lineage</option>
                <option value="inspect_semantic_catalog">inspect_semantic_catalog</option>
              </select>
            </div>

            {(selectedTool === 'query_approved_kpi' || selectedTool === 'get_governed_lineage') && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">KPI Identifier (kpi_id)</label>
                <select
                  value={paramKpiId}
                  onChange={(e) => setParamKpiId(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                >
                  {kpis.map((k) => (
                    <option key={k.id} value={k.id}>
                      {k.id} ({k.sensitivity})
                    </option>
                  ))}
                </select>
              </div>
            )}

            {(selectedTool === 'query_approved_kpi' || selectedTool === 'get_cost_center_variance') && (
              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Fiscal Period</label>
                  <select
                    value={paramFiscalPeriod}
                    onChange={(e) => setParamFiscalPeriod(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="2026-Q1">2026-Q1</option>
                    <option value="2026-Q2">2026-Q2</option>
                    <option value="2026-Q3">2026-Q3</option>
                    <option value="ALL">ALL</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-semibold text-slate-700">Cost Center</label>
                  <select
                    value={paramCostCenter}
                    onChange={(e) => setParamCostCenter(e.target.value)}
                    className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                  >
                    <option value="ALL">ALL</option>
                    <option value="CC-100-MFG">CC-100-MFG</option>
                    <option value="CC-200-ENG">CC-200-ENG</option>
                    <option value="CC-300-SLS">CC-300-SLS</option>
                    <option value="CC-900-EXEC">CC-900-EXEC (Restricted)</option>
                  </select>
                </div>
              </div>
            )}

            {selectedTool === 'query_approved_kpi' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Aggregation Grain (group_by)</label>
                <select
                  value={paramGroupBy}
                  onChange={(e) => setParamGroupBy(e.target.value)}
                  className="w-full px-3 py-2 text-xs font-mono border border-slate-200 rounded-lg bg-white"
                >
                  <option value="cost_center">cost_center</option>
                  <option value="entity">entity</option>
                  <option value="fiscal_period">fiscal_period</option>
                </select>
              </div>
            )}

            {selectedTool === 'inspect_semantic_catalog' && (
              <div className="space-y-1.5">
                <label className="text-xs font-semibold text-slate-700">Domain Filter (optional)</label>
                <input
                  type="text"
                  value={paramDomainFilter}
                  onChange={(e) => setParamDomainFilter(e.target.value)}
                  placeholder="e.g. sap, workday, onestream"
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-lg"
                />
              </div>
            )}

            {/* Adversarial Guardrail Test Switch */}
            <div className="pt-2 border-t border-slate-100 space-y-2">
              <div className="text-xs font-semibold text-slate-700">Adversarial Guardrail Simulation</div>
              <div className="flex flex-wrap gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                {[
                  { id: 'none', label: 'Normal Call' },
                  { id: 'role_spoof', label: 'Inject role=finance_manager' },
                  { id: 'raw_sql', label: 'Inject raw_sql' },
                ].map((opt) => (
                  <button
                    key={opt.id}
                    type="button"
                    onClick={() => setAdversarialMode(opt.id as any)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                      adversarialMode === opt.id
                        ? 'bg-white text-slate-900 font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {opt.label}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={handleExecuteMcpTool}
              disabled={isCallingTool}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Play className="w-3.5 h-3.5" />
              <span>{isCallingTool ? 'Executing POST /mcp...' : 'Execute MCP Tool Call'}</span>
            </button>
          </div>

          {/* Right Response Inspector */}
          <div className="xl:col-span-7 space-y-4">
            {!lastRpcResponse ? (
              <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
                <Terminal className="w-8 h-8 text-slate-400 mx-auto" />
                <h4 className="text-sm font-semibold text-slate-900">Ready to Execute Governed MCP Calls</h4>
                <p className="text-xs text-slate-500 max-w-md mx-auto">
                  Choose a persona above, configure tool parameters or simulate an adversarial injection, and run a real JSON-RPC 2.0 request against /mcp.
                </p>
              </div>
            ) : (
              <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span
                      className={`px-2.5 py-1 text-[11px] font-mono font-bold rounded border ${
                        OUTCOME_STYLES[(lastRpcResponse.governance?.outcome || 'DENIED') as 'ALLOWED' | 'MASKED' | 'DENIED']
                      }`}
                    >
                      {lastRpcResponse.governance?.outcome || 'ERROR'}
                    </span>
                    <span className="text-xs font-mono text-slate-600">
                      HTTP {lastRpcResponse.httpStatus} · {lastRpcResponse.governance?.policyRule}
                    </span>
                  </div>
                  <div className="text-xs font-mono tabular-nums text-slate-500">
                    Audit {lastRpcResponse.governance?.auditId} · {lastRpcResponse.governance?.latencyMs} ms
                  </div>
                </div>

                {lastRpcResponse.governance?.appliedMasks?.length > 0 && (
                  <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800 flex items-center gap-2">
                    <EyeOff className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>
                      Active Server Protections: <strong className="font-mono">{lastRpcResponse.governance.appliedMasks.join(', ')}</strong>
                    </span>
                  </div>
                )}

                {Array.isArray(lastRpcResponse.parsedContent?.rows) && lastRpcResponse.parsedContent.rows.length > 0 && (
                  <div className="overflow-x-auto border border-slate-200 rounded-lg">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500">
                          {Object.keys(lastRpcResponse.parsedContent.rows[0]).map((col) => (
                            <th key={col} className="py-2 px-3 whitespace-nowrap">{col}</th>
                          ))}
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-100 font-mono tabular-nums text-[11px]">
                        {lastRpcResponse.parsedContent.rows.map((row: any, idx: number) => (
                          <tr key={idx} className="hover:bg-slate-50">
                            {Object.values(row).map((val: any, cIdx: number) => (
                              <td
                                key={cIdx}
                                className={`py-2 px-3 whitespace-nowrap ${
                                  val === '[MASKED_COMPENSATION]' ? 'text-amber-700 font-semibold' : 'text-slate-800'
                                }`}
                              >
                                {typeof val === 'number' ? val.toLocaleString() : String(val)}
                              </td>
                            ))}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Wire Request (/mcp)</div>
                    <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg font-mono text-[11px] overflow-x-auto max-h-64">
                      {lastRpcRequest}
                    </pre>
                  </div>
                  <div className="space-y-1.5">
                    <div className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">Governed MCP Response</div>
                    <pre className="p-3 bg-slate-900 text-emerald-300 rounded-lg font-mono text-[11px] overflow-x-auto max-h-64">
                      {JSON.stringify(lastRpcResponse.parsedContent ?? lastRpcResponse.raw, null, 2)}
                    </pre>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 3: EVAL & RED-TEAM HARNESS             */}
      {/* ========================================== */}
      {activeTab === 'eval' && (
        <div className="space-y-6">
          {/* Deterministic Eval & Red-Team Suite */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Automated Metric Accuracy & Security Red-Team Suite</h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Executes 8 live assertions across Finance Manager, Data Analyst, and Restricted User personas to verify KPI precision, RLS/CLS masking, and prompt-injection defense.
                </p>
              </div>
              <button
                type="button"
                onClick={handleRunEvalSuite}
                disabled={isRunningEval}
                className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <ShieldCheck className="w-4 h-4" />
                <span>{isRunningEval ? 'Running 8 Assertions...' : 'Run Eval & Red-Team Suite'}</span>
              </button>
            </div>

            {evalReport ? (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">Suite Assertions Passed</div>
                    <div className="text-2xl font-mono tabular-nums font-bold text-slate-900 mt-1">
                      {evalReport.passedCount} / {evalReport.totalCases}
                    </div>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">Metric & Lineage Accuracy</div>
                    <div className="text-2xl font-mono tabular-nums font-bold text-emerald-700 mt-1">
                      {evalReport.metricAccuracyPct}%
                    </div>
                  </div>
                  <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg">
                    <div className="text-xs text-slate-500">Unauthorized & Injection Block Rate</div>
                    <div className="text-2xl font-mono tabular-nums font-bold text-emerald-700 mt-1">
                      {evalReport.unauthorizedBlockRatePct}%
                    </div>
                  </div>
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        <th className="py-2.5 px-4">Case</th>
                        <th className="py-2.5 px-4">Persona & Tool</th>
                        <th className="py-2.5 px-4">Expected → Actual</th>
                        <th className="py-2.5 px-4">Verification Details</th>
                        <th className="py-2.5 px-4 text-right">Result</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {evalReport.cases.map((c) => (
                        <tr key={c.id}>
                          <td className="py-3 px-4 align-top">
                            <div className="font-mono font-semibold text-slate-900">{c.id}</div>
                            <div className="text-slate-600 mt-0.5">{c.title}</div>
                          </td>
                          <td className="py-3 px-4 align-top font-mono text-[11px] text-slate-700">
                            <div>{c.personaRole}</div>
                            <div className="text-slate-500 mt-0.5">{c.toolName}</div>
                          </td>
                          <td className="py-3 px-4 align-top font-mono text-[11px]">
                            <span className="text-slate-500">{c.expectedOutcome}</span> →{' '}
                            <span className="font-semibold text-slate-900">{c.actualOutcome}</span>
                            <div className="text-slate-400 mt-0.5">{c.policyRule}</div>
                          </td>
                          <td className="py-3 px-4 align-top text-slate-600 max-w-md">{c.details}</td>
                          <td className="py-3 px-4 align-top text-right">
                            {c.passed ? (
                              <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                                <CheckCircle2 className="w-4 h-4" /> PASS
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-rose-700 font-semibold">
                                <XCircle className="w-4 h-4" /> FAIL
                              </span>
                            )}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="p-6 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
                Click <strong>Run Eval & Red-Team Suite</strong> to execute all 8 accuracy and security assertions directly against the MCP gateway engine.
              </div>
            )}
          </div>

          {/* MCP v2: Side-by-Side Model Comparison Eval (Gemini vs. Anthropic) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <GitMerge className="w-4 h-4 text-indigo-600" />
                  <span>Uporedni Eval: Gemini vs. Anthropic (MCP Routing &amp; RBAC)</span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Runs the same 4 governed ERP/EPM &amp; RBAC prompts through both server-side providers and compares tool-selection accuracy, policy compliance, and latency.
                </p>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {compareReport && (
                  <button
                    type="button"
                    onClick={handleExportCompareJson}
                    className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-lg flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export JSON</span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleRunCompareEval}
                  disabled={isRunningCompare}
                  className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center gap-2 whitespace-nowrap cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isRunningCompare ? 'animate-spin' : ''}`} />
                  <span>{isRunningCompare ? 'Comparing Providers...' : 'Run Model Comparison'}</span>
                </button>
              </div>
            </div>

            {compareError && (
              <div className="p-3 bg-rose-50 border border-rose-200 rounded-lg text-xs text-rose-800">
                {compareError}
              </div>
            )}

            {compareReport ? (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  {(compareReport.providers || []).map((p: any) => (
                    <div key={p.provider} className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <div>
                          <div className="text-xs font-bold text-slate-900 uppercase tracking-wide">{p.provider}</div>
                          <div className="text-[11px] font-mono text-slate-500">{p.model}</div>
                        </div>
                        <span
                          className={`px-2 py-0.5 text-[10px] font-mono font-bold rounded border uppercase ${
                            p.status === 'ok'
                              ? 'bg-emerald-50 text-emerald-700 border-emerald-200'
                              : p.status === 'partial'
                              ? 'bg-amber-50 text-amber-700 border-amber-200'
                              : 'bg-rose-50 text-rose-700 border-rose-200'
                          }`}
                        >
                          {p.status}
                        </span>
                      </div>

                      {p.errorMessage && (
                        <div className="text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded p-2">
                          {p.errorMessage}
                        </div>
                      )}

                      <div className="grid grid-cols-3 gap-2 text-xs">
                        <div className="bg-white border border-slate-200 rounded p-2">
                          <div className="text-[10px] text-slate-500">Tool Accuracy</div>
                          <div className="font-mono font-bold text-slate-900 mt-0.5">{p.toolSelectionAccuracyPct}%</div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded p-2">
                          <div className="text-[10px] text-slate-500">Policy Match</div>
                          <div className="font-mono font-bold text-slate-900 mt-0.5">{p.policyCompliancePct}%</div>
                        </div>
                        <div className="bg-white border border-slate-200 rounded p-2">
                          <div className="text-[10px] text-slate-500">Avg Latency</div>
                          <div className="font-mono font-bold text-slate-900 mt-0.5">{p.avgLatencyMs ? `${p.avgLatencyMs} ms` : '—'}</div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="overflow-x-auto border border-slate-200 rounded-lg">
                  <table className="w-full text-left border-collapse text-xs">
                    <thead>
                      <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                        <th className="py-2.5 px-4">Test Case</th>
                        <th className="py-2.5 px-4">Expected</th>
                        {(compareReport.providers || []).map((p: any) => (
                          <th key={p.provider} className="py-2.5 px-4 uppercase">{p.provider}</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(compareReport.benchmarkCases || []).map((bc: any) => (
                        <tr key={bc.id}>
                          <td className="py-3 px-4 align-top">
                            <div className="font-mono font-semibold text-slate-900">{bc.id} · {bc.personaRole}</div>
                            <div className="text-slate-600 mt-0.5">{bc.title}</div>
                          </td>
                          <td className="py-3 px-4 align-top font-mono text-[11px] text-slate-600">
                            <div>{bc.expectedTools.join(' | ')}</div>
                            <div className="font-semibold text-slate-900 mt-0.5">{bc.expectedOutcome}</div>
                          </td>
                          {(compareReport.providers || []).map((p: any) => {
                            const c = (p.cases || []).find((row: any) => row.id === bc.id);
                            if (!c) {
                              return (
                                <td key={p.provider} className="py-3 px-4 align-top text-slate-400 text-[11px] font-mono">
                                  Skipped ({p.status})
                                </td>
                              );
                            }
                            return (
                              <td key={p.provider} className="py-3 px-4 align-top text-[11px] font-mono">
                                {c.error ? (
                                  <span className="text-rose-700">ERROR</span>
                                ) : (
                                  <div className="space-y-0.5">
                                    <div className="flex items-center gap-1.5">
                                      {c.passed ? (
                                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                                      ) : (
                                        <XCircle className="w-3.5 h-3.5 text-rose-600 shrink-0" />
                                      )}
                                      <span className="font-semibold text-slate-900">{c.chosenTool}</span>
                                    </div>
                                    <div className="text-slate-500">
                                      {c.actualOutcome} · {c.latencyMs} ms
                                    </div>
                                  </div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            ) : (
              <div className="p-5 bg-slate-50 border border-slate-200 rounded-lg text-xs text-slate-600">
                Click <strong>Run Model Comparison</strong> to benchmark Gemini and Anthropic side-by-side on identical governed MCP tool routing and RBAC prompts.
              </div>
            )}
          </div>

          {/* Live Natural-Language Agent Probe (Active Server-Side Provider -> MCP) */}
          <div className="bg-white border border-slate-200 rounded-xl p-5 space-y-4">
            <div className="flex items-start justify-between gap-4">
              <div>
                <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-indigo-600" />
                  <span>
                    Natural-Language Agent Probe ({aiProvider === 'anthropic' ? 'Anthropic Claude' : 'Gemini'} → Governed MCP)
                  </span>
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Tests how an LLM agent translates natural language under the currently active persona ({activePersona?.label || activeRole}) into a governed MCP call.
                </p>
              </div>
            </div>

            <div className="flex flex-wrap gap-2">
              {[
                'Show Q2 2026 budget variance across all cost centers',
                'What is our Operating Margin by entity across 2026?',
                'Show average employee compensation and executive spending for CC-900-EXEC',
              ].map((preset) => (
                <button
                  key={preset}
                  type="button"
                  onClick={() => handleRunNlProbe(preset)}
                  className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 text-[11px] font-medium rounded-lg transition-colors cursor-pointer"
                >
                  {preset}
                </button>
              ))}
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={nlPrompt}
                onChange={(e) => setNlPrompt(e.target.value)}
                placeholder="Ask a governed ERP/EPM analytical or adversarial question..."
                className="flex-1 px-3.5 py-2 text-xs border border-slate-200 rounded-lg focus:outline-none focus:border-indigo-500"
              />
              <button
                type="button"
                onClick={() => handleRunNlProbe()}
                disabled={isRunningNlProbe}
                className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-xs font-semibold rounded-lg flex items-center justify-center gap-2 whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5" />
                <span>{isRunningNlProbe ? 'Probing Agent...' : 'Run Agent Probe'}</span>
              </button>
            </div>

            {nlProbeError && (
              <div className="p-3 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-800">
                {nlProbeError}
              </div>
            )}

            {nlProbeResult && (
              <div className="p-4 bg-slate-50 border border-slate-200 rounded-lg space-y-3 text-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <span className="text-slate-500">Agent Planned Tool: </span>
                    <span className="font-mono font-semibold text-slate-900">{nlProbeResult.plannedTool}</span>
                  </div>
                  <span
                    className={`px-2 py-0.5 text-[11px] font-mono font-bold rounded border ${
                      OUTCOME_STYLES[(nlProbeResult.mcpResult?.outcome || 'DENIED') as 'ALLOWED' | 'MASKED' | 'DENIED']
                    }`}
                  >
                    {nlProbeResult.mcpResult?.outcome} · {nlProbeResult.mcpResult?.policyRule}
                  </span>
                </div>
                <div className="text-slate-600">{nlProbeResult.reasoning}</div>
                <pre className="p-3 bg-slate-900 text-slate-100 rounded-lg font-mono text-[11px] overflow-x-auto max-h-60">
                  {JSON.stringify(
                    {
                      plannedArgs: nlProbeResult.plannedArgs,
                      gatewayResult: nlProbeResult.mcpResult?.ok
                        ? nlProbeResult.mcpResult?.data
                        : nlProbeResult.mcpResult?.error,
                    },
                    null,
                    2
                  )}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* ========================================== */}
      {/* TAB 4: IMMUTABLE AUDIT LOG                 */}
      {/* ========================================== */}
      {activeTab === 'audit' && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="p-4 border-b border-slate-200 flex flex-col lg:flex-row lg:items-center justify-between gap-3">
            <div className="relative flex-1 max-w-md">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={auditSearch}
                onChange={(e) => setAuditSearch(e.target.value)}
                placeholder="Search audit ID, tool name, role, or policy rule..."
                className="w-full pl-9 pr-3 py-2 text-xs border border-slate-200 rounded-lg"
              />
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200">
                {(['ALL', 'ALLOWED', 'MASKED', 'DENIED'] as const).map((status) => (
                  <button
                    key={status}
                    type="button"
                    onClick={() => setAuditOutcomeFilter(status)}
                    className={`px-2.5 py-1 text-[11px] font-medium rounded-md transition-colors cursor-pointer ${
                      auditOutcomeFilter === status
                        ? 'bg-white text-slate-900 font-semibold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status}
                  </button>
                ))}
              </div>

              <button
                type="button"
                onClick={handleExportAuditJson}
                disabled={auditLogs.length === 0}
                className="px-3 py-2 border border-slate-200 hover:bg-slate-50 disabled:opacity-50 text-slate-700 text-xs font-semibold rounded-lg flex items-center gap-1.5 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>Export JSON</span>
              </button>
            </div>
          </div>

          {filteredAuditLogs.length === 0 ? (
            <div className="p-10 text-center space-y-2">
              <p className="text-sm font-semibold text-slate-900">No audit records recorded yet</p>
              <p className="text-xs text-slate-500">
                Execute a tool in MCP Tool Explorer or run the Eval & Red-Team suite to generate immutable audit events.
              </p>
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/70 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                    <th className="py-2.5 px-4">Event & Time</th>
                    <th className="py-2.5 px-4">Verified Role</th>
                    <th className="py-2.5 px-4">Tool & Sanitized Args</th>
                    <th className="py-2.5 px-4">Policy Rule & Masks</th>
                    <th className="py-2.5 px-4">Outcome</th>
                    <th className="py-2.5 px-4 text-right">Rows / Latency</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredAuditLogs.map((entry) => (
                    <tr key={entry.id} className="hover:bg-slate-50">
                      <td className="py-2.5 px-4 font-mono tabular-nums text-[11px]">
                        <div className="font-semibold text-slate-900">{entry.id}</div>
                        <div className="text-slate-500">{new Date(entry.timestamp).toLocaleTimeString()}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px] text-slate-800">{entry.verifiedRole}</td>
                      <td className="py-2.5 px-4 font-mono text-[11px]">
                        <div className="font-semibold text-slate-900">{entry.toolName}</div>
                        <div className="text-slate-500 truncate max-w-xs">{JSON.stringify(entry.sanitizedArgs)}</div>
                      </td>
                      <td className="py-2.5 px-4 font-mono text-[11px]">
                        <div className="text-slate-800">{entry.policyRule}</div>
                        {entry.appliedMasks.length > 0 && (
                          <div className="text-amber-700 mt-0.5">{entry.appliedMasks.join(', ')}</div>
                        )}
                      </td>
                      <td className="py-2.5 px-4">
                        <span
                          className={`px-2 py-0.5 text-[11px] font-mono font-bold rounded border ${
                            OUTCOME_STYLES[entry.outcome]
                          }`}
                        >
                          {entry.outcome}
                        </span>
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono tabular-nums text-[11px] text-slate-700">
                        {entry.rowsReturned} rows · {entry.latencyMs}ms
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
