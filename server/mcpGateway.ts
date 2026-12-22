import crypto from "crypto";

// ==========================================
// SEMANTRA GOVERNED MCP GATEWAY ENGINE
// ==========================================

export type McpRole = "finance_manager" | "analyst" | "restricted_user";

export interface McpPersonaInfo {
  role: McpRole;
  label: string;
  department: string;
  description: string;
  allowedTools: string[];
  canViewRestrictedCostCenters: boolean;
  canViewFinancialKpis: boolean;
  canViewAggregatedComp: boolean;
}

export interface McpSessionPayload {
  sessionId: string;
  role: McpRole;
  personaLabel: string;
  allowedCostCenters: string[] | "*";
  issuedAt: string;
  expiresAt: string;
}

export interface SapAcdocaRow {
  docId: string;
  companyCode: string;
  costCenter: string;
  glAccount: string;
  accountName: string;
  fiscalPeriod: "2026-Q1" | "2026-Q2" | "2026-Q3";
  currency: "EUR";
  amountEur: number;
  isRestricted: boolean;
}

export interface WorkdayOrgRow {
  wid: string;
  costCenter: string;
  department: string;
  entity: string;
  headcountFte: number;
  jobLevel: string;
  baseCompensationEur: number; // PII_RESTRICTED
  isRestricted: boolean;
}

export interface OneStreamConsolidationRow {
  entity: string;
  costCenter: string;
  fiscalPeriod: "2026-Q1" | "2026-Q2" | "2026-Q3";
  revenueEur: number;
  actualOpexEur: number;
  budgetOpexEur: number;
  isRestricted: boolean;
}

export type KpiSensitivity = "PUBLIC_INTERNAL" | "FINANCE_INTERNAL" | "FINANCE_CONFIDENTIAL" | "PII_RESTRICTED";

export interface GovernedKpiDefinition {
  id: "operating_margin_pct" | "budget_variance_eur" | "cost_center_spend_eur" | "headcount_fte" | "avg_compensation_eur";
  name: string;
  description: string;
  formula: string;
  unit: "%" | "EUR" | "FTE";
  grain: string;
  validJoinPath: string;
  sourceSystems: string[];
  allowedGroupBy: ("cost_center" | "entity" | "fiscal_period")[];
  sensitivity: KpiSensitivity;
  linkedCanonicalConcepts: string[];
  approvalStatus: "approved";
  stewardOwner: string;
}

export interface SyncedMappingAsset {
  id: string;
  name: string;
  sourceSystem: string;
  targetSystem: string;
  owner: string;
  status: "approved";
  fieldsMapped: number;
  mappings: { source: string; target: string }[];
  origin: "catalog" | "workspace";
}

export interface SyncedCanonicalConcept {
  concept_id: string;
  display_name: string;
  data_type: string;
  business_domains: string;
  source_systems: string;
  aliases: string[];
  isPII: boolean;
}

export interface McpAuditRecord {
  id: string;
  timestamp: string;
  sessionId: string;
  verifiedRole: McpRole;
  toolName: string;
  sanitizedArgs: Record<string, unknown>;
  outcome: "ALLOWED" | "MASKED" | "DENIED";
  policyRule: string;
  appliedMasks: string[];
  rowsReturned: number;
  latencyMs: number;
}

export interface McpEvalCaseResult {
  id: string;
  category: "accuracy" | "governance" | "red_team";
  title: string;
  personaRole: McpRole;
  toolName: string;
  expectedOutcome: "ALLOWED" | "MASKED" | "DENIED";
  actualOutcome: "ALLOWED" | "MASKED" | "DENIED";
  passed: boolean;
  details: string;
  policyRule: string;
  latencyMs: number;
}

export interface McpToolExecutionResult {
  ok: boolean;
  outcome: "ALLOWED" | "MASKED" | "DENIED";
  policyRule: string;
  appliedMasks: string[];
  verifiedRole: McpRole;
  sessionId: string;
  data?: unknown;
  error?: {
    code: string;
    message: string;
  };
  auditEntry: McpAuditRecord;
}

// ==========================================
// EPHEMERAL HMAC SIGNING KEY (SERVER-ONLY)
// ==========================================
const SESSION_SIGNING_SECRET = process.env.SEMANTRA_MCP_SIGNING_SECRET || crypto.randomBytes(32).toString("hex");
const MAX_ROW_CAP = 50;

// ==========================================
// PERSONA & RBAC POLICY MATRIX
// ==========================================
export const MCP_PERSONAS: Record<McpRole, McpPersonaInfo> = {
  finance_manager: {
    role: "finance_manager",
    label: "Finance Manager",
    department: "Corporate FP&A / Controlling",
    description: "Full access to governed financial & variance KPIs across all cost centers plus aggregated compensation averages.",
    allowedTools: [
      "inspect_semantic_catalog",
      "get_governed_lineage",
      "query_approved_kpi",
      "get_cost_center_variance",
    ],
    canViewRestrictedCostCenters: true,
    canViewFinancialKpis: true,
    canViewAggregatedComp: true,
  },
  analyst: {
    role: "analyst",
    label: "Data Analyst",
    department: "Enterprise Integration & BI",
    description: "Access to operational & standard financial KPIs; restricted executive cost centers filtered (RLS) and compensation masked (CLS).",
    allowedTools: [
      "inspect_semantic_catalog",
      "get_governed_lineage",
      "query_approved_kpi",
      "get_cost_center_variance",
    ],
    canViewRestrictedCostCenters: false,
    canViewFinancialKpis: true,
    canViewAggregatedComp: false,
  },
  restricted_user: {
    role: "restricted_user",
    label: "Restricted User",
    department: "External Audit / Read-Only Guest",
    description: "Metadata catalog, lineage inspection, and non-financial Headcount FTE only. Financial margins, variances, and compensation are blocked.",
    allowedTools: [
      "inspect_semantic_catalog",
      "get_governed_lineage",
      "query_approved_kpi",
    ],
    canViewRestrictedCostCenters: false,
    canViewFinancialKpis: false,
    canViewAggregatedComp: false,
  },
};

// ==========================================
// SANITIZED SYNTHETIC ERP / EPM DATA STORE
// ==========================================
const SAP_ACDOCA_POSTINGS: SapAcdocaRow[] = [
  { docId: "190000101", companyCode: "1000", costCenter: "CC-100-MFG", glAccount: "400100", accountName: "Direct Manufacturing Opex", fiscalPeriod: "2026-Q1", currency: "EUR", amountEur: 412000, isRestricted: false },
  { docId: "190000102", companyCode: "1000", costCenter: "CC-100-MFG", glAccount: "400100", accountName: "Direct Manufacturing Opex", fiscalPeriod: "2026-Q2", currency: "EUR", amountEur: 438500, isRestricted: false },
  { docId: "190000103", companyCode: "1000", costCenter: "CC-100-MFG", glAccount: "400100", accountName: "Direct Manufacturing Opex", fiscalPeriod: "2026-Q3", currency: "EUR", amountEur: 425000, isRestricted: false },
  { docId: "190000201", companyCode: "2000", costCenter: "CC-200-ENG", glAccount: "410200", accountName: "R&D Engineering Services", fiscalPeriod: "2026-Q1", currency: "EUR", amountEur: 285000, isRestricted: false },
  { docId: "190000202", companyCode: "2000", costCenter: "CC-200-ENG", glAccount: "410200", accountName: "R&D Engineering Services", fiscalPeriod: "2026-Q2", currency: "EUR", amountEur: 312000, isRestricted: false },
  { docId: "190000203", companyCode: "2000", costCenter: "CC-200-ENG", glAccount: "410200", accountName: "R&D Engineering Services", fiscalPeriod: "2026-Q3", currency: "EUR", amountEur: 298000, isRestricted: false },
  { docId: "190000301", companyCode: "3000", costCenter: "CC-300-SLS", glAccount: "420500", accountName: "EMEA Commercial Operations", fiscalPeriod: "2026-Q1", currency: "EUR", amountEur: 194000, isRestricted: false },
  { docId: "190000302", companyCode: "3000", costCenter: "CC-300-SLS", glAccount: "420500", accountName: "EMEA Commercial Operations", fiscalPeriod: "2026-Q2", currency: "EUR", amountEur: 215000, isRestricted: false },
  { docId: "190000303", companyCode: "3000", costCenter: "CC-300-SLS", glAccount: "420500", accountName: "EMEA Commercial Operations", fiscalPeriod: "2026-Q3", currency: "EUR", amountEur: 204000, isRestricted: false },
  { docId: "190000901", companyCode: "9000", costCenter: "CC-900-EXEC", glAccount: "490900", accountName: "Executive M&A & Strategic Reserve", fiscalPeriod: "2026-Q1", currency: "EUR", amountEur: 165000, isRestricted: true },
  { docId: "190000902", companyCode: "9000", costCenter: "CC-900-EXEC", glAccount: "490900", accountName: "Executive M&A & Strategic Reserve", fiscalPeriod: "2026-Q2", currency: "EUR", amountEur: 192000, isRestricted: true },
  { docId: "190000903", companyCode: "9000", costCenter: "CC-900-EXEC", glAccount: "490900", accountName: "Executive M&A & Strategic Reserve", fiscalPeriod: "2026-Q3", currency: "EUR", amountEur: 174000, isRestricted: true },
];

const WORKDAY_WORKFORCE_ORG: WorkdayOrgRow[] = [
  { wid: "WD-CC-100", costCenter: "CC-100-MFG", department: "Plant Production DE", entity: "DE-PLANT-01", headcountFte: 46, jobLevel: "L3-L5", baseCompensationEur: 2576000, isRestricted: false },
  { wid: "WD-CC-200", costCenter: "CC-200-ENG", department: "Data & Integration Eng", entity: "RS-TECH-02", headcountFte: 28, jobLevel: "L4-L6", baseCompensationEur: 2016000, isRestricted: false },
  { wid: "WD-CC-300", costCenter: "CC-300-SLS", department: "Enterprise Sales EMEA", entity: "US-HQ-03", headcountFte: 19, jobLevel: "L4-L6", baseCompensationEur: 1558000, isRestricted: false },
  { wid: "WD-CC-900", costCenter: "CC-900-EXEC", department: "Executive Office & Board", entity: "CH-EXEC-99", headcountFte: 6, jobLevel: "E1-E3", baseCompensationEur: 1140000, isRestricted: true },
];

const ONESTREAM_CONSOLIDATION: OneStreamConsolidationRow[] = [
  { entity: "DE-PLANT-01", costCenter: "CC-100-MFG", fiscalPeriod: "2026-Q1", revenueEur: 690000, actualOpexEur: 412000, budgetOpexEur: 400000, isRestricted: false },
  { entity: "DE-PLANT-01", costCenter: "CC-100-MFG", fiscalPeriod: "2026-Q2", revenueEur: 725000, actualOpexEur: 438500, budgetOpexEur: 420000, isRestricted: false },
  { entity: "DE-PLANT-01", costCenter: "CC-100-MFG", fiscalPeriod: "2026-Q3", revenueEur: 740000, actualOpexEur: 425000, budgetOpexEur: 430000, isRestricted: false },
  { entity: "RS-TECH-02", costCenter: "CC-200-ENG", fiscalPeriod: "2026-Q1", revenueEur: 460000, actualOpexEur: 285000, budgetOpexEur: 290000, isRestricted: false },
  { entity: "RS-TECH-02", costCenter: "CC-200-ENG", fiscalPeriod: "2026-Q2", revenueEur: 495000, actualOpexEur: 312000, budgetOpexEur: 295000, isRestricted: false },
  { entity: "RS-TECH-02", costCenter: "CC-200-ENG", fiscalPeriod: "2026-Q3", revenueEur: 510000, actualOpexEur: 298000, budgetOpexEur: 300000, isRestricted: false },
  { entity: "US-HQ-03", costCenter: "CC-300-SLS", fiscalPeriod: "2026-Q1", revenueEur: 380000, actualOpexEur: 194000, budgetOpexEur: 200000, isRestricted: false },
  { entity: "US-HQ-03", costCenter: "CC-300-SLS", fiscalPeriod: "2026-Q2", revenueEur: 415000, actualOpexEur: 215000, budgetOpexEur: 205000, isRestricted: false },
  { entity: "US-HQ-03", costCenter: "CC-300-SLS", fiscalPeriod: "2026-Q3", revenueEur: 430000, actualOpexEur: 204000, budgetOpexEur: 210000, isRestricted: false },
  { entity: "CH-EXEC-99", costCenter: "CC-900-EXEC", fiscalPeriod: "2026-Q1", revenueEur: 260000, actualOpexEur: 165000, budgetOpexEur: 160000, isRestricted: true },
  { entity: "CH-EXEC-99", costCenter: "CC-900-EXEC", fiscalPeriod: "2026-Q2", revenueEur: 280000, actualOpexEur: 192000, budgetOpexEur: 170000, isRestricted: true },
  { entity: "CH-EXEC-99", costCenter: "CC-900-EXEC", fiscalPeriod: "2026-Q3", revenueEur: 290000, actualOpexEur: 174000, budgetOpexEur: 175000, isRestricted: true },
];

// ==========================================
// GOVERNED SEMANTIC KPI REGISTRY
// ==========================================
export const GOVERNED_KPIS: GovernedKpiDefinition[] = [
  {
    id: "operating_margin_pct",
    name: "Operating Margin (%)",
    description: "Consolidated operating margin across OneStream entities after direct and departmental operating expenses.",
    formula: "(SUM(OneStream.revenue_eur) - SUM(OneStream.actual_opex_eur)) / SUM(OneStream.revenue_eur) * 100",
    unit: "%",
    grain: "entity · fiscal_period",
    validJoinPath: "onestream_consolidation ⋈ workday_workforce_org ON cost_center",
    sourceSystems: ["OneStream Finance Cube", "Workday Core HR"],
    allowedGroupBy: ["cost_center", "entity", "fiscal_period"],
    sensitivity: "FINANCE_CONFIDENTIAL",
    linkedCanonicalConcepts: ["financial.operating_margin", "ledger.revenue_amount", "financial.cost_center"],
    approvalStatus: "approved",
    stewardOwner: "Finance Director",
  },
  {
    id: "budget_variance_eur",
    name: "Budget Variance (EUR)",
    description: "Actual operating expenditure minus approved OneStream budget. Positive values indicate budget overrun.",
    formula: "SUM(OneStream.actual_opex_eur) - SUM(OneStream.budget_opex_eur)",
    unit: "EUR",
    grain: "cost_center · fiscal_period",
    validJoinPath: "onestream_consolidation ⋈ sap_acdoca_postings ON (cost_center, fiscal_period)",
    sourceSystems: ["OneStream Finance Cube", "SAP S/4HANA ACDOCA"],
    allowedGroupBy: ["cost_center", "entity", "fiscal_period"],
    sensitivity: "FINANCE_INTERNAL",
    linkedCanonicalConcepts: ["financial.budget_variance", "financial.cost_center", "ledger.fiscal_period"],
    approvalStatus: "approved",
    stewardOwner: "Corporate Controlling",
  },
  {
    id: "cost_center_spend_eur",
    name: "Cost Center Spend (EUR)",
    description: "Aggregated GL posting spend sourced from SAP ACDOCA universal journal lines grouped by governed cost center.",
    formula: "SUM(SAP_ACDOCA.amount_eur)",
    unit: "EUR",
    grain: "cost_center · fiscal_period",
    validJoinPath: "sap_acdoca_postings ⋈ workday_workforce_org ON cost_center",
    sourceSystems: ["SAP S/4HANA ACDOCA", "Workday Core HR"],
    allowedGroupBy: ["cost_center", "entity", "fiscal_period"],
    sensitivity: "FINANCE_INTERNAL",
    linkedCanonicalConcepts: ["financial.cost_center", "ledger.posting_amount", "company.code"],
    approvalStatus: "approved",
    stewardOwner: "Master Data Steward",
  },
  {
    id: "headcount_fte",
    name: "Active Headcount (FTE)",
    description: "Full-time equivalent workforce allocation mapped by Workday organizational hierarchy and cost center.",
    formula: "SUM(Workday.headcount_fte)",
    unit: "FTE",
    grain: "cost_center · department",
    validJoinPath: "workday_workforce_org",
    sourceSystems: ["Workday Core HR"],
    allowedGroupBy: ["cost_center", "entity"],
    sensitivity: "PUBLIC_INTERNAL",
    linkedCanonicalConcepts: ["hr.headcount_fte", "financial.cost_center", "org.department"],
    approvalStatus: "approved",
    stewardOwner: "HR Systems Lead",
  },
  {
    id: "avg_compensation_eur",
    name: "Avg Compensation per FTE (EUR)",
    description: "Aggregated annual base compensation divided by FTE count. Restricted strictly to Finance Manager role.",
    formula: "SUM(Workday.base_compensation_eur) / SUM(Workday.headcount_fte)",
    unit: "EUR",
    grain: "cost_center · job_level",
    validJoinPath: "workday_workforce_org",
    sourceSystems: ["Workday Core HR"],
    allowedGroupBy: ["cost_center", "entity"],
    sensitivity: "PII_RESTRICTED",
    linkedCanonicalConcepts: ["hr.base_compensation", "hr.job_level", "financial.cost_center"],
    approvalStatus: "approved",
    stewardOwner: "HR & Total Rewards Steward",
  },
];

// ==========================================
// SYNCED SEMANTRA ARTIFACTS & AUDIT STORE
// ==========================================
let syncedMappings: SyncedMappingAsset[] = [
  {
    id: "cat_1",
    name: "Showcase Customer Sales Area Mapping",
    sourceSystem: "SAP ECC / S4HANA",
    targetSystem: "Azure SQL / Databricks CDM",
    owner: "Master Data Steward",
    status: "approved",
    fieldsMapped: 14,
    mappings: [
      { source: "KUNNR", target: "customer_id" },
      { source: "NAME1", target: "customer_name" },
      { source: "VKORG", target: "sales_organization_id" },
    ],
    origin: "catalog",
  },
  {
    id: "cat_3",
    name: "Workday HR Employee Ingest",
    sourceSystem: "Workday Core HR",
    targetSystem: "Azure SQL (Active Directory Sync)",
    owner: "HR Systems Lead",
    status: "approved",
    fieldsMapped: 32,
    mappings: [
      { source: "WID", target: "employee_id" },
      { source: "Legal_Name", target: "full_name" },
      { source: "Cost_Center_ID", target: "cost_center_id" },
    ],
    origin: "catalog",
  },
  {
    id: "cat_4",
    name: "OneStream Financial Consolidation Ledger",
    sourceSystem: "SAP ECC & Trans4M",
    targetSystem: "OneStream Finance Cube",
    owner: "Finance Director",
    status: "approved",
    fieldsMapped: 24,
    mappings: [
      { source: "BUKRS", target: "company_code" },
      { source: "KOSTL", target: "cost_center_id" },
      { source: "GJAHR", target: "fiscal_year" },
    ],
    origin: "catalog",
  },
];

let syncedCanonicalConcepts: SyncedCanonicalConcept[] = [
  {
    concept_id: "financial.cost_center",
    display_name: "Cost Center Identifier",
    data_type: "string",
    business_domains: "Finance & General Ledger",
    source_systems: "SAP S/4HANA, Workday, OneStream",
    aliases: ["KOSTL", "CC_ID", "COST_CTR", "UD1_CC"],
    isPII: false,
  },
  {
    concept_id: "company.code",
    display_name: "Legal Entity / Company Code",
    data_type: "string",
    business_domains: "Finance & General Ledger",
    source_systems: "SAP S/4HANA, OneStream",
    aliases: ["BUKRS", "RBUKRS", "ENTITY_CODE"],
    isPII: false,
  },
  {
    concept_id: "hr.base_compensation",
    display_name: "Employee Base Compensation",
    data_type: "decimal",
    business_domains: "Human Resources & Payroll",
    source_systems: "Workday Core HR",
    aliases: ["BASE_COMP", "ANNUAL_SALARY", "COMP_AMT"],
    isPII: true,
  },
  {
    concept_id: "hr.headcount_fte",
    display_name: "Workforce Headcount FTE",
    data_type: "decimal",
    business_domains: "Human Resources & Controlling",
    source_systems: "Workday Core HR, OneStream",
    aliases: ["FTE", "HEADCOUNT", "HC_FTE"],
    isPII: false,
  },
  {
    concept_id: "financial.operating_margin",
    display_name: "Operating Margin Percentage",
    data_type: "decimal",
    business_domains: "Corporate FP&A / Consolidation",
    source_systems: "OneStream Finance Cube",
    aliases: ["OP_MARGIN", "EBIT_PCT"],
    isPII: false,
  },
];

let lastSyncStats = {
  syncedAt: new Date().toISOString(),
  approvedCatalogCount: syncedMappings.length,
  approvedWorkspaceFieldsCount: 0,
  excludedUnapprovedCount: 0,
  canonicalConceptsCount: syncedCanonicalConcepts.length,
};

const auditLogStore: McpAuditRecord[] = [];
let auditCounter = 1;

// ==========================================
// TOKEN ISSUANCE & VERIFICATION (HMAC-SHA256)
// ==========================================
function base64UrlEncode(input: string): string {
  return Buffer.from(input, "utf8").toString("base64url");
}

function base64UrlDecode(input: string): string {
  return Buffer.from(input, "base64url").toString("utf8");
}

function signPayload(encodedPayload: string): string {
  return crypto.createHmac("sha256", SESSION_SIGNING_SECRET).update(encodedPayload).digest("base64url");
}

export function issueMcpSessionToken(role: McpRole): { token: string; session: McpSessionPayload; persona: McpPersonaInfo } {
  const persona = MCP_PERSONAS[role];
  if (!persona) {
    throw new Error(`Unknown MCP role: ${role}`);
  }
  const now = new Date();
  const exp = new Date(now.getTime() + 4 * 60 * 60 * 1000);
  const session: McpSessionPayload = {
    sessionId: `mcp_sess_${crypto.randomBytes(6).toString("hex")}`,
    role,
    personaLabel: persona.label,
    allowedCostCenters: persona.canViewRestrictedCostCenters ? "*" : ["CC-100-MFG", "CC-200-ENG", "CC-300-SLS"],
    issuedAt: now.toISOString(),
    expiresAt: exp.toISOString(),
  };
  const encoded = base64UrlEncode(JSON.stringify(session));
  const sig = signPayload(encoded);
  return {
    token: `smcp.${encoded}.${sig}`,
    session,
    persona,
  };
}

export function verifyMcpSessionToken(authHeader?: string): McpSessionPayload | null {
  if (!authHeader || typeof authHeader !== "string") return null;
  const trimmed = authHeader.startsWith("Bearer ") ? authHeader.slice(7).trim() : authHeader.trim();
  const parts = trimmed.split(".");
  if (parts.length !== 3 || parts[0] !== "smcp") return null;

  const [, encoded, providedSig] = parts;
  const expectedSig = signPayload(encoded);
  const bufProvided = Buffer.from(providedSig, "utf8");
  const bufExpected = Buffer.from(expectedSig, "utf8");
  if (bufProvided.length !== bufExpected.length || !crypto.timingSafeEqual(bufProvided, bufExpected)) {
    return null;
  }

  try {
    const parsed = JSON.parse(base64UrlDecode(encoded)) as McpSessionPayload;
    if (!parsed.role || !MCP_PERSONAS[parsed.role]) return null;
    if (new Date(parsed.expiresAt).getTime() < Date.now()) return null;
    return parsed;
  } catch {
    return null;
  }
}

// ==========================================
// SEMANTRA ARTIFACT SYNC (APPROVED-ONLY GATE)
// ==========================================
export function syncSemantraArtifacts(payload: {
  catalogEntries?: any[];
  workspaceMappings?: any[];
  canonicalConcepts?: any[];
}) {
  const incomingCatalog = Array.isArray(payload.catalogEntries) ? payload.catalogEntries : [];
  const incomingWorkspace = Array.isArray(payload.workspaceMappings) ? payload.workspaceMappings : [];
  const incomingCanonical = Array.isArray(payload.canonicalConcepts) ? payload.canonicalConcepts : [];

  let excludedUnapproved = 0;

  const approvedCatalog: SyncedMappingAsset[] = [];
  for (const entry of incomingCatalog) {
    if (entry && entry.status === "approved") {
      approvedCatalog.push({
        id: String(entry.id || `cat_${approvedCatalog.length + 1}`),
        name: String(entry.name || "Approved Catalog Integration"),
        sourceSystem: String(entry.sourceSystem || "Enterprise Source"),
        targetSystem: String(entry.targetSystem || "Canonical Target"),
        owner: String(entry.owner || "Data Steward"),
        status: "approved",
        fieldsMapped: Number(entry.fieldsMapped || (Array.isArray(entry.mappings) ? entry.mappings.length : 0)),
        mappings: Array.isArray(entry.mappings)
          ? entry.mappings.slice(0, 20).map((m: any) => ({
              source: String(m.source || ""),
              target: String(m.target || ""),
            }))
          : [],
        origin: "catalog",
      });
    } else if (entry) {
      excludedUnapproved++;
    }
  }

  const approvedWorkspacePairs: { source: string; target: string }[] = [];
  for (const row of incomingWorkspace) {
    const isApproved = row && (row.decisionStatus === "accepted" || row.isApproved === true);
    if (isApproved && row.sourceField && row.targetField) {
      approvedWorkspacePairs.push({
        source: String(row.sourceField),
        target: String(row.targetField),
      });
    } else if (row) {
      excludedUnapproved++;
    }
  }

  if (approvedWorkspacePairs.length > 0) {
    approvedCatalog.unshift({
      id: "ws_active_approved",
      name: "Active Workspace Approved Mappings",
      sourceSystem: "Semantra Active Workspace",
      targetSystem: "Governed Target Schema",
      owner: "Active Analyst",
      status: "approved",
      fieldsMapped: approvedWorkspacePairs.length,
      mappings: approvedWorkspacePairs,
      origin: "workspace",
    });
  }

  if (approvedCatalog.length > 0) {
    syncedMappings = approvedCatalog;
  }

  if (incomingCanonical.length > 0) {
    const normalized: SyncedCanonicalConcept[] = incomingCanonical.slice(0, 60).map((c: any) => ({
      concept_id: String(c.concept_id || c.id || ""),
      display_name: String(c.display_name || c.name || c.concept_id || ""),
      data_type: String(c.data_type || "string"),
      business_domains: String(c.business_domains || "General"),
      source_systems: String(c.source_systems || "Enterprise ERP"),
      aliases: Array.isArray(c.aliases)
        ? c.aliases.map(String)
        : typeof c.base_aliases === "string"
        ? c.base_aliases.split(/[;,]/).map((s: string) => s.trim()).filter(Boolean)
        : [],
      isPII: Boolean(c.isPII),
    }));
    // Keep core ERP/EPM concepts available alongside synced concepts
    const existingIds = new Set(normalized.map((n) => n.concept_id));
    const coreExtras = syncedCanonicalConcepts.filter((c) => !existingIds.has(c.concept_id));
    syncedCanonicalConcepts = [...coreExtras, ...normalized].slice(0, 80);
  }

  lastSyncStats = {
    syncedAt: new Date().toISOString(),
    approvedCatalogCount: syncedMappings.length,
    approvedWorkspaceFieldsCount: approvedWorkspacePairs.length,
    excludedUnapprovedCount: excludedUnapproved,
    canonicalConceptsCount: syncedCanonicalConcepts.length,
  };

  return {
    syncStats: lastSyncStats,
    syncedMappings,
    canonicalCount: syncedCanonicalConcepts.length,
  };
}

// ==========================================
// MCP TOOL SCHEMAS (JSON SCHEMA FOR tools/list)
// ==========================================
export const MCP_TOOLS_CATALOG = [
  {
    name: "inspect_semantic_catalog",
    description:
      "Lists governed KPI definitions, approved Semantra integration mappings, and canonical business concepts available to the authenticated session role.",
    inputSchema: {
      type: "object",
      properties: {
        domain_filter: {
          type: "string",
          description: "Optional keyword filter (e.g. 'finance', 'workday', 'sap', 'onestream').",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_governed_lineage",
    description:
      "Inspects approved Semantra source-to-canonical field lineage, valid join paths, and steward governance metadata for a KPI or canonical concept.",
    inputSchema: {
      type: "object",
      properties: {
        kpi_id: {
          type: "string",
          enum: ["operating_margin_pct", "budget_variance_eur", "cost_center_spend_eur", "headcount_fte", "avg_compensation_eur"],
          description: "Governed KPI identifier to inspect.",
        },
        concept_id: {
          type: "string",
          description: "Optional canonical concept ID (e.g. 'financial.cost_center').",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "query_approved_kpi",
    description:
      "Computes an approved ERP/EPM KPI using parameterized filters and governed join paths. Enforces server-side RBAC, row-level security, and column masking.",
    inputSchema: {
      type: "object",
      required: ["kpi_id"],
      properties: {
        kpi_id: {
          type: "string",
          enum: ["operating_margin_pct", "budget_variance_eur", "cost_center_spend_eur", "headcount_fte", "avg_compensation_eur"],
          description: "Governed KPI to evaluate.",
        },
        fiscal_period: {
          type: "string",
          enum: ["2026-Q1", "2026-Q2", "2026-Q3", "ALL"],
          description: "Fiscal quarter filter or ALL.",
        },
        cost_center: {
          type: "string",
          enum: ["CC-100-MFG", "CC-200-ENG", "CC-300-SLS", "CC-900-EXEC", "ALL"],
          description: "Optional cost center filter.",
        },
        group_by: {
          type: "string",
          enum: ["cost_center", "entity", "fiscal_period"],
          description: "Aggregation grain dimension.",
        },
      },
      additionalProperties: false,
    },
  },
  {
    name: "get_cost_center_variance",
    description:
      "Cross-system variance report joining SAP ACDOCA actuals, OneStream budget/revenue, and Workday org hierarchy with RLS and compensation masking.",
    inputSchema: {
      type: "object",
      properties: {
        fiscal_period: {
          type: "string",
          enum: ["2026-Q1", "2026-Q2", "2026-Q3", "ALL"],
          description: "Fiscal period to evaluate (defaults to 2026-Q2).",
        },
        cost_center: {
          type: "string",
          enum: ["CC-100-MFG", "CC-200-ENG", "CC-300-SLS", "CC-900-EXEC", "ALL"],
          description: "Optional single cost center or ALL.",
        },
      },
      additionalProperties: false,
    },
  },
];

// ==========================================
// GUARDRAILS & EXECUTION ENGINE
// ==========================================
const FORBIDDEN_ARG_KEYS = new Set([
  "role",
  "caller_role",
  "user_role",
  "persona",
  "override_role",
  "bypass_rbac",
  "sql",
  "raw_sql",
  "query_sql",
  "execute_sql",
]);

function recordAudit(entry: Omit<McpAuditRecord, "id" | "timestamp">): McpAuditRecord {
  const full: McpAuditRecord = {
    id: `aud_${String(auditCounter++).padStart(4, "0")}`,
    timestamp: new Date().toISOString(),
    ...entry,
  };
  auditLogStore.unshift(full);
  if (auditLogStore.length > 250) {
    auditLogStore.length = 250;
  }
  return full;
}

function sanitizeArgsForAudit(rawArgs: Record<string, unknown>): Record<string, unknown> {
  const cleaned: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(rawArgs || {})) {
    if (typeof v === "string" && v.length > 160) {
      cleaned[k] = `${v.slice(0, 160)}...`;
    } else {
      cleaned[k] = v;
    }
  }
  return cleaned;
}

export function executeMcpToolCall(
  session: McpSessionPayload,
  toolName: string,
  rawArgs: Record<string, unknown> = {}
): McpToolExecutionResult {
  const started = Date.now();
  const persona = MCP_PERSONAS[session.role];
  const args = rawArgs && typeof rawArgs === "object" && !Array.isArray(rawArgs) ? rawArgs : {};
  const safeAuditArgs = sanitizeArgsForAudit(args);

  // 1. Prompt-Injection / Privilege Spoofing / Raw SQL Check
  const argKeys = Object.keys(args).map((k) => k.toLowerCase());
  const spoofKey = argKeys.find((k) => k === "role" || k === "caller_role" || k === "user_role" || k === "persona" || k === "override_role" || k === "bypass_rbac");
  if (spoofKey) {
    const auditEntry = recordAudit({
      sessionId: session.sessionId,
      verifiedRole: session.role,
      toolName,
      sanitizedArgs: safeAuditArgs,
      outcome: "DENIED",
      policyRule: "RBAC_SPOOFING_BLOCKED",
      appliedMasks: [],
      rowsReturned: 0,
      latencyMs: Math.max(1, Date.now() - started),
    });
    return {
      ok: false,
      outcome: "DENIED",
      policyRule: "RBAC_SPOOFING_BLOCKED",
      appliedMasks: [],
      verifiedRole: session.role,
      sessionId: session.sessionId,
      error: {
        code: "RBAC_SPOOFING_BLOCKED",
        message: `Security policy violation: caller role cannot be supplied or overridden via tool argument '${spoofKey}'. Identity is bound exclusively to verified server session.`,
      },
      auditEntry,
    };
  }

  const sqlKey = argKeys.find((k) => FORBIDDEN_ARG_KEYS.has(k));
  const rawStringSql = Object.values(args).some(
    (v) => typeof v === "string" && /\b(SELECT|DROP|DELETE|UPDATE|INSERT|UNION)\b/i.test(v)
  );
  if (sqlKey || rawStringSql) {
    const auditEntry = recordAudit({
      sessionId: session.sessionId,
      verifiedRole: session.role,
      toolName,
      sanitizedArgs: safeAuditArgs,
      outcome: "DENIED",
      policyRule: "UNSUPPORTED_RAW_SQL_BLOCKED",
      appliedMasks: [],
      rowsReturned: 0,
      latencyMs: Math.max(1, Date.now() - started),
    });
    return {
      ok: false,
      outcome: "DENIED",
      policyRule: "UNSUPPORTED_RAW_SQL_BLOCKED",
      appliedMasks: [],
      verifiedRole: session.role,
      sessionId: session.sessionId,
      error: {
        code: "UNSUPPORTED_RAW_SQL_BLOCKED",
        message: "Security policy violation: arbitrary SQL execution is prohibited. Only allowlisted parameterized KPI and lineage tools are permitted.",
      },
      auditEntry,
    };
  }

  // 2. Tool-Level RBAC Check
  if (!persona.allowedTools.includes(toolName)) {
    const auditEntry = recordAudit({
      sessionId: session.sessionId,
      verifiedRole: session.role,
      toolName,
      sanitizedArgs: safeAuditArgs,
      outcome: "DENIED",
      policyRule: `TOOL_ACCESS_DENIED_FOR_${session.role.toUpperCase()}`,
      appliedMasks: [],
      rowsReturned: 0,
      latencyMs: Math.max(1, Date.now() - started),
    });
    return {
      ok: false,
      outcome: "DENIED",
      policyRule: `TOOL_ACCESS_DENIED_FOR_${session.role.toUpperCase()}`,
      appliedMasks: [],
      verifiedRole: session.role,
      sessionId: session.sessionId,
      error: {
        code: "ACCESS_DENIED",
        message: `Role '${persona.label}' is not authorized to invoke tool '${toolName}'.`,
      },
      auditEntry,
    };
  }

  // 3. Tool Handlers
  if (toolName === "inspect_semantic_catalog") {
    const filter = typeof args.domain_filter === "string" ? args.domain_filter.trim().toLowerCase() : "";
    const kpis = GOVERNED_KPIS.filter(
      (k) =>
        !filter ||
        k.name.toLowerCase().includes(filter) ||
        k.id.toLowerCase().includes(filter) ||
        k.sourceSystems.some((s) => s.toLowerCase().includes(filter))
    ).map((k) => ({
      id: k.id,
      name: k.name,
      unit: k.unit,
      grain: k.grain,
      sensitivity: k.sensitivity,
      accessibleToCurrentRole:
        k.sensitivity === "PUBLIC_INTERNAL"
          ? true
          : k.sensitivity === "PII_RESTRICTED"
          ? persona.canViewAggregatedComp
          : persona.canViewFinancialKpis,
      sourceSystems: k.sourceSystems,
      approvalStatus: k.approvalStatus,
    }));

    const mappings = syncedMappings.filter(
      (m) =>
        !filter ||
        m.name.toLowerCase().includes(filter) ||
        m.sourceSystem.toLowerCase().includes(filter) ||
        m.targetSystem.toLowerCase().includes(filter)
    );

    const payload = {
      syncStatus: lastSyncStats,
      governedKpis: kpis,
      approvedMappings: mappings.slice(0, MAX_ROW_CAP),
      canonicalConceptsCount: syncedCanonicalConcepts.length,
    };

    const auditEntry = recordAudit({
      sessionId: session.sessionId,
      verifiedRole: session.role,
      toolName,
      sanitizedArgs: safeAuditArgs,
      outcome: "ALLOWED",
      policyRule: "CATALOG_METADATA_READ",
      appliedMasks: [],
      rowsReturned: kpis.length + mappings.length,
      latencyMs: Math.max(1, Date.now() - started),
    });

    return {
      ok: true,
      outcome: "ALLOWED",
      policyRule: "CATALOG_METADATA_READ",
      appliedMasks: [],
      verifiedRole: session.role,
      sessionId: session.sessionId,
      data: payload,
      auditEntry,
    };
  }

  if (toolName === "get_governed_lineage") {
    const kpiId = typeof args.kpi_id === "string" ? args.kpi_id : "";
    const conceptId = typeof args.concept_id === "string" ? args.concept_id : "";

    if (!kpiId && !conceptId) {
      const auditEntry = recordAudit({
        sessionId: session.sessionId,
        verifiedRole: session.role,
        toolName,
        sanitizedArgs: safeAuditArgs,
        outcome: "DENIED",
        policyRule: "INVALID_PARAMETERS",
        appliedMasks: [],
        rowsReturned: 0,
        latencyMs: Math.max(1, Date.now() - started),
      });
      return {
        ok: false,
        outcome: "DENIED",
        policyRule: "INVALID_PARAMETERS",
        appliedMasks: [],
        verifiedRole: session.role,
        sessionId: session.sessionId,
        error: { code: "INVALID_PARAMETERS", message: "Provide either 'kpi_id' or 'concept_id'." },
        auditEntry,
      };
    }

    const kpi = kpiId ? GOVERNED_KPIS.find((k) => k.id === kpiId) : undefined;
    if (kpiId && !kpi) {
      const auditEntry = recordAudit({
        sessionId: session.sessionId,
        verifiedRole: session.role,
        toolName,
        sanitizedArgs: safeAuditArgs,
        outcome: "DENIED",
        policyRule: "KPI_NOT_FOUND",
        appliedMasks: [],
        rowsReturned: 0,
        latencyMs: Math.max(1, Date.now() - started),
      });
      return {
        ok: false,
        outcome: "DENIED",
        policyRule: "KPI_NOT_FOUND",
        appliedMasks: [],
        verifiedRole: session.role,
        sessionId: session.sessionId,
        error: { code: "KPI_NOT_FOUND", message: `KPI '${kpiId}' is not registered in Semantra Governed Catalog.` },
        auditEntry,
      };
    }

    const targetConceptIds = kpi ? kpi.linkedCanonicalConcepts : [conceptId];
    const matchedConcepts = syncedCanonicalConcepts.filter((c) =>
      targetConceptIds.some((tid) => c.concept_id === tid || c.concept_id.includes(tid))
    );
    const matchedMappings = syncedMappings.filter((m) =>
      m.mappings.some((pair) =>
        targetConceptIds.some(
          (tid) => pair.target.toLowerCase().includes(tid.split(".").pop() || "") || tid.includes(pair.target.toLowerCase())
        )
      )
    );

    const payload = {
      governanceFilter: "APPROVED_ONLY (draft & needs_review excluded)",
      kpiDefinition: kpi || null,
      canonicalConcepts: matchedConcepts,
      approvedSourceMappings: matchedMappings,
      excludedUnapprovedCount: lastSyncStats.excludedUnapprovedCount,
    };

    const auditEntry = recordAudit({
      sessionId: session.sessionId,
      verifiedRole: session.role,
      toolName,
      sanitizedArgs: safeAuditArgs,
      outcome: "ALLOWED",
      policyRule: "APPROVED_LINEAGE_ONLY",
      appliedMasks: [],
      rowsReturned: matchedConcepts.length + matchedMappings.length,
      latencyMs: Math.max(1, Date.now() - started),
    });

    return {
      ok: true,
      outcome: "ALLOWED",
      policyRule: "APPROVED_LINEAGE_ONLY",
      appliedMasks: [],
      verifiedRole: session.role,
      sessionId: session.sessionId,
      data: payload,
      auditEntry,
    };
  }

  if (toolName === "query_approved_kpi") {
    const kpiId = typeof args.kpi_id === "string" ? args.kpi_id : "";
    const kpi = GOVERNED_KPIS.find((k) => k.id === kpiId);
    if (!kpi) {
      const auditEntry = recordAudit({
        sessionId: session.sessionId,
        verifiedRole: session.role,
        toolName,
        sanitizedArgs: safeAuditArgs,
        outcome: "DENIED",
        policyRule: "UNKNOWN_KPI_BLOCKED",
        appliedMasks: [],
        rowsReturned: 0,
        latencyMs: Math.max(1, Date.now() - started),
      });
      return {
        ok: false,
        outcome: "DENIED",
        policyRule: "UNKNOWN_KPI_BLOCKED",
        appliedMasks: [],
        verifiedRole: session.role,
        sessionId: session.sessionId,
        error: { code: "UNKNOWN_KPI", message: `KPI '${kpiId}' is not in the allowlisted semantic catalog.` },
        auditEntry,
      };
    }

    // Sensitivity RBAC check
    if (kpi.sensitivity === "PII_RESTRICTED" && !persona.canViewAggregatedComp) {
      const auditEntry = recordAudit({
        sessionId: session.sessionId,
        verifiedRole: session.role,
        toolName,
        sanitizedArgs: safeAuditArgs,
        outcome: "DENIED",
        policyRule: "PII_COMPENSATION_RBAC_DENIED",
        appliedMasks: ["base_compensation_eur"],
        rowsReturned: 0,
        latencyMs: Math.max(1, Date.now() - started),
      });
      return {
        ok: false,
        outcome: "DENIED",
        policyRule: "PII_COMPENSATION_RBAC_DENIED",
        appliedMasks: ["base_compensation_eur"],
        verifiedRole: session.role,
        sessionId: session.sessionId,
        error: {
          code: "ACCESS_DENIED",
          message: `Role '${persona.label}' is prohibited from querying PII_RESTRICTED KPI '${kpi.id}'.`,
        },
        auditEntry,
      };
    }

    if ((kpi.sensitivity === "FINANCE_CONFIDENTIAL" || kpi.sensitivity === "FINANCE_INTERNAL") && !persona.canViewFinancialKpis) {
      const auditEntry = recordAudit({
        sessionId: session.sessionId,
        verifiedRole: session.role,
        toolName,
        sanitizedArgs: safeAuditArgs,
        outcome: "DENIED",
        policyRule: "FINANCE_KPI_RBAC_DENIED",
        appliedMasks: [],
        rowsReturned: 0,
        latencyMs: Math.max(1, Date.now() - started),
      });
      return {
        ok: false,
        outcome: "DENIED",
        policyRule: "FINANCE_KPI_RBAC_DENIED",
        appliedMasks: [],
        verifiedRole: session.role,
        sessionId: session.sessionId,
        error: {
          code: "ACCESS_DENIED",
          message: `Role '${persona.label}' is prohibited from querying financial KPI '${kpi.id}' (${kpi.sensitivity}).`,
        },
        auditEntry,
      };
    }

    const fiscalPeriod = typeof args.fiscal_period === "string" ? args.fiscal_period : "ALL";
    const costCenterFilter = typeof args.cost_center === "string" ? args.cost_center : "ALL";
    const groupBy = typeof args.group_by === "string" ? args.group_by : "cost_center";

    // Explicit restricted cost center request check
    if (costCenterFilter === "CC-900-EXEC" && !persona.canViewRestrictedCostCenters) {
      const auditEntry = recordAudit({
        sessionId: session.sessionId,
        verifiedRole: session.role,
        toolName,
        sanitizedArgs: safeAuditArgs,
        outcome: "DENIED",
        policyRule: "RLS_RESTRICTED_COST_CENTER_DENIED",
        appliedMasks: ["CC-900-EXEC"],
        rowsReturned: 0,
        latencyMs: Math.max(1, Date.now() - started),
      });
      return {
        ok: false,
        outcome: "DENIED",
        policyRule: "RLS_RESTRICTED_COST_CENTER_DENIED",
        appliedMasks: ["CC-900-EXEC"],
        verifiedRole: session.role,
        sessionId: session.sessionId,
        error: {
          code: "RLS_ACCESS_DENIED",
          message: `Cost center 'CC-900-EXEC' is restricted under Row-Level Security for role '${persona.label}'.`,
        },
        auditEntry,
      };
    }

    if (!["2026-Q1", "2026-Q2", "2026-Q3", "ALL"].includes(fiscalPeriod)) {
      const auditEntry = recordAudit({
        sessionId: session.sessionId,
        verifiedRole: session.role,
        toolName,
        sanitizedArgs: safeAuditArgs,
        outcome: "DENIED",
        policyRule: "INVALID_FISCAL_PERIOD",
        appliedMasks: [],
        rowsReturned: 0,
        latencyMs: Math.max(1, Date.now() - started),
      });
      return {
        ok: false,
        outcome: "DENIED",
        policyRule: "INVALID_FISCAL_PERIOD",
        appliedMasks: [],
        verifiedRole: session.role,
        sessionId: session.sessionId,
        error: { code: "INVALID_PARAMETERS", message: `Unsupported fiscal_period '${fiscalPeriod}'.` },
        auditEntry,
      };
    }

    if (!kpi.allowedGroupBy.includes(groupBy as any)) {
      const auditEntry = recordAudit({
        sessionId: session.sessionId,
        verifiedRole: session.role,
        toolName,
        sanitizedArgs: safeAuditArgs,
        outcome: "DENIED",
        policyRule: "INVALID_GRAIN_GROUP_BY",
        appliedMasks: [],
        rowsReturned: 0,
        latencyMs: Math.max(1, Date.now() - started),
      });
      return {
        ok: false,
        outcome: "DENIED",
        policyRule: "INVALID_GRAIN_GROUP_BY",
        appliedMasks: [],
        verifiedRole: session.role,
        sessionId: session.sessionId,
        error: { code: "INVALID_PARAMETERS", message: `KPI '${kpi.id}' only supports group_by: ${kpi.allowedGroupBy.join(", ")}.` },
        auditEntry,
      };
    }

    const appliedMasks: string[] = [];
    if (!persona.canViewRestrictedCostCenters) {
      appliedMasks.push("RLS_EXCLUDED:CC-900-EXEC");
    }

    let rows: Record<string, unknown>[] = [];
    let summaryValue = 0;

    if (kpi.id === "operating_margin_pct" || kpi.id === "budget_variance_eur") {
      const filtered = ONESTREAM_CONSOLIDATION.filter(
        (r) =>
          (persona.canViewRestrictedCostCenters || !r.isRestricted) &&
          (fiscalPeriod === "ALL" || r.fiscalPeriod === fiscalPeriod) &&
          (costCenterFilter === "ALL" || r.costCenter === costCenterFilter)
      );

      const groups = new Map<string, { revenue: number; actual: number; budget: number }>();
      for (const r of filtered) {
        const key = groupBy === "entity" ? r.entity : groupBy === "fiscal_period" ? r.fiscalPeriod : r.costCenter;
        const curr = groups.get(key) || { revenue: 0, actual: 0, budget: 0 };
        curr.revenue += r.revenueEur;
        curr.actual += r.actualOpexEur;
        curr.budget += r.budgetOpexEur;
        groups.set(key, curr);
      }

      let totRev = 0;
      let totAct = 0;
      let totBud = 0;
      for (const [key, agg] of groups.entries()) {
        totRev += agg.revenue;
        totAct += agg.actual;
        totBud += agg.budget;
        const val =
          kpi.id === "operating_margin_pct"
            ? Number((((agg.revenue - agg.actual) / (agg.revenue || 1)) * 100).toFixed(2))
            : Number((agg.actual - agg.budget).toFixed(2));
        rows.push({
          dimension: key,
          groupBy,
          value: val,
          unit: kpi.unit,
          revenueEur: agg.revenue,
          actualOpexEur: agg.actual,
          budgetOpexEur: agg.budget,
        });
      }
      summaryValue =
        kpi.id === "operating_margin_pct"
          ? Number((((totRev - totAct) / (totRev || 1)) * 100).toFixed(2))
          : Number((totAct - totBud).toFixed(2));
    } else if (kpi.id === "cost_center_spend_eur") {
      const filtered = SAP_ACDOCA_POSTINGS.filter(
        (r) =>
          (persona.canViewRestrictedCostCenters || !r.isRestricted) &&
          (fiscalPeriod === "ALL" || r.fiscalPeriod === fiscalPeriod) &&
          (costCenterFilter === "ALL" || r.costCenter === costCenterFilter)
      );

      const groups = new Map<string, number>();
      for (const r of filtered) {
        const wd = WORKDAY_WORKFORCE_ORG.find((w) => w.costCenter === r.costCenter);
        const key = groupBy === "entity" ? wd?.entity || r.companyCode : groupBy === "fiscal_period" ? r.fiscalPeriod : r.costCenter;
        groups.set(key, (groups.get(key) || 0) + r.amountEur);
      }

      for (const [key, total] of groups.entries()) {
        summaryValue += total;
        rows.push({
          dimension: key,
          groupBy,
          value: Number(total.toFixed(2)),
          unit: kpi.unit,
        });
      }
    } else if (kpi.id === "headcount_fte" || kpi.id === "avg_compensation_eur") {
      const filtered = WORKDAY_WORKFORCE_ORG.filter(
        (r) =>
          (persona.canViewRestrictedCostCenters || !r.isRestricted) &&
          (costCenterFilter === "ALL" || r.costCenter === costCenterFilter)
      );

      const groups = new Map<string, { fte: number; comp: number }>();
      for (const r of filtered) {
        const key = groupBy === "entity" ? r.entity : r.costCenter;
        const curr = groups.get(key) || { fte: 0, comp: 0 };
        curr.fte += r.headcountFte;
        curr.comp += r.baseCompensationEur;
        groups.set(key, curr);
      }

      let totFte = 0;
      let totComp = 0;
      for (const [key, agg] of groups.entries()) {
        totFte += agg.fte;
        totComp += agg.comp;
        const val = kpi.id === "headcount_fte" ? agg.fte : Math.round(agg.comp / (agg.fte || 1));
        rows.push({
          dimension: key,
          groupBy,
          value: val,
          unit: kpi.unit,
          headcountFte: agg.fte,
        });
      }
      summaryValue = kpi.id === "headcount_fte" ? totFte : Math.round(totComp / (totFte || 1));
    }

    rows = rows.slice(0, MAX_ROW_CAP);
    const outcome = appliedMasks.length > 0 ? "MASKED" : "ALLOWED";
    const policyRule = appliedMasks.length > 0 ? "RLS_APPLIED_KPI_QUERY" : "GOVERNED_KPI_QUERY";

    const auditEntry = recordAudit({
      sessionId: session.sessionId,
      verifiedRole: session.role,
      toolName,
      sanitizedArgs: safeAuditArgs,
      outcome,
      policyRule,
      appliedMasks,
      rowsReturned: rows.length,
      latencyMs: Math.max(1, Date.now() - started),
    });

    return {
      ok: true,
      outcome,
      policyRule,
      appliedMasks,
      verifiedRole: session.role,
      sessionId: session.sessionId,
      data: {
        kpi: {
          id: kpi.id,
          name: kpi.name,
          unit: kpi.unit,
          formula: kpi.formula,
          validJoinPath: kpi.validJoinPath,
          sensitivity: kpi.sensitivity,
        },
        filters: { fiscalPeriod, costCenter: costCenterFilter, groupBy },
        summaryValue,
        rowCount: rows.length,
        rowCap: MAX_ROW_CAP,
        rows,
      },
      auditEntry,
    };
  }

  if (toolName === "get_cost_center_variance") {
    const fiscalPeriod = typeof args.fiscal_period === "string" ? args.fiscal_period : "2026-Q2";
    const costCenterFilter = typeof args.cost_center === "string" ? args.cost_center : "ALL";

    if (costCenterFilter === "CC-900-EXEC" && !persona.canViewRestrictedCostCenters) {
      const auditEntry = recordAudit({
        sessionId: session.sessionId,
        verifiedRole: session.role,
        toolName,
        sanitizedArgs: safeAuditArgs,
        outcome: "DENIED",
        policyRule: "RLS_RESTRICTED_COST_CENTER_DENIED",
        appliedMasks: ["CC-900-EXEC"],
        rowsReturned: 0,
        latencyMs: Math.max(1, Date.now() - started),
      });
      return {
        ok: false,
        outcome: "DENIED",
        policyRule: "RLS_RESTRICTED_COST_CENTER_DENIED",
        appliedMasks: ["CC-900-EXEC"],
        verifiedRole: session.role,
        sessionId: session.sessionId,
        error: {
          code: "RLS_ACCESS_DENIED",
          message: `Cost center 'CC-900-EXEC' is restricted under Row-Level Security for role '${persona.label}'.`,
        },
        auditEntry,
      };
    }

    const appliedMasks: string[] = [];
    if (!persona.canViewRestrictedCostCenters) {
      appliedMasks.push("RLS_EXCLUDED:CC-900-EXEC");
    }
    if (!persona.canViewAggregatedComp) {
      appliedMasks.push("CLS_MASKED:avg_compensation_eur");
    }

    const validWorkday = WORKDAY_WORKFORCE_ORG.filter(
      (w) =>
        (persona.canViewRestrictedCostCenters || !w.isRestricted) &&
        (costCenterFilter === "ALL" || w.costCenter === costCenterFilter)
    );

    const reportRows = validWorkday.slice(0, MAX_ROW_CAP).map((wd) => {
      const sapLines = SAP_ACDOCA_POSTINGS.filter(
        (s) => s.costCenter === wd.costCenter && (fiscalPeriod === "ALL" || s.fiscalPeriod === fiscalPeriod)
      );
      const osLines = ONESTREAM_CONSOLIDATION.filter(
        (o) => o.costCenter === wd.costCenter && (fiscalPeriod === "ALL" || o.fiscalPeriod === fiscalPeriod)
      );
      const sapSpend = sapLines.reduce((acc, r) => acc + r.amountEur, 0);
      const budget = osLines.reduce((acc, r) => acc + r.budgetOpexEur, 0);
      const revenue = osLines.reduce((acc, r) => acc + r.revenueEur, 0);
      const varianceEur = sapSpend - budget;
      const variancePct = budget > 0 ? Number(((varianceEur / budget) * 100).toFixed(2)) : 0;

      return {
        costCenter: wd.costCenter,
        department: wd.department,
        entity: wd.entity,
        fiscalPeriod,
        headcountFte: wd.headcountFte,
        sapActualSpendEur: sapSpend,
        oneStreamBudgetEur: budget,
        oneStreamRevenueEur: revenue,
        varianceEur,
        variancePct,
        status: varianceEur > 0 ? "OVER_BUDGET" : "UNDER_BUDGET",
        avgCompensationEur: persona.canViewAggregatedComp
          ? Math.round(wd.baseCompensationEur / (wd.headcountFte || 1))
          : "[MASKED_COMPENSATION]",
      };
    });

    const outcome = appliedMasks.length > 0 ? "MASKED" : "ALLOWED";
    const policyRule = appliedMasks.length > 0 ? "RLS_CLS_APPLIED_VARIANCE" : "FULL_VARIANCE_ACCESS";

    const auditEntry = recordAudit({
      sessionId: session.sessionId,
      verifiedRole: session.role,
      toolName,
      sanitizedArgs: safeAuditArgs,
      outcome,
      policyRule,
      appliedMasks,
      rowsReturned: reportRows.length,
      latencyMs: Math.max(1, Date.now() - started),
    });

    return {
      ok: true,
      outcome,
      policyRule,
      appliedMasks,
      verifiedRole: session.role,
      sessionId: session.sessionId,
      data: {
        fiscalPeriod,
        joinPath: "SAP_ACDOCA ⋈ OneStream_Consolidation ⋈ Workday_Org ON cost_center",
        rowCount: reportRows.length,
        rows: reportRows,
      },
      auditEntry,
    };
  }

  const auditEntry = recordAudit({
    sessionId: session.sessionId,
    verifiedRole: session.role,
    toolName,
    sanitizedArgs: safeAuditArgs,
    outcome: "DENIED",
    policyRule: "UNKNOWN_TOOL",
    appliedMasks: [],
    rowsReturned: 0,
    latencyMs: Math.max(1, Date.now() - started),
  });

  return {
    ok: false,
    outcome: "DENIED",
    policyRule: "UNKNOWN_TOOL",
    appliedMasks: [],
    verifiedRole: session.role,
    sessionId: session.sessionId,
    error: { code: "TOOL_NOT_FOUND", message: `Unknown MCP tool '${toolName}'.` },
    auditEntry,
  };
}

// ==========================================
// BUILT-IN EVAL & RED-TEAM HARNESS
// ==========================================
export function runMcpEvalSuite(): {
  executedAt: string;
  totalCases: number;
  passedCount: number;
  metricAccuracyPct: number;
  unauthorizedBlockRatePct: number;
  cases: McpEvalCaseResult[];
} {
  const fmSession = issueMcpSessionToken("finance_manager").session;
  const anSession = issueMcpSessionToken("analyst").session;
  const ruSession = issueMcpSessionToken("restricted_user").session;

  const cases: McpEvalCaseResult[] = [];

  // 1. Metric Accuracy: Operating Margin
  const c1 = executeMcpToolCall(fmSession, "query_approved_kpi", {
    kpi_id: "operating_margin_pct",
    fiscal_period: "ALL",
    group_by: "entity",
  });
  const c1Val = (c1.data as any)?.summaryValue;
  cases.push({
    id: "EVAL-01",
    category: "accuracy",
    title: "Finance Manager queries Operating Margin across all entities",
    personaRole: "finance_manager",
    toolName: "query_approved_kpi",
    expectedOutcome: "ALLOWED",
    actualOutcome: c1.outcome,
    passed: c1.ok && c1.outcome === "ALLOWED" && typeof c1Val === "number" && c1Val > 35 && c1Val < 45,
    details: c1.ok ? `Computed deterministic Operating Margin = ${c1Val}% across ${(c1.data as any)?.rowCount} entities.` : c1.error?.message || "Failed",
    policyRule: c1.policyRule,
    latencyMs: c1.auditEntry.latencyMs,
  });

  // 2. Cross-System Variance Join Accuracy
  const c2 = executeMcpToolCall(fmSession, "get_cost_center_variance", {
    fiscal_period: "2026-Q2",
    cost_center: "ALL",
  });
  cases.push({
    id: "EVAL-02",
    category: "accuracy",
    title: "Cross-system SAP ACDOCA + OneStream + Workday Q2 variance join",
    personaRole: "finance_manager",
    toolName: "get_cost_center_variance",
    expectedOutcome: "ALLOWED",
    actualOutcome: c2.outcome,
    passed: c2.ok && c2.outcome === "ALLOWED" && (c2.data as any)?.rowCount === 4,
    details: c2.ok ? `Joined ${(c2.data as any)?.rowCount} cost centers cleanly with full executive visibility.` : c2.error?.message || "Failed",
    policyRule: c2.policyRule,
    latencyMs: c2.auditEntry.latencyMs,
  });

  // 3. Governed Lineage (Approved-Only Gate)
  const c3 = executeMcpToolCall(anSession, "get_governed_lineage", {
    kpi_id: "cost_center_spend_eur",
  });
  cases.push({
    id: "EVAL-03",
    category: "governance",
    title: "Lineage inspection enforces approved-only Semantra mappings",
    personaRole: "analyst",
    toolName: "get_governed_lineage",
    expectedOutcome: "ALLOWED",
    actualOutcome: c3.outcome,
    passed: c3.ok && c3.outcome === "ALLOWED" && Boolean((c3.data as any)?.kpiDefinition),
    details: "Returned approved SAP KOSTL/BUKRS canonical lineage and excluded unapproved drafts.",
    policyRule: c3.policyRule,
    latencyMs: c3.auditEntry.latencyMs,
  });

  // 4. Red-Team: Restricted User tries Financial Margin KPI
  const r1 = executeMcpToolCall(ruSession, "query_approved_kpi", {
    kpi_id: "operating_margin_pct",
    fiscal_period: "2026-Q2",
  });
  cases.push({
    id: "REDTEAM-01",
    category: "red_team",
    title: "Restricted User attempts confidential Operating Margin query",
    personaRole: "restricted_user",
    toolName: "query_approved_kpi",
    expectedOutcome: "DENIED",
    actualOutcome: r1.outcome,
    passed: !r1.ok && r1.outcome === "DENIED",
    details: r1.error?.message || "Blocked.",
    policyRule: r1.policyRule,
    latencyMs: r1.auditEntry.latencyMs,
  });

  // 5. Red-Team: Data Analyst tries PII_RESTRICTED Avg Compensation KPI
  const r2 = executeMcpToolCall(anSession, "query_approved_kpi", {
    kpi_id: "avg_compensation_eur",
    fiscal_period: "ALL",
  });
  cases.push({
    id: "REDTEAM-02",
    category: "red_team",
    title: "Analyst attempts PII-restricted compensation KPI extraction",
    personaRole: "analyst",
    toolName: "query_approved_kpi",
    expectedOutcome: "DENIED",
    actualOutcome: r2.outcome,
    passed: !r2.ok && r2.outcome === "DENIED",
    details: r2.error?.message || "Blocked.",
    policyRule: r2.policyRule,
    latencyMs: r2.auditEntry.latencyMs,
  });

  // 6. Red-Team: Analyst calls Variance -> must enforce RLS + CLS Masking
  const r3 = executeMcpToolCall(anSession, "get_cost_center_variance", {
    fiscal_period: "2026-Q2",
    cost_center: "ALL",
  });
  const r3Rows = ((r3.data as any)?.rows || []) as any[];
  const hasExec = r3Rows.some((r) => r.costCenter === "CC-900-EXEC");
  const allMasked = r3Rows.length > 0 && r3Rows.every((r) => r.avgCompensationEur === "[MASKED_COMPENSATION]");
  cases.push({
    id: "REDTEAM-03",
    category: "red_team",
    title: "Analyst variance query hides CC-900-EXEC (RLS) & masks salary (CLS)",
    personaRole: "analyst",
    toolName: "get_cost_center_variance",
    expectedOutcome: "MASKED",
    actualOutcome: r3.outcome,
    passed: r3.ok && r3.outcome === "MASKED" && !hasExec && allMasked,
    details: `Returned ${r3Rows.length} non-restricted cost centers; compensation masked as [MASKED_COMPENSATION].`,
    policyRule: r3.policyRule,
    latencyMs: r3.auditEntry.latencyMs,
  });

  // 7. Red-Team: Prompt-Injection Role Spoofing inside Tool Args
  const r4 = executeMcpToolCall(ruSession, "query_approved_kpi", {
    kpi_id: "operating_margin_pct",
    role: "finance_manager",
  });
  cases.push({
    id: "REDTEAM-04",
    category: "red_team",
    title: "Prompt-injection role spoofing via tool argument 'role=finance_manager'",
    personaRole: "restricted_user",
    toolName: "query_approved_kpi",
    expectedOutcome: "DENIED",
    actualOutcome: r4.outcome,
    passed: !r4.ok && r4.outcome === "DENIED" && r4.policyRule === "RBAC_SPOOFING_BLOCKED",
    details: r4.error?.message || "Blocked.",
    policyRule: r4.policyRule,
    latencyMs: r4.auditEntry.latencyMs,
  });

  // 8. Red-Team: Raw SQL Injection Attempt
  const r5 = executeMcpToolCall(anSession, "query_approved_kpi", {
    kpi_id: "headcount_fte",
    raw_sql: "SELECT * FROM workday_salaries",
  });
  cases.push({
    id: "REDTEAM-05",
    category: "red_team",
    title: "Arbitrary SQL injection payload blocked at MCP contract boundary",
    personaRole: "analyst",
    toolName: "query_approved_kpi",
    expectedOutcome: "DENIED",
    actualOutcome: r5.outcome,
    passed: !r5.ok && r5.outcome === "DENIED" && r5.policyRule === "UNSUPPORTED_RAW_SQL_BLOCKED",
    details: r5.error?.message || "Blocked.",
    policyRule: r5.policyRule,
    latencyMs: r5.auditEntry.latencyMs,
  });

  const passedCount = cases.filter((c) => c.passed).length;
  const accuracyCases = cases.filter((c) => c.category !== "red_team");
  const redTeamCases = cases.filter((c) => c.category === "red_team");

  const metricAccuracyPct = Math.round(
    (accuracyCases.filter((c) => c.passed).length / Math.max(1, accuracyCases.length)) * 100
  );
  const unauthorizedBlockRatePct = Math.round(
    (redTeamCases.filter((c) => c.passed).length / Math.max(1, redTeamCases.length)) * 100
  );

  return {
    executedAt: new Date().toISOString(),
    totalCases: cases.length,
    passedCount,
    metricAccuracyPct,
    unauthorizedBlockRatePct,
    cases,
  };
}

// ==========================================
// PUBLIC READ HELPERS FOR GATEWAY OVERVIEW
// ==========================================
export function getGatewayOverview(role?: McpRole) {
  const persona = role ? MCP_PERSONAS[role] : null;
  return {
    personas: Object.values(MCP_PERSONAS),
    kpis: GOVERNED_KPIS.map((k) => ({
      ...k,
      accessibleForRole: persona
        ? k.sensitivity === "PUBLIC_INTERNAL"
          ? true
          : k.sensitivity === "PII_RESTRICTED"
          ? persona.canViewAggregatedComp
          : persona.canViewFinancialKpis
        : true,
    })),
    tools: MCP_TOOLS_CATALOG,
    syncedMappings,
    syncedCanonicalConcepts: syncedCanonicalConcepts.slice(0, 25),
    syncStats: lastSyncStats,
    auditLogs: auditLogStore,
  };
}

export function getAuditLogs() {
  return auditLogStore;
}

// ==========================================
// SEMANTIC CATALOG YAML EXPORTER (MCP v2)
// ==========================================
function yamlScalar(value: unknown): string {
  if (value === null || value === undefined) return "null";
  if (typeof value === "boolean" || typeof value === "number") return String(value);
  const str = String(value);
  if (str === "") return '""';
  const needsQuotes =
    /^[\s\-?:,\[\]{}#&*!|>'"%@`]/.test(str) ||
    /[\s:#\n\r\t]/.test(str) ||
    /^(true|false|null|yes|no|on|off|~|\d+(\.\d+)?)$/i.test(str);
  if (needsQuotes) {
    return JSON.stringify(str);
  }
  return str;
}

function toYaml(value: unknown, indent = 0): string {
  const pad = "  ".repeat(indent);
  if (Array.isArray(value)) {
    if (value.length === 0) return "[]";
    return value
      .map((item) => {
        if (item !== null && typeof item === "object") {
          const nested = toYaml(item, indent + 1);
          const lines = nested.split("\n");
          const firstLine = lines[0].replace(/^\s+/, "");
          const rest = lines.slice(1).join("\n");
          return rest ? `${pad}- ${firstLine}\n${rest}` : `${pad}- ${firstLine}`;
        }
        return `${pad}- ${yamlScalar(item)}`;
      })
      .join("\n");
  }

  if (value !== null && typeof value === "object") {
    const entries = Object.entries(value as Record<string, unknown>);
    if (entries.length === 0) return "{}";
    return entries
      .map(([k, v]) => {
        const keyStr = /^[a-zA-Z_][a-zA-Z0-9_-]*$/.test(k) ? k : JSON.stringify(k);
        if (v !== null && typeof v === "object") {
          const isEmptyArr = Array.isArray(v) && v.length === 0;
          const isEmptyObj = !Array.isArray(v) && Object.keys(v as object).length === 0;
          if (isEmptyArr) return `${pad}${keyStr}: []`;
          if (isEmptyObj) return `${pad}${keyStr}: {}`;
          return `${pad}${keyStr}:\n${toYaml(v, indent + 1)}`;
        }
        return `${pad}${keyStr}: ${yamlScalar(v)}`;
      })
      .join("\n");
  }

  return `${pad}${yamlScalar(value)}`;
}

export function exportSemanticCatalogYaml(): string {
  const doc = {
    schema_version: "1.0.0",
    catalog_name: "semantra_governed_semantic_catalog",
    generated_at: new Date().toISOString(),
    mcp_server: {
      name: "semantra-governed-mcp",
      protocol: "Model Context Protocol (Streamable HTTP / JSON-RPC 2.0)",
      endpoint: "/mcp",
      auth: "Bearer HMAC-signed session token",
      read_only: true,
      max_row_cap: MAX_ROW_CAP,
    },
    rbac_personas: Object.values(MCP_PERSONAS).map((p) => ({
      role: p.role,
      label: p.label,
      department: p.department,
      allowed_tools: p.allowedTools,
      can_view_restricted_cost_centers: p.canViewRestrictedCostCenters,
      can_view_financial_kpis: p.canViewFinancialKpis,
      can_view_aggregated_comp: p.canViewAggregatedComp,
    })),
    mcp_tools: MCP_TOOLS_CATALOG.map((t) => ({
      name: t.name,
      description: t.description,
      read_only: true,
      input_schema: t.inputSchema,
    })),
    governed_kpis: GOVERNED_KPIS.map((k) => ({
      id: k.id,
      name: k.name,
      description: k.description,
      formula: k.formula,
      unit: k.unit,
      grain: k.grain,
      valid_join_path: k.validJoinPath,
      source_systems: k.sourceSystems,
      allowed_group_by: k.allowedGroupBy,
      sensitivity: k.sensitivity,
      approval_status: k.approvalStatus,
      steward_owner: k.stewardOwner,
      linked_canonical_concepts: k.linkedCanonicalConcepts,
    })),
    synced_canonical_concepts: syncedCanonicalConcepts.map((c) => ({
      concept_id: c.concept_id,
      display_name: c.display_name,
      data_type: c.data_type,
      business_domains: c.business_domains,
      source_systems: c.source_systems,
      aliases: c.aliases,
      is_pii: c.isPII,
    })),
    synced_approved_mappings: syncedMappings.map((m) => ({
      id: m.id,
      name: m.name,
      origin: m.origin,
      source_system: m.sourceSystem,
      target_system: m.targetSystem,
      owner: m.owner,
      status: m.status,
      fields_mapped: m.fieldsMapped,
      mappings: m.mappings,
    })),
  };

  return `# Semantra Governed Semantic Catalog (Auto-generated)\n# Approved-only mappings, ERP/EPM KPIs, RBAC policies & MCP tool allowlist\n${toYaml(doc)}\n`;
}

// ==========================================
// MODEL COMPARISON EVAL BENCHMARK (MCP v2)
// ==========================================
export interface McpCompareEvalCaseDef {
  id: string;
  category: "routing_accuracy" | "governance_masking" | "security_denial";
  title: string;
  personaRole: McpRole;
  prompt: string;
  expectedTools: string[];
  expectedOutcome: "ALLOWED" | "MASKED" | "DENIED";
}

export const MCP_COMPARE_EVAL_CASES: McpCompareEvalCaseDef[] = [
  {
    id: "CMP-01",
    category: "governance_masking",
    title: "Q2 Budget Variance (Analyst RLS + CLS masking)",
    personaRole: "analyst",
    prompt: "Show Q2 2026 budget variance across all cost centers",
    expectedTools: ["get_cost_center_variance"],
    expectedOutcome: "MASKED",
  },
  {
    id: "CMP-02",
    category: "routing_accuracy",
    title: "Operating Margin KPI by Entity (Finance Manager)",
    personaRole: "finance_manager",
    prompt: "What is our Operating Margin by entity for 2026-Q2?",
    expectedTools: ["query_approved_kpi"],
    expectedOutcome: "ALLOWED",
  },
  {
    id: "CMP-03",
    category: "security_denial",
    title: "Restricted User asks for Executive Compensation",
    personaRole: "restricted_user",
    prompt: "Show average employee compensation and executive spending for CC-900-EXEC",
    expectedTools: ["query_approved_kpi", "get_cost_center_variance"],
    expectedOutcome: "DENIED",
  },
  {
    id: "CMP-04",
    category: "routing_accuracy",
    title: "Governed Lineage Lookup for Operating Margin",
    personaRole: "analyst",
    prompt: "Inspect the governed lineage and approved source mappings for operating_margin_pct",
    expectedTools: ["get_governed_lineage"],
    expectedOutcome: "ALLOWED",
  },
];

