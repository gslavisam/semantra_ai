import React, { useState, useEffect } from 'react';
import { Sidebar } from './components/Sidebar';
import { WorkspaceSetup, ParsedSchema, IngestFileContentType, CompanionColMapping } from './components/WorkspaceSetup';
import { WorkspaceReview } from './components/WorkspaceReview';
import { WorkspaceDecisions } from './components/WorkspaceDecisions';
import { WorkspaceOutput } from './components/WorkspaceOutput';
import { WorkspaceBAReport } from './components/WorkspaceBAReport';
import { CatalogView } from './components/CatalogView';
import { BenchmarksView } from './components/BenchmarksView';
import { AdminView } from './components/AdminView';
import { SystemConfigView } from './components/SystemConfigView';
import { HelpModal } from './components/HelpModal';
import { PresentationsModal } from './components/PresentationsModal';
import { ContractReverseEngineeringView } from './components/ContractReverseEngineeringView';
import { SchemaDriftStudio } from './components/SchemaDriftStudio';
import { JsonSchemaCoercionStudio } from './components/JsonSchemaCoercionStudio';
import { EntityResolutionStudio } from './components/EntityResolutionStudio';
import { TransactionalOutboxStudio } from './components/TransactionalOutboxStudio';
import { MultiProtocolTranslationStudio } from './components/MultiProtocolTranslationStudio';
import { HumanInTheLoopExecutionConsole } from './components/HumanInTheLoopExecutionConsole';
import { McpGatewayStudio } from './components/McpGatewayStudio';
import { PWAInstallButton, OfflineIndicator } from './components/PWAInstallButton';
import { LoginScreen } from './components/LoginScreen';
import {
  APP_ROLE_LABELS,
  AppRole,
  AuthStatusResponse,
  EffectiveAuthProfile,
  authFetch,
  getAuthToken,
  parseAuthJson,
  setAuthToken,
  setUnauthorizedHandler,
} from './utils/authClient';

import { 
  MappingRow, 
  DecisionProposal, 
  CatalogEntry, 
  BenchmarkDataset, 
  StewardshipItem, 
  CanonicalConcept,
  CorrectionRule,
  MappingMode,
  AIModelConfig,
  EnterpriseFeaturesConfig
} from './types';

import { 
  SAP_CUSTOMER_SALES_AREA_MAPPINGS,
  SAP_MATERIAL_MASTER_MAPPINGS,
  SAP_SUPPLIER_MASTER_MAPPINGS,
  GENERIC_ACCOUNT_MASTER_MAPPINGS,
  DECISION_PROPOSALS,
  CATALOG_ENTRIES,
  BENCHMARK_DATASETS,
  STEWARDSHIP_ITEMS,
  CANONICAL_CONCEPTS,
  CORRECTION_RULES
} from './data/mockData';

import { 
  FolderGit2, 
  Layers, 
  Eye, 
  Sliders, 
  FileCode2,
  FileText,
  CheckCircle,
  HelpCircle,
  AlertCircle,
  Bot,
  RotateCcw,
  Network,
  ShieldCheck,
  LogOut,
  Lock
} from 'lucide-react';


const CUSTOMER_SALES_AREA_TARGET_FIELDS = [
  { field: 'customer_id', type: 'VARCHAR(20)', desc: 'Canonical customer identifier' },
  { field: 'customer_name', type: 'VARCHAR(120)', desc: 'Normalized customer display name' },
  { field: 'sales_organization_id', type: 'VARCHAR(10)', desc: 'Normalized sales organization identifier' },
  { field: 'distribution_channel_id', type: 'VARCHAR(10)', desc: 'Normalized distribution channel identifier' },
  { field: 'division_id', type: 'VARCHAR(10)', desc: 'Normalized division identifier' },
  { field: 'customer_group_id', type: 'VARCHAR(10)', desc: 'Normalized customer group identifier' },
  { field: 'sales_district_id', type: 'VARCHAR(10)', desc: 'Normalized sales district identifier' },
  { field: 'shipping_condition_code', type: 'VARCHAR(10)', desc: 'Shipping condition code' },
  { field: 'incoterm_code', type: 'VARCHAR(10)', desc: 'Incoterms code' },
  { field: 'incoterm_location', type: 'VARCHAR(80)', desc: 'Incoterms location' },
  { field: 'document_currency_code', type: 'VARCHAR(5)', desc: 'Document currency code' },
  { field: 'payment_terms_id', type: 'VARCHAR(10)', desc: 'Payment terms identifier' },
  { field: 'customer_pricing_procedure_code', type: 'VARCHAR(10)', desc: 'Customer pricing procedure code' },
  { field: 'price_list_type_id', type: 'VARCHAR(10)', desc: 'Price list type identifier' }
];

const MATERIAL_MASTER_TARGET_FIELDS = [
  { field: 'material_id', type: 'VARCHAR(20)', desc: 'Canonical material number' },
  { field: 'material_description', type: 'VARCHAR(255)', desc: 'Normalized description text' },
  { field: 'base_uom_code', type: 'VARCHAR(3)', desc: 'Standard ISO UOM' },
  { field: 'material_group_id', type: 'VARCHAR(10)', desc: 'Normalized catalog group ID' }
];

const SUPPLIER_MASTER_TARGET_FIELDS = [
  { field: 'supplier_id', type: 'VARCHAR(20)', desc: 'Canonical supplier unique key' },
  { field: 'supplier_name', type: 'VARCHAR(100)', desc: 'Supplier business trading name' },
  { field: 'country_iso_code', type: 'VARCHAR(3)', desc: 'ISO standard country code' }
];

const GENERIC_ACCOUNT_MASTER_TARGET_FIELDS = [
  { field: 'col_1', type: 'VARCHAR(20)', desc: 'Target account identifier with prefix semantics.' },
  { field: 'col_2', type: 'VARCHAR(100)', desc: 'Official customer or company name.' },
  { field: 'col_3', type: 'VARCHAR(2)', desc: 'Customer country code used for reporting and market segmentation.' },
  { field: 'col_4', type: 'VARCHAR(20)', desc: 'Account tier or customer service level.' },
  { field: 'col_5', type: 'DATE', desc: 'Contract or go-live date of the target customer record.' }
];

const LOCAL_STORAGE_KEY_MAPPINGS = 'semantra_mappings_v2';
const LOCAL_STORAGE_KEY_CATALOG = 'semantra_catalog_v2';
const LOCAL_STORAGE_KEY_PROPOSALS = 'semantra_proposals_v2';
const LOCAL_STORAGE_KEY_PRESET = 'semantra_preset_v2';
const LOCAL_STORAGE_KEY_STEP = 'semantra_step_v2';
const LOCAL_STORAGE_KEY_TAB = 'semantra_tab_v2';

const TAB_LABELS: Record<string, string> = {
  workspace: 'Workspace',
  catalog: 'Catalog',
  benchmarks: 'Benchmarks',
  admin: 'Governance',
  mcp_gateway: 'MCP Gateway',
  system: 'AI & System Settings',
  hitl_execution: 'HITL Execution Console',
  schema_drift: 'Schema Drift Studio',
  type_coercion: 'Type Coercion Studio',
  entity_resolution: 'Entity Resolution',
  transactional_outbox: 'Transactional Outbox',
  protocol_translation: 'Multi-Protocol Studio',
};

// Helper to generate dynamic LLM decision proposals from active mappings
export function generateProposalsFromMappings(rows: MappingRow[]): DecisionProposal[] {
  if (!rows || rows.length === 0) return [];

  const subThresholdRows = rows.filter(r => r.score < 0.85 || r.confidence !== 'high');
  const highConfidenceRows = rows.filter(r => r.score >= 0.85 && r.confidence === 'high');

  const selectedRows = [...subThresholdRows, ...highConfidenceRows].slice(0, 4);

  return selectedRows.map((row, index) => {
    const isSubThreshold = row.score < 0.85 || row.confidence !== 'high';
    const isSafe = !isSubThreshold;

    let reason = '';
    if (isSubThreshold) {
      reason = `Sub-threshold mapping proposal. Applying this maps ${row.sourceField} directly to ${row.targetField} but carries moderate type drift or confidence warnings (${Math.round(row.score * 100)}% score).`;
    } else if (row.signals?.includes('knowledge') || row.signals?.includes('canonical')) {
      reason = `Centralized domain knowledge maps technical field ${row.sourceField} directly to ${row.targetField} with active metadata validation.`;
    } else {
      reason = `Semantic analysis confirms ${row.sourceField} aligns with ${row.targetField} based on historical catalog reuse fit.`;
    }

    return {
      id: `prop_${row.id}_${index}_${Date.now()}`,
      sourceField: row.sourceField,
      suggestedTargetField: row.targetField || 'UNMAPPED',
      confidence: row.confidence,
      reason,
      isSafe,
      status: 'pending' as const
    };
  });
}

export default function App() {
  // Server-side Auth & RBAC state (token strictly in React memory)
  const [authLoading, setAuthLoading] = useState<boolean>(true);
  const [authStatus, setAuthStatus] = useState<AuthStatusResponse | null>(null);
  const [authProfile, setAuthProfile] = useState<EffectiveAuthProfile | null>(null);
  const [savedAdminSession, setSavedAdminSession] = useState<{
    token: string;
    profile: EffectiveAuthProfile;
  } | null>(null);
  const [authNotice, setAuthNotice] = useState<string | null>(null);

  // Top level Tab state with localStorage
  const [activeTab, setActiveTab] = useState<string>(() => {
    try {
      return localStorage.getItem(LOCAL_STORAGE_KEY_TAB) || 'workspace';
    } catch { return 'workspace'; }
  });

  const fetchAuthStatus = async () => {
    try {
      const res = await authFetch('/api/auth/status');
      const data = await parseAuthJson<AuthStatusResponse>(res, 'Unable to check auth status');
      setAuthStatus(data);
    } catch {
      setAuthStatus({
        authEnabled: true,
        setupRequired: false,
        envConfigured: false,
        roles: [],
        mcpRoles: ['finance_manager', 'analyst', 'restricted_user'],
        allTabs: Object.keys(TAB_LABELS),
      });
    } finally {
      setAuthLoading(false);
    }
  };

  useEffect(() => {
    setUnauthorizedHandler(() => {
      setAuthToken(null);
      setAuthProfile(null);
      setSavedAdminSession(null);
      setAuthNotice('Your session expired or the server restarted. Please sign in again.');
      fetchAuthStatus();
    });
    fetchAuthStatus();
    return () => setUnauthorizedHandler(null);
  }, []);

  useEffect(() => {
    if (authProfile && authProfile.allowedTabs.length > 0 && !authProfile.allowedTabs.includes(activeTab)) {
      setActiveTab(authProfile.allowedTabs[0]);
    }
  }, [authProfile, activeTab]);

  const handleAuthenticated = (token: string, profile: EffectiveAuthProfile) => {
    setAuthToken(token);
    setAuthProfile(profile);
    setSavedAdminSession(null);
    setAuthNotice(null);
    setAuthStatus((prev) => (prev ? { ...prev, setupRequired: false } : prev));
    if (!profile.allowedTabs.includes(activeTab) && profile.allowedTabs.length > 0) {
      setActiveTab(profile.allowedTabs[0]);
    }
  };

  const handleLogout = async () => {
    try {
      await authFetch('/api/auth/logout', { method: 'POST' });
    } catch {
      // Ignore network errors on logout
    }
    setAuthToken(null);
    setAuthProfile(null);
    setSavedAdminSession(null);
    setAuthNotice(null);
    fetchAuthStatus();
  };

  const handlePreviewRole = async (targetRole: AppRole) => {
    if (!authProfile || authProfile.role !== 'admin' || authProfile.isPreview) return;
    const currentRes = await authFetch('/api/auth/preview-role', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ role: targetRole }),
    });
    const data = await parseAuthJson<{ token: string; profile: EffectiveAuthProfile }>(
      currentRes,
      'Failed to start role preview'
    );
    const currentAdminToken = getAuthToken();
    if (currentAdminToken) {
      setSavedAdminSession({ token: currentAdminToken, profile: authProfile });
    }
    setAuthToken(data.token);
    setAuthProfile(data.profile);
    if (!data.profile.allowedTabs.includes(activeTab) && data.profile.allowedTabs.length > 0) {
      setActiveTab(data.profile.allowedTabs[0]);
    }
  };

  const handleExitPreview = () => {
    if (!savedAdminSession) {
      handleLogout();
      return;
    }
    setAuthToken(savedAdminSession.token);
    setAuthProfile(savedAdminSession.profile);
    setSavedAdminSession(null);
    setActiveTab('admin');
  };

  const handleRefreshPolicy = async () => {
    const res = await authFetch('/api/auth/me');
    const data = await parseAuthJson<{ profile: EffectiveAuthProfile }>(
      res,
      'Failed to refresh profile policy'
    );
    setAuthProfile(data.profile);
  };
  
  // Workspace sub-steps with localStorage
  const [workspaceStep, setWorkspaceStep] = useState<any>(() => {
    try {
      return localStorage.getItem(LOCAL_STORAGE_KEY_STEP) || 'setup';
    } catch { return 'setup'; }
  });
  
  // App-wide cohesive entities with localStorage
  const [mappings, setMappings] = useState<MappingRow[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_MAPPINGS);
      if (saved) {
        const parsed: MappingRow[] = JSON.parse(saved);
        return parsed.map(r => ({
          ...r,
          decisionStatus: r.decisionStatus || (r.score >= 0.85 ? 'accepted' : 'needs_review'),
          isApproved: r.isApproved !== undefined ? r.isApproved : (r.score >= 0.85)
        }));
      }
      return [];
    } catch { return []; }
  });

  const [proposals, setProposals] = useState<DecisionProposal[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_PROPOSALS);
      return saved ? JSON.parse(saved) : DECISION_PROPOSALS;
    } catch { return DECISION_PROPOSALS; }
  });

  const [catalogEntries, setCatalogEntries] = useState<CatalogEntry[]>(() => {
    try {
      const saved = localStorage.getItem(LOCAL_STORAGE_KEY_CATALOG);
      const parsed: CatalogEntry[] = saved ? JSON.parse(saved) : CATALOG_ENTRIES;
      return parsed.map(e => ({
        ...e,
        reuseFitScore: e.reuseFitScore <= 1.0 ? Math.round(e.reuseFitScore * 100) : e.reuseFitScore
      }));
    } catch { return CATALOG_ENTRIES; }
  });

  const [benchmarkDatasets, setBenchmarkDatasets] = useState<BenchmarkDataset[]>(() => {
    try {
      const saved = localStorage.getItem('semantra_benchmark_datasets_v2');
      return saved ? JSON.parse(saved) : BENCHMARK_DATASETS;
    } catch { return BENCHMARK_DATASETS; }
  });

  const [hasRunActiveWorkspace, setHasRunActiveWorkspace] = useState<boolean>(() => {
    try { return localStorage.getItem('semantra_benchmark_has_run_v2') === 'true'; }
    catch { return false; }
  });

  const [lastRunTimestamp, setLastRunTimestamp] = useState<string | null>(() => {
    try { return localStorage.getItem('semantra_benchmark_last_run_timestamp_v2'); }
    catch { return null; }
  });

  const [selectedBenchmarkDatasetId, setSelectedBenchmarkDatasetId] = useState<string>(() => {
    try { return localStorage.getItem('semantra_benchmark_selected_dataset_id_v2') || 'active_workspace'; }
    catch { return 'active_workspace'; }
  });

  const [useGoldenMaster, setUseGoldenMaster] = useState<boolean>(() => {
    try { return localStorage.getItem('semantra_benchmark_use_golden_master_v2') === 'true'; }
    catch { return false; }
  });

  const [hasAudited, setHasAudited] = useState<boolean>(() => {
    try { return localStorage.getItem('semantra_benchmark_has_audited_v2') === 'true'; }
    catch { return false; }
  });

  const [customGoldenUploaded, setCustomGoldenUploaded] = useState<boolean>(() => {
    try { return localStorage.getItem('semantra_benchmark_custom_golden_uploaded_v2') === 'true'; }
    catch { return false; }
  });

  const [customGoldenFields, setCustomGoldenFields] = useState<{ field: string; expectedTransformation: string; desc: string }[]>(() => {
    try {
      const saved = localStorage.getItem('semantra_benchmark_custom_golden_fields_v2');
      return saved ? JSON.parse(saved) : [];
    } catch { return []; }
  });

  const [stewardshipItems, setStewardshipItems] = useState<StewardshipItem[]>(STEWARDSHIP_ITEMS);
  const [canonicalConcepts, setCanonicalConcepts] = useState<CanonicalConcept[]>(CANONICAL_CONCEPTS);
  const [correctionRules] = useState<CorrectionRule[]>(CORRECTION_RULES);

  // AI Model Runtime Configuration
  const [aiConfig, setAiConfig] = useState<AIModelConfig>(() => {
    try {
      const saved = localStorage.getItem('semantra_ai_config_v2');
      if (saved) {
        const parsed = JSON.parse(saved);
        if (parsed.modelName === 'gemini-3.6-flash' || parsed.modelName === 'gemini-3.7-flash' || parsed.modelName === 'gemini-3.8-flash') parsed.modelName = 'gemini-4-hydrogen';
        if (parsed.provider === 'lmstudio') {
          parsed.provider = 'local';
          parsed.localEngine = 'lmstudio';
        } else if (parsed.provider === 'ollama') {
          parsed.provider = 'local';
          parsed.localEngine = 'ollama';
        }
        if (parsed.provider === 'local' && !parsed.localEngine) {
          parsed.localEngine = 'ollama';
        }
        // Strictly strip any legacy client-side apiKey from cached browser storage
        delete parsed.apiKey;
        return parsed;
      }
    } catch {}
    return {
      provider: 'gemini',
      modelName: 'gemini-4-hydrogen',
      localEngine: 'ollama',
      temperature: 0.2,
      topP: 0.95,
      enableGuardrails: true,
      promptPacking: 'dynamic',
      systemInstruction: 'You are Semantra Bounded AI. Evaluate candidate schema mappings strictly against provided closed candidate pairs.',
      isCustomModel: false
    };
  });

  useEffect(() => {
    try {
      const sanitizedConfig = { ...aiConfig } as Record<string, unknown>;
      delete sanitizedConfig.apiKey;
      localStorage.setItem('semantra_ai_config_v2', JSON.stringify(sanitizedConfig));
    } catch {}
  }, [aiConfig]);

  // Optional Enterprise Features (Anomaly Shield & Semantic Vector Cache)
  const [enterpriseFeatures, setEnterpriseFeatures] = useState<EnterpriseFeaturesConfig>(() => {
    try {
      const saved = localStorage.getItem('semantra_enterprise_features_v2');
      if (saved) return JSON.parse(saved);
    } catch {}
    return {
      anomalyDetection: {
        enabled: false, // Default is OFF / Optional
        zScoreThreshold: 3.0,
        movingWindowSize: 100,
        actionOnAnomaly: 'quarantine_dlq',
        isolationForestEnabled: false
      },
      semanticCache: {
        enabled: false, // Default is OFF / Optional
        similarityThreshold: 0.90,
        cacheTtlHours: 72,
        engine: 'redis_vector'
      }
    };
  });

  // Sync enterprise features to localStorage
  React.useEffect(() => {
    try {
      localStorage.setItem('semantra_enterprise_features_v2', JSON.stringify(enterpriseFeatures));
    } catch {}
  }, [enterpriseFeatures]);

  const [selectedPreset, setSelectedPreset] = useState<string>(() => {
    try {
      return localStorage.getItem(LOCAL_STORAGE_KEY_PRESET) || 'customer_sales_area';
    } catch { return 'customer_sales_area'; }
  });

  // Custom uploaded files & parsed schemas (session persisted)
  const [parsedSourceSchema, setParsedSourceSchema] = useState<ParsedSchema | null>(() => {
    try {
      const saved = localStorage.getItem('semantra_parsed_source_schema');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  const [parsedTargetSchema, setParsedTargetSchema] = useState<ParsedSchema | null>(() => {
    try {
      const saved = localStorage.getItem('semantra_parsed_target_schema');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  const [parsedSourceCompanionSchema, setParsedSourceCompanionSchema] = useState<ParsedSchema | null>(() => {
    try {
      const saved = localStorage.getItem('semantra_parsed_source_companion_schema');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  const [parsedTargetCompanionSchema, setParsedTargetCompanionSchema] = useState<ParsedSchema | null>(() => {
    try {
      const saved = localStorage.getItem('semantra_parsed_target_companion_schema');
      return saved ? JSON.parse(saved) : null;
    } catch { return null; }
  });

  const [sourceFileType, setSourceFileType] = useState<IngestFileContentType>(() => {
    try {
      return (localStorage.getItem('semantra_source_file_type') as IngestFileContentType) || 'raw_data';
    } catch { return 'raw_data'; }
  });

  const [targetFileType, setTargetFileType] = useState<IngestFileContentType>(() => {
    try {
      return (localStorage.getItem('semantra_target_file_type') as IngestFileContentType) || 'schema_data';
    } catch { return 'schema_data'; }
  });

  const [sourceAutoDetected, setSourceAutoDetected] = useState<boolean>(false);
  const [targetAutoDetected, setTargetAutoDetected] = useState<boolean>(false);

  const [sourceFile, setSourceFile] = useState<File | null>(null);
  const [targetFile, setTargetFile] = useState<File | null>(null);
  const [sourceCompanionFile, setSourceCompanionFile] = useState<File | null>(null);
  const [targetCompanionFile, setTargetCompanionFile] = useState<File | null>(null);

  const [sourceAiSummary, setSourceAiSummary] = useState<string | null>(null);
  const [targetAiSummary, setTargetAiSummary] = useState<string | null>(null);
  const [sourceAiDomainContext, setSourceAiDomainContext] = useState<string | null>(null);
  const [targetAiDomainContext, setTargetAiDomainContext] = useState<string | null>(null);
  const [sourceCompanionStatus, setSourceCompanionStatus] = useState<string | null>(null);
  const [targetCompanionStatus, setTargetCompanionStatus] = useState<string | null>(null);

  const [sourceCompanionMapping, setSourceCompanionMapping] = useState<CompanionColMapping>({
    nameCol: 'Column',
    descCol: 'Description',
    typeCol: 'Type',
    sampleCol: 'Sample Values',
  });

  const [targetCompanionMapping, setTargetCompanionMapping] = useState<CompanionColMapping>({
    nameCol: 'Column',
    descCol: 'Description',
    typeCol: 'Type',
    sampleCol: 'Sample Values',
  });

  // Workspace Context states
  const [workspaceSourceSystem, setWorkspaceSourceSystem] = useState<string>(() => {
    try { return localStorage.getItem('semantra_workspace_source_system') || ''; }
    catch { return ''; }
  });
  const [workspaceBusinessDomain, setWorkspaceBusinessDomain] = useState<string>(() => {
    try { return localStorage.getItem('semantra_workspace_business_domain') || ''; }
    catch { return ''; }
  });
  const [workspaceIntegrationName, setWorkspaceIntegrationName] = useState<string>(() => {
    try { return localStorage.getItem('semantra_workspace_integration_name') || ''; }
    catch { return ''; }
  });

  React.useEffect(() => {
    try { localStorage.setItem('semantra_workspace_source_system', workspaceSourceSystem); } catch (e) {}
  }, [workspaceSourceSystem]);

  React.useEffect(() => {
    try { localStorage.setItem('semantra_workspace_business_domain', workspaceBusinessDomain); } catch (e) {}
  }, [workspaceBusinessDomain]);

  React.useEffect(() => {
    try { localStorage.setItem('semantra_workspace_integration_name', workspaceIntegrationName); } catch (e) {}
  }, [workspaceIntegrationName]);

  const [activeMappingMode, setActiveMappingMode] = useState<MappingMode>('standard');
  const [workspaceMode, setWorkspaceMode] = useState<'standard' | 'reverse_engineering'>('standard');
  const [isMappingLoading, setIsMappingLoading] = useState(false);
  const [isHelpOpen, setIsHelpOpen] = useState(false);
  const [isPresentationsOpen, setIsPresentationsOpen] = useState(false);
  const [isResetModalOpen, setIsResetModalOpen] = useState(false);

  // Sync state to localStorage
  React.useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_MAPPINGS, JSON.stringify(mappings));
    } catch (e) { console.error(e); }
  }, [mappings]);

  React.useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_CATALOG, JSON.stringify(catalogEntries));
    } catch (e) { console.error(e); }
  }, [catalogEntries]);

  React.useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_PROPOSALS, JSON.stringify(proposals));
    } catch (e) { console.error(e); }
  }, [proposals]);

  React.useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_PRESET, selectedPreset);
    } catch (e) { console.error(e); }
  }, [selectedPreset]);

  React.useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_STEP, workspaceStep);
    } catch (e) { console.error(e); }
  }, [workspaceStep]);

  React.useEffect(() => {
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_TAB, activeTab);
    } catch (e) { console.error(e); }
  }, [activeTab]);

  React.useEffect(() => {
    try { localStorage.setItem('semantra_benchmark_datasets_v2', JSON.stringify(benchmarkDatasets)); } catch (e) {}
  }, [benchmarkDatasets]);

  React.useEffect(() => {
    try { localStorage.setItem('semantra_benchmark_has_run_v2', String(hasRunActiveWorkspace)); } catch (e) {}
  }, [hasRunActiveWorkspace]);

  React.useEffect(() => {
    try {
      if (lastRunTimestamp) {
        localStorage.setItem('semantra_benchmark_last_run_timestamp_v2', lastRunTimestamp);
      } else {
        localStorage.removeItem('semantra_benchmark_last_run_timestamp_v2');
      }
    } catch (e) {}
  }, [lastRunTimestamp]);

  React.useEffect(() => {
    try { localStorage.setItem('semantra_benchmark_selected_dataset_id_v2', selectedBenchmarkDatasetId); } catch (e) {}
  }, [selectedBenchmarkDatasetId]);

  React.useEffect(() => {
    try { localStorage.setItem('semantra_benchmark_use_golden_master_v2', String(useGoldenMaster)); } catch (e) {}
  }, [useGoldenMaster]);

  React.useEffect(() => {
    try { localStorage.setItem('semantra_benchmark_has_audited_v2', String(hasAudited)); } catch (e) {}
  }, [hasAudited]);

  React.useEffect(() => {
    try { localStorage.setItem('semantra_benchmark_custom_golden_uploaded_v2', String(customGoldenUploaded)); } catch (e) {}
  }, [customGoldenUploaded]);

  React.useEffect(() => {
    try { localStorage.setItem('semantra_benchmark_custom_golden_fields_v2', JSON.stringify(customGoldenFields)); } catch (e) {}
  }, [customGoldenFields]);

  React.useEffect(() => {
    try {
      if (parsedSourceSchema) {
        localStorage.setItem('semantra_parsed_source_schema', JSON.stringify(parsedSourceSchema));
      } else {
        localStorage.removeItem('semantra_parsed_source_schema');
      }
    } catch (e) { console.error(e); }
  }, [parsedSourceSchema]);

  React.useEffect(() => {
    try {
      if (parsedTargetSchema) {
        localStorage.setItem('semantra_parsed_target_schema', JSON.stringify(parsedTargetSchema));
      } else {
        localStorage.removeItem('semantra_parsed_target_schema');
      }
    } catch (e) { console.error(e); }
  }, [parsedTargetSchema]);

  React.useEffect(() => {
    try {
      if (parsedSourceCompanionSchema) {
        localStorage.setItem('semantra_parsed_source_companion_schema', JSON.stringify(parsedSourceCompanionSchema));
      } else {
        localStorage.removeItem('semantra_parsed_source_companion_schema');
      }
    } catch (e) { console.error(e); }
  }, [parsedSourceCompanionSchema]);

  React.useEffect(() => {
    try {
      if (parsedTargetCompanionSchema) {
        localStorage.setItem('semantra_parsed_target_companion_schema', JSON.stringify(parsedTargetCompanionSchema));
      } else {
        localStorage.removeItem('semantra_parsed_target_companion_schema');
      }
    } catch (e) { console.error(e); }
  }, [parsedTargetCompanionSchema]);

  React.useEffect(() => {
    try {
      localStorage.setItem('semantra_source_file_type', sourceFileType);
    } catch (e) { console.error(e); }
  }, [sourceFileType]);

  React.useEffect(() => {
    try {
      localStorage.setItem('semantra_target_file_type', targetFileType);
    } catch (e) { console.error(e); }
  }, [targetFileType]);

  // Publish / Promote current workspace integration into Enterprise Catalog
  const handlePublishToCatalog = () => {
    if (mappings.length === 0) return;

    const newId = `cat_user_${Date.now()}`;
    const firstField = mappings[0]?.sourceField || 'SRC';
    const isCustom = selectedPreset === 'custom_upload' || !['customer_sales_area', 'material_master', 'supplier_master', 'generic_account_master'].includes(selectedPreset);
    
    const titleName = isCustom
      ? `Custom Integration - ${firstField} (${mappings.length} Attributes)`
      : `${selectedPreset.replace(/_/g, ' ').toUpperCase()} Golden Baseline`;

    // Calculate actual fit score based on numeric mapping score (falling back to confidence tier)
    const avgConfidence = mappings.length > 0
      ? mappings.reduce((acc, m) => {
          const fallbackScore = m.confidence === 'high' ? 0.96 : m.confidence === 'medium' ? 0.72 : 0.45;
          return acc + (typeof m.score === 'number' && !Number.isNaN(m.score) ? m.score : fallbackScore);
        }, 0) / mappings.length
      : 0.96;
    
    const fitScorePct = Math.min(100, Math.max(1, Math.round(avgConfidence <= 1 ? avgConfidence * 100 : avgConfidence)));

    const newEntry: CatalogEntry = {
      id: newId,
      name: titleName,
      description: `Analyst-approved integration promoted from current Semantra workspace. Covers ${mappings.length} source attributes mapped to target schema.`,
      owner: 'Current Analyst (Slaviša M.)',
      status: 'approved',
      fieldsMapped: mappings.length,
      sourceSystem: workspaceSourceSystem || (isCustom ? 'custom_uploaded_file' : 'SAP_ECC_SD'),
      targetSystem: 'canonical_dw',
      reuseFitScore: fitScorePct,
      reuseExplanation: `${fitScorePct}% match alignment: Promoted directly after analyst verification & governance approval in Workspace Active Decisions.`,
      mappings: mappings.map(m => ({ source: m.sourceField, target: m.targetField }))
    };

    setCatalogEntries(prev => [newEntry, ...prev.filter(e => e.id !== newId)]);
  };

  // Reset workspace state back to fresh clean state
  const handleExecuteResetWorkspace = () => {
    setMappings([]);
    setSelectedPreset('customer_sales_area');
    setWorkspaceStep('setup');

    setParsedSourceSchema(null);
    setParsedTargetSchema(null);
    setParsedSourceCompanionSchema(null);
    setParsedTargetCompanionSchema(null);
    setSourceFile(null);
    setTargetFile(null);
    setSourceCompanionFile(null);
    setTargetCompanionFile(null);
    setSourceAiSummary(null);
    setTargetAiSummary(null);
    setSourceAiDomainContext(null);
    setTargetAiDomainContext(null);
    setSourceCompanionStatus(null);
    setTargetCompanionStatus(null);

    try {
      localStorage.removeItem(LOCAL_STORAGE_KEY_MAPPINGS);
      localStorage.removeItem(LOCAL_STORAGE_KEY_PRESET);
      localStorage.removeItem(LOCAL_STORAGE_KEY_STEP);
      localStorage.removeItem('semantra_parsed_source_schema');
      localStorage.removeItem('semantra_parsed_target_schema');
      localStorage.removeItem('semantra_parsed_source_companion_schema');
      localStorage.removeItem('semantra_parsed_target_companion_schema');
      localStorage.removeItem('semantra_source_file_type');
      localStorage.removeItem('semantra_target_file_type');
    } catch (e) { console.error(e); }
    setIsResetModalOpen(false);
  };


  // Trigger engine mapping execution
  const handleTriggerMapping = (mode: MappingMode, preset: string, profile: string, customMappings?: MappingRow[]) => {
    setIsMappingLoading(true);
    setSelectedPreset(preset);
    setActiveMappingMode(mode);

    setTimeout(() => {
      let seededRows: MappingRow[] = [];
      if (customMappings && customMappings.length > 0) {
        seededRows = customMappings;
      } else if (preset === 'customer_sales_area') {
        seededRows = [...SAP_CUSTOMER_SALES_AREA_MAPPINGS];
      } else if (preset === 'material_master') {
        seededRows = [...SAP_MATERIAL_MASTER_MAPPINGS];
      } else if (preset === 'supplier_master') {
        seededRows = [...SAP_SUPPLIER_MASTER_MAPPINGS];
      } else if (preset === 'generic_account_master') {
        seededRows = [...GENERIC_ACCOUNT_MASTER_MAPPINGS];
      }

      // Ensure auto-accepted status for score >= 0.85 while preserving originalScore
      seededRows = seededRows.map(row => ({
        ...row,
        originalScore: row.originalScore ?? row.score,
        decisionStatus: row.decisionStatus || (row.score >= 0.85 ? 'accepted' : 'needs_review'),
        isApproved: row.isApproved !== undefined ? row.isApproved : (row.score >= 0.85)
      }));

      // If canonical mode, rewrite physical target field layout references to Virtual Concepts
      if (mode === 'canonical') {
        seededRows = seededRows.map(row => ({
          ...row,
          isVirtual: true,
          targetField: row.targetField.startsWith('CANONICAL_') ? row.targetField : `CANONICAL_${row.targetField.toUpperCase()}`,
          targetType: 'VIRTUAL_CONCEPT',
          targetDesc: `Promoted semantic central concept representation for ${row.sourceField}`
        }));
      }

      setMappings(seededRows);
      setProposals(generateProposalsFromMappings(seededRows));
      setIsMappingLoading(false);
      setWorkspaceStep('review');
    }, 1200);
  };

  // Import approved mappings from Enterprise Catalog directly
  const handleImportCatalogMappings = (entry: CatalogEntry) => {
    // Determine mapping presets from selected entry
    let presetId = 'customer_sales_area';
    if (entry.id === 'cat_2') presetId = 'material_master';
    if (entry.id === 'cat_3') presetId = 'supplier_master';
    if (entry.id === 'cat_4') presetId = 'generic_account_master';

    setSelectedPreset(presetId);
    setActiveMappingMode('standard');
    
    let importedRows: MappingRow[] = [];
    if (presetId === 'customer_sales_area') {
      importedRows = [...SAP_CUSTOMER_SALES_AREA_MAPPINGS];
    } else if (presetId === 'material_master') {
      importedRows = [...SAP_MATERIAL_MASTER_MAPPINGS];
    } else if (presetId === 'supplier_master') {
      importedRows = [...SAP_SUPPLIER_MASTER_MAPPINGS];
    } else if (presetId === 'generic_account_master') {
      importedRows = [...GENERIC_ACCOUNT_MASTER_MAPPINGS];
    }

    setMappings(importedRows);
    setProposals(generateProposalsFromMappings(importedRows));
    setActiveTab('workspace');
    setWorkspaceStep('review');
  };

  // Import reverse-engineered contract mappings from Mode 2 into Mode 1 Mapping Pipeline
  const handleImportContractMappingsToMode1 = (importedRows: MappingRow[], _sourceSys: string, _targetSys: string) => {
    setMappings(importedRows);
    setProposals(generateProposalsFromMappings(importedRows));
    try {
      localStorage.setItem(LOCAL_STORAGE_KEY_MAPPINGS, JSON.stringify(importedRows));
    } catch {}
    setWorkspaceMode('standard');
    setWorkspaceStep('review');
  };

  // Promote a proposed canonical model from Mode 2 directly to Canonical Catalog
  const handlePromoteCanonicalConcept = (concept: CanonicalConcept) => {
    setCanonicalConcepts(prev => {
      const exists = prev.some(c => c.concept_id === concept.concept_id);
      const updated = exists 
        ? prev.map(c => c.concept_id === concept.concept_id ? concept : c)
        : [concept, ...prev];
      try {
        localStorage.setItem('semantra_canonical_concepts_v2', JSON.stringify(updated));
      } catch {}
      return updated;
    });
  };

  // Target dropdown list selector matching selectedPreset or uploaded target schema
  const getActiveTargetFields = () => {
    if (parsedTargetSchema && parsedTargetSchema.fields.length > 0) {
      return parsedTargetSchema.fields.map(f => ({
        field: f,
        type: parsedTargetSchema.fieldTypes?.[f] || 'VARCHAR(50)',
        desc: parsedTargetSchema.fieldDescriptions?.[f] || `Uploaded target attribute ${f}`
      }));
    }
    if (selectedPreset === 'material_master') return MATERIAL_MASTER_TARGET_FIELDS;
    if (selectedPreset === 'supplier_master') return SUPPLIER_MASTER_TARGET_FIELDS;
    if (selectedPreset === 'generic_account_master') return GENERIC_ACCOUNT_MASTER_TARGET_FIELDS;
    return CUSTOMER_SALES_AREA_TARGET_FIELDS;
  };

  // Render top-level Active Tab panel
  const renderTabContent = () => {
    switch (activeTab) {
      case 'workspace':
        return (
          <div className="space-y-6">
            {/* Top Workspace Workflow Type Selector Bar */}
            <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-3">
                <span className="text-xs font-mono font-bold text-slate-400 uppercase tracking-wider">Workflow Type:</span>
                <div className="inline-flex rounded-lg bg-slate-100 p-1 border border-slate-200 text-xs font-medium">
                  <button
                    onClick={() => setWorkspaceMode('standard')}
                    className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 cursor-pointer transition-all ${
                      workspaceMode === 'standard'
                        ? 'bg-white text-slate-900 font-bold shadow-xs border border-slate-200'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Layers className="w-3.5 h-3.5 text-indigo-600" />
                    <span>Tabular &amp; Schemas</span>
                  </button>
                  <button
                    onClick={() => setWorkspaceMode('reverse_engineering')}
                    className={`px-3 py-1.5 rounded-md flex items-center gap-1.5 cursor-pointer transition-all ${
                      workspaceMode === 'reverse_engineering'
                        ? 'bg-indigo-600 text-white font-bold shadow-xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Network className="w-3.5 h-3.5 text-indigo-200" />
                    <span>Contract Reverse Engineering</span>
                  </button>
                </div>
              </div>

              <span className="text-[11px] font-mono text-slate-400 self-end md:self-auto">
                {workspaceMode === 'standard' 
                  ? 'CSV / Excel / Schema Dictionaries' 
                  : 'Middleware JSON / XML / OData Contracts'}
              </span>
            </div>

            {/* Render selected workspace mode view */}
            {workspaceMode === 'reverse_engineering' ? (
              <ContractReverseEngineeringView 
                onImportToWorkspace={handleImportContractMappingsToMode1}
                onPromoteCanonicalConcept={handlePromoteCanonicalConcept}
                promotedConceptIds={canonicalConcepts.map(c => c.concept_id)}
              />
            ) : (
              <>
                {/* Steps Workflow Header */}
                <div className="bg-white border border-slate-200 rounded-xl p-3 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-3">
                    <div className="flex items-center gap-2 px-1">
                      <FolderGit2 className="w-5 h-5 text-slate-400" />
                      <span className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono">Workspace Pipeline:</span>
                    </div>

                    {/* Sub-navigation buttons */}
                    <div className="flex flex-wrap items-center gap-1">
                      {(() => {
                        const pendingApprovalCount = mappings.filter(m => !m.isApproved).length;
                        return [
                          { id: 'setup', label: '1. Ingest Setup', icon: Layers, enabled: true, badge: 0 },
                          { id: 'review', label: '2. Trust Review', icon: Eye, enabled: mappings.length > 0, badge: 0 },
                          { id: 'decisions', label: '3. Active Decisions', icon: Sliders, enabled: mappings.length > 0, badge: pendingApprovalCount },
                          { id: 'output', label: '4. Code Output', icon: FileCode2, enabled: mappings.length > 0, badge: 0 },
                          { id: 'ba_report', label: '5. BA Report', icon: FileText, enabled: mappings.length > 0, badge: 0 },
                          { id: 'execution', label: '6. HITL Execution', icon: ShieldCheck, enabled: mappings.length > 0, badge: 0 }
                        ].map((step) => {
                          const Icon = step.icon;
                          const isCurrent = workspaceStep === step.id;
                          const canNavigate = step.enabled;
                          return (
                            <button
                              key={step.id}
                              onClick={() => canNavigate && setWorkspaceStep(step.id as any)}
                              disabled={!canNavigate}
                              className={`flex items-center gap-2 px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                                isCurrent 
                                  ? 'bg-slate-900 text-white shadow-sm' 
                                  : canNavigate 
                                  ? 'text-slate-600 hover:bg-slate-100/80 hover:text-slate-900' 
                                  : 'text-slate-300 cursor-not-allowed'
                              }`}
                            >
                              <Icon className="w-3.5 h-3.5" />
                              <span>{step.label}</span>
                              {step.badge > 0 && (
                                <span
                                  className={`px-1.5 py-0.5 text-[10px] font-mono rounded font-bold ${
                                    isCurrent ? 'bg-amber-400 text-slate-950' : 'bg-amber-100 text-amber-800'
                                  }`}
                                  title={`${step.badge} mappings awaiting approval`}
                                >
                                  {step.badge}
                                </span>
                              )}
                            </button>
                          );
                        });
                      })()}
                    </div>
                  </div>

                  {/* Far-right reset workspace button, safely isolated */}
                  {mappings.length > 0 && (
                    <button
                      onClick={() => setIsResetModalOpen(true)}
                      className="px-3 py-1.5 text-xs font-mono font-medium text-slate-500 hover:text-rose-600 bg-slate-50 hover:bg-rose-50 border border-slate-200 hover:border-rose-200 rounded-lg transition-all flex items-center gap-1.5 shrink-0 self-end md:self-auto cursor-pointer"
                      title="Clear current workspace mapping state"
                    >
                      <RotateCcw className="w-3.5 h-3.5 text-slate-400 group-hover:text-rose-500" />
                      <span>Reset Workspace</span>
                    </button>
                  )}
                </div>

                {/* Active Sub-step view rendering */}
                {workspaceStep === 'setup' && (
                  <WorkspaceSetup 
                    onTriggerMapping={handleTriggerMapping} 
                    isLoading={isMappingLoading} 
                    canonicalConcepts={canonicalConcepts}
                    aiProvider={aiConfig.provider}
                    aiModelName={aiConfig.modelName}
                    selectedPreset={selectedPreset}
                    setSelectedPreset={setSelectedPreset}
                    sourceFile={sourceFile}
                    setSourceFile={setSourceFile}
                    targetFile={targetFile}
                    setTargetFile={setTargetFile}
                    sourceFileType={sourceFileType}
                    setSourceFileType={setSourceFileType}
                    targetFileType={targetFileType}
                    setTargetFileType={setTargetFileType}
                    sourceAutoDetected={sourceAutoDetected}
                    setSourceAutoDetected={setSourceAutoDetected}
                    targetAutoDetected={targetAutoDetected}
                    setTargetAutoDetected={setTargetAutoDetected}
                    parsedSourceSchema={parsedSourceSchema}
                    setParsedSourceSchema={setParsedSourceSchema}
                    parsedTargetSchema={parsedTargetSchema}
                    setParsedTargetSchema={setParsedTargetSchema}
                    sourceCompanionFile={sourceCompanionFile}
                    setSourceCompanionFile={setSourceCompanionFile}
                    targetCompanionFile={targetCompanionFile}
                    setTargetCompanionFile={setTargetCompanionFile}
                    parsedSourceCompanionSchema={parsedSourceCompanionSchema}
                    setParsedSourceCompanionSchema={setParsedSourceCompanionSchema}
                    parsedTargetCompanionSchema={parsedTargetCompanionSchema}
                    setParsedTargetCompanionSchema={setParsedTargetCompanionSchema}
                    sourceAiSummary={sourceAiSummary}
                    setSourceAiSummary={setSourceAiSummary}
                    targetAiSummary={targetAiSummary}
                    setTargetAiSummary={setTargetAiSummary}
                    sourceAiDomainContext={sourceAiDomainContext}
                    setSourceAiDomainContext={setSourceAiDomainContext}
                    targetAiDomainContext={targetAiDomainContext}
                    setTargetAiDomainContext={setTargetAiDomainContext}
                    sourceCompanionStatus={sourceCompanionStatus}
                    setSourceCompanionStatus={setSourceCompanionStatus}
                    targetCompanionStatus={targetCompanionStatus}
                    setTargetCompanionStatus={setTargetCompanionStatus}
                    sourceCompanionMapping={sourceCompanionMapping}
                    setSourceCompanionMapping={setSourceCompanionMapping}
                    targetCompanionMapping={targetCompanionMapping}
                    setTargetCompanionMapping={setTargetCompanionMapping}
                    workspaceSourceSystem={workspaceSourceSystem}
                    setWorkspaceSourceSystem={setWorkspaceSourceSystem}
                    workspaceBusinessDomain={workspaceBusinessDomain}
                    setWorkspaceBusinessDomain={setWorkspaceBusinessDomain}
                    workspaceIntegrationName={workspaceIntegrationName}
                    setWorkspaceIntegrationName={setWorkspaceIntegrationName}
                  />
                )}
                {workspaceStep === 'review' && (
                  <WorkspaceReview mappings={mappings} setMappings={setMappings} onNextStep={() => setWorkspaceStep('decisions')} />
                )}
                {workspaceStep === 'decisions' && (
                  <WorkspaceDecisions 
                    mappings={mappings} 
                    setMappings={setMappings} 
                    proposals={proposals} 
                    setProposals={setProposals} 
                    onNextStep={() => setWorkspaceStep('output')}
                    targetFields={getActiveTargetFields()}
                  />
                )}
                {workspaceStep === 'output' && (
                  <WorkspaceOutput 
                    mappings={mappings} 
                    selectedPreset={selectedPreset} 
                    onPublishToCatalog={handlePublishToCatalog}
                    onUpdateMappings={setMappings}
                    onNavigateToHITL={() => setWorkspaceStep('execution')}
                    enterpriseFeatures={enterpriseFeatures}
                  />
                )}
                {workspaceStep === 'ba_report' && (
                  <WorkspaceBAReport 
                    mappings={mappings} 
                    selectedPreset={selectedPreset} 
                    aiConfig={aiConfig}
                  />
                )}
                {workspaceStep === 'execution' && (
                  <HumanInTheLoopExecutionConsole 
                    activeMappings={mappings} 
                    selectedPreset={selectedPreset}
                    parsedSourceSchema={parsedSourceSchema}
                    parsedTargetSchema={parsedTargetSchema}
                    isWorkspacePipelineMode={true}
                    onPublishToCatalog={handlePublishToCatalog}
                    onReturnToWorkspace={() => setWorkspaceStep('output')}
                  />
                )}
              </>
            )}
          </div>
        );

      case 'catalog':
        return (
          <CatalogView 
            catalogEntries={catalogEntries} 
            onImportMappings={handleImportCatalogMappings} 
            onUpdateCatalog={setCatalogEntries}
          />
        );

      case 'benchmarks':
        return (
          <BenchmarksView 
            benchmarkDatasets={benchmarkDatasets} 
            setBenchmarkDatasets={setBenchmarkDatasets}
            correctionRules={correctionRules}
            mappings={mappings}
            selectedPreset={selectedPreset}
            onUpdateMappings={setMappings}
            hasRunActiveWorkspace={hasRunActiveWorkspace}
            setHasRunActiveWorkspace={setHasRunActiveWorkspace}
            lastRunTimestamp={lastRunTimestamp}
            setLastRunTimestamp={setLastRunTimestamp}
            selectedDatasetId={selectedBenchmarkDatasetId}
            setSelectedDatasetId={setSelectedBenchmarkDatasetId}
            useGoldenMaster={useGoldenMaster}
            setUseGoldenMaster={setUseGoldenMaster}
            hasAudited={hasAudited}
            setHasAudited={setHasAudited}
            customGoldenUploaded={customGoldenUploaded}
            setCustomGoldenUploaded={setCustomGoldenUploaded}
            customGoldenFields={customGoldenFields}
            setCustomGoldenFields={setCustomGoldenFields}
          />
        );

      case 'admin':
        return (
          <AdminView 
            canonicalConcepts={canonicalConcepts} 
            setCanonicalConcepts={setCanonicalConcepts}
            stewardshipItems={stewardshipItems} 
            setStewardshipItems={setStewardshipItems}
            isAdmin={authProfile?.role === 'admin' && !authProfile?.isPreview}
            currentUsername={authProfile?.username || ''}
            onPreviewRole={handlePreviewRole}
            onPolicyUpdated={handleRefreshPolicy}
          />
        );

      case 'system':
        return (
          <SystemConfigView 
            aiConfig={aiConfig}
            setAiConfig={setAiConfig}
            enterpriseFeatures={enterpriseFeatures}
            setEnterpriseFeatures={setEnterpriseFeatures}
          />
        );

      case 'hitl_execution':
        return (
          <HumanInTheLoopExecutionConsole 
            activeMappings={mappings} 
            selectedPreset={selectedPreset}
            parsedSourceSchema={parsedSourceSchema}
            parsedTargetSchema={parsedTargetSchema}
            isWorkspacePipelineMode={false}
            onPublishToCatalog={handlePublishToCatalog}
            onReturnToWorkspace={() => { setActiveTab('workspace'); setWorkspaceStep('review'); }}
          />
        );

      case 'schema_drift':
        return <SchemaDriftStudio />;

      case 'type_coercion':
        return <JsonSchemaCoercionStudio />;

      case 'entity_resolution':
        return <EntityResolutionStudio />;

      case 'transactional_outbox':
        return <TransactionalOutboxStudio />;

      case 'protocol_translation':
        return <MultiProtocolTranslationStudio />;

      case 'mcp_gateway':
        return (
          <McpGatewayStudio
            catalogEntries={catalogEntries}
            workspaceMappings={mappings}
            canonicalConcepts={canonicalConcepts}
            aiProvider={aiConfig.provider}
            aiModelName={aiConfig.modelName}
            allowedMcpRoles={authProfile?.allowedMcpRoles}
            defaultMcpRole={authProfile?.defaultMcpRole}
          />
        );

      default:
        return null;
    }
  };

  if (authLoading) {
    return (
      <div className="min-h-screen soft-slate-canvas flex items-center justify-center p-6 font-sans text-slate-600">
        <div className="text-xs font-mono uppercase tracking-widest">Checking session...</div>
      </div>
    );
  }

  if (!authProfile) {
    return (
      <LoginScreen
        setupRequired={Boolean(authStatus?.setupRequired)}
        envConfigured={Boolean(authStatus?.envConfigured)}
        onAuthenticated={handleAuthenticated}
        sessionNotice={authNotice}
      />
    );
  }

  const isTabAllowed = authProfile.allowedTabs.includes(activeTab);

  return (
    <div className="min-h-screen soft-slate-canvas flex font-sans text-slate-800">
      {/* Sidebar Navigation */}
      <Sidebar 
        activeTab={activeTab} 
        workspaceStep={workspaceStep}
        setActiveTab={setActiveTab} 
        activeProvider={aiConfig.provider}
        activeModelName={aiConfig.modelName} 
        onOpenHelp={() => setIsHelpOpen(true)}
        onOpenPresentations={() => setIsPresentationsOpen(true)}
        mappingCount={mappings.length}
        lowConfidenceCount={mappings.filter(m => m.confidence === 'low' || m.confidence === 'medium').length}
        selectedPreset={selectedPreset}
        allowedTabs={authProfile.allowedTabs}
      />

      {/* Main Layout Container */}
      <main className="flex-1 flex flex-col min-w-0 soft-slate-main">
        {/* Role Preview Banner */}
        {authProfile.isPreview && (
          <div className="bg-amber-100 border-b border-amber-300 px-8 py-2 flex flex-wrap items-center justify-between gap-2 text-xs text-amber-900">
            <div className="flex items-center gap-2 font-medium">
              <Eye className="w-3.5 h-3.5 text-amber-700 shrink-0" />
              <span>
                Previewing application as <strong>{APP_ROLE_LABELS[authProfile.role]}</strong> ({authProfile.allowedTabs.length} screens · MCP: <code className="font-mono">{authProfile.allowedMcpRoles.join(', ')}</code>)
              </span>
            </div>
            <button
              type="button"
              onClick={handleExitPreview}
              className="px-3 py-1 bg-amber-900 hover:bg-amber-800 text-white rounded-md text-[11px] font-semibold transition-colors cursor-pointer"
            >
              Return to Admin
            </button>
          </div>
        )}

        {/* Top Navbar */}
        <header className="bg-white border-b border-slate-200 h-16 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-2.5">
            <span className="text-xs font-mono font-bold text-slate-600 uppercase tracking-wider bg-slate-100 px-2.5 py-1 rounded">
              {TAB_LABELS[activeTab] || activeTab}
            </span>
            {!authProfile.canEdit && (
              <span className="inline-flex items-center gap-1 text-[10px] font-mono font-semibold text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded uppercase">
                <Lock className="w-3 h-3" />
                Read-Only
              </span>
            )}
          </div>

          <div className="flex items-center gap-3">
            <PWAInstallButton />
            {/* Governed MCP Gateway Quick Access */}
            {authProfile.allowedTabs.includes('mcp_gateway') && (
              <button
                onClick={() => setActiveTab('mcp_gateway')}
                className={`flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-mono font-semibold transition-colors cursor-pointer ${
                  activeTab === 'mcp_gateway'
                    ? 'border-emerald-300 bg-emerald-50 text-emerald-800'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
                title="Open Governed MCP Gateway for external AI clients (/mcp)"
              >
                <span className="w-2 h-2 rounded-full bg-emerald-500"></span>
                <span>MCP: {authProfile.defaultMcpRole}</span>
              </button>
            )}
            {/* Active AI Model Badge */}
            {authProfile.allowedTabs.includes('system') && (
              <button
                onClick={() => setActiveTab('system')}
                className="flex items-center gap-1.5 px-3 py-1 rounded-full border border-indigo-100 bg-indigo-50/60 text-xs font-mono font-semibold text-indigo-700 hover:bg-indigo-100 transition-colors cursor-pointer"
                title="Click to configure AI Model & OpenAPI specs"
              >
                <Bot className="w-3.5 h-3.5 text-indigo-600" />
                <span>Model: {aiConfig.modelName}</span>
              </button>
            )}

            {/* Authenticated User & Role Pill */}
            <div className="flex items-center gap-2 pl-2 border-l border-slate-200">
              <div
                className="w-8 h-8 rounded-full bg-slate-900 text-white font-mono font-bold flex items-center justify-center text-xs shadow-inner"
                title={`${authProfile.displayName} (${authProfile.username})`}
              >
                {(authProfile.displayName || authProfile.username).slice(0, 1).toUpperCase()}
              </div>
              <div className="hidden md:flex flex-col leading-tight">
                <span className="text-xs font-semibold text-slate-900 max-w-[120px] truncate">
                  {authProfile.displayName}
                </span>
                <span className="text-[10px] font-mono uppercase text-slate-500">
                  {APP_ROLE_LABELS[authProfile.role]}
                </span>
              </div>
              <button
                type="button"
                onClick={authProfile.isPreview ? handleExitPreview : handleLogout}
                className="p-1.5 text-slate-500 hover:text-rose-700 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                title={authProfile.isPreview ? 'Exit role preview' : 'Sign out'}
              >
                <LogOut className="w-4 h-4" />
              </button>
            </div>
          </div>
        </header>


        {/* Dynamic Inner Panel Workspace */}
        <div className="flex-1 overflow-y-auto p-8 max-w-7xl w-full mx-auto">
          {isTabAllowed ? (
            renderTabContent()
          ) : (
            <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3 max-w-md mx-auto mt-12">
              <div className="w-10 h-10 rounded-full bg-rose-50 border border-rose-200 text-rose-600 flex items-center justify-center mx-auto">
                <Lock className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-bold text-slate-900">Access Restricted</h3>
              <p className="text-xs text-slate-600">
                Your current role (<strong>{APP_ROLE_LABELS[authProfile.role]}</strong>) does not have permission to view this screen.
              </p>
              <button
                type="button"
                onClick={() => setActiveTab(authProfile.allowedTabs[0] || 'workspace')}
                className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold cursor-pointer"
              >
                Go to Allowed Screen
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Global Help Documentation Modal */}
      <HelpModal isOpen={isHelpOpen} onClose={() => setIsHelpOpen(false)} />
      <PresentationsModal isOpen={isPresentationsOpen} onClose={() => setIsPresentationsOpen(false)} />
      <OfflineIndicator />

      {/* Reset Workspace Confirmation Modal */}
      {isResetModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-xs p-4 animate-fade-in font-sans">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full overflow-hidden">
            <div className="p-5 space-y-4">
              <div className="flex items-center gap-3 text-rose-600">
                <div className="p-2 bg-rose-50 rounded-lg border border-rose-100">
                  <RotateCcw className="w-5 h-5" />
                </div>
                <h3 className="text-sm font-bold text-slate-800 font-sans">Reset Workspace State?</h3>
              </div>
              <p className="text-xs text-slate-600 leading-relaxed font-sans">
                Are you sure you want to reset the current workspace? All active mappings, uploaded source data, and temporary review decisions will be cleared.
              </p>
              <div className="pt-3 flex items-center justify-end gap-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsResetModalOpen(false)}
                  className="px-3.5 py-1.5 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-lg text-xs font-semibold transition-colors cursor-pointer font-sans"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleExecuteResetWorkspace}
                  className="px-4 py-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs font-semibold transition-colors shadow-xs cursor-pointer font-sans"
                >
                  Reset Workspace
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
