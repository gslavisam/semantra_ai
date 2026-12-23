import React, { useState, useMemo } from 'react';
import { 
  CheckCircle2, 
  AlertTriangle, 
  XCircle, 
  Play, 
  Database, 
  ShieldCheck, 
  ArrowRight,
  RefreshCw,
  Download,
  Filter,
  Search,
  Check,
  Ban,
  Sparkles,
  Lock,
  UserCheck,
  FileCheck2,
  Clock,
  Layers,
  ArrowUpRight,
  HelpCircle,
  FileJson,
  Undo2,
  AlertOctagon,
  Copy,
  RotateCcw,
  Upload,
  ChevronDown,
  ChevronRight,
  ArrowLeftRight
} from 'lucide-react';
import { MappingRow } from '../types';
import { ParsedSchema } from './WorkspaceSetup';
import {
  BatchParseResult,
  applyPreviewTransformation,
  exportRowsToCsv,
  generateSampleBatchCsv,
  getUnapprovedLowConfidenceMappings,
  parseBatchFileContent,
  validateBatchRows,
} from '../utils/batchValidator';

export interface BatchRecord {
  id: string;
  sourceField: string;
  sourceValue: string;
  proposedCanonical: string;
  confidenceScore: number;
  status: 'auto_matched' | 'needs_review' | 'blocked' | 'quarantined';
  issueType: 'new_alias' | 'format_error' | 'ambiguous_match' | 'null_constraint' | 'low_confidence';
  issueDescription: string;
  similarOccurrencesCount?: number;
  aiSuggestedFix?: string;
  reviewedBy?: string;
  reviewedAt?: string;
  userOverride?: string;
  rawRow?: Record<string, string>;
  mappedRow?: Record<string, string>;
  issues?: { field: string; targetField?: string; severity: 'error' | 'warning'; message: string }[];
}

interface BatchJobMeta {
  jobId: string;
  jobName: string;
  sourceSystem: string;
  sourceFile: string;
  targetCanonicalModel: string;
  totalVolume: number;
  dataContractRef: string;
  startedAt: string;
}

interface HumanInTheLoopExecutionConsoleProps {
  activeMappings?: MappingRow[];
  selectedPreset?: string;
  parsedSourceSchema?: ParsedSchema | null;
  parsedTargetSchema?: ParsedSchema | null;
  isWorkspacePipelineMode?: boolean;
  onPublishToCatalog?: () => void;
  onReturnToWorkspace?: () => void;
}

const PRESET_JOBS: { meta: BatchJobMeta; records: BatchRecord[] }[] = [
  {
    meta: {
      jobId: 'JOB-2026-SAP-8809',
      jobName: 'SAP FI/CO General Ledger Q3 Invoices',
      sourceSystem: 'SAP S/4HANA (BAPI_INVOICE_CREATE)',
      sourceFile: 'SAP_Invoices_CEE_Q3.csv',
      targetCanonicalModel: 'Canonical.InvoiceModel (v2.2.0)',
      totalVolume: 1500,
      dataContractRef: 'ODC-INVOICE-SLA-09',
      startedAt: '2026-09-05 08:30:14 UTC'
    },
    records: [
      {
        id: 'REC-001',
        sourceField: 'VEND_TAX_NUM',
        sourceValue: 'RS100223344',
        proposedCanonical: 'tax_identification_number',
        confidenceScore: 0.98,
        status: 'auto_matched',
        issueType: 'new_alias',
        issueDescription: 'Deterministic match via registered ISO 3166 VAT syntax.'
      },
      {
        id: 'REC-002',
        sourceField: 'supplier_vat_id',
        sourceValue: 'DE811223344',
        proposedCanonical: 'tax_identification_number',
        confidenceScore: 0.84,
        status: 'needs_review',
        issueType: 'new_alias',
        issueDescription: 'New alias in Salesforce/SAP feed — requires human steward alias authorization.',
        similarOccurrencesCount: 14,
        aiSuggestedFix: 'tax_identification_number'
      },
      {
        id: 'REC-003',
        sourceField: 'POSTING_DATE_RAW',
        sourceValue: '2026/13/45',
        proposedCanonical: 'posting_date',
        confidenceScore: 0.20,
        status: 'blocked',
        issueType: 'format_error',
        issueDescription: 'Invalid date calendar format [month 13 / day 45] — type coercion failed.',
        aiSuggestedFix: '2026-12-31'
      },
      {
        id: 'REC-004',
        sourceField: 'KOSTL_COST_CTR',
        sourceValue: 'CC-99002-SRB',
        proposedCanonical: 'cost_center_id',
        confidenceScore: 0.79,
        status: 'needs_review',
        issueType: 'ambiguous_match',
        issueDescription: 'Unregistered cost center prefix. Match confidence below 85% threshold.',
        similarOccurrencesCount: 22,
        aiSuggestedFix: 'cost_center_id'
      },
      {
        id: 'REC-005',
        sourceField: 'TOTAL_GROSS_AMT',
        sourceValue: 'N/A',
        proposedCanonical: 'gross_amount_currency',
        confidenceScore: 0.15,
        status: 'blocked',
        issueType: 'null_constraint',
        issueDescription: 'Strict schema violation: non-nullable canonical field received literal "N/A".',
        aiSuggestedFix: '0.00'
      },
      {
        id: 'REC-006',
        sourceField: 'WAERS_CURR',
        sourceValue: 'DIN',
        proposedCanonical: 'currency_code',
        confidenceScore: 0.81,
        status: 'needs_review',
        issueType: 'new_alias',
        issueDescription: 'Legacy non-ISO currency acronym ("DIN" instead of "RSD").',
        similarOccurrencesCount: 38,
        aiSuggestedFix: 'currency_code'
      }
    ]
  },
  {
    meta: {
      jobId: 'JOB-2026-CRM-4102',
      jobName: 'Salesforce B2B Accounts Daily Delta',
      sourceSystem: 'Salesforce CRM (REST v58.0)',
      sourceFile: 'SFDC_Accounts_Delta_Live.json',
      targetCanonicalModel: 'Canonical.CustomerAccount (v1.4.0)',
      totalVolume: 3200,
      dataContractRef: 'ODC-CUSTOMER-B2B',
      startedAt: '2026-09-05 09:12:00 UTC'
    },
    records: [
      {
        id: 'REC-CRM-101',
        sourceField: 'DUNS_NUMBER_STR',
        sourceValue: '12-345-6789',
        proposedCanonical: 'duns_identifier',
        confidenceScore: 0.99,
        status: 'auto_matched',
        issueType: 'new_alias',
        issueDescription: 'D&B standard Dun & Bradstreet 9-digit format verified.'
      },
      {
        id: 'REC-CRM-102',
        sourceField: 'Billing_State_Code_Custom',
        sourceValue: 'Vojvodina_Reg',
        proposedCanonical: 'state_province_code',
        confidenceScore: 0.72,
        status: 'needs_review',
        issueType: 'new_alias',
        issueDescription: 'Sub-national region label does not conform to standard 2-letter ISO 3166-2.',
        similarOccurrencesCount: 19,
        aiSuggestedFix: 'state_province_code'
      },
      {
        id: 'REC-CRM-103',
        sourceField: 'ANNUAL_REV_LOCAL',
        sourceValue: '-450000.00',
        proposedCanonical: 'annual_revenue_usd',
        confidenceScore: 0.31,
        status: 'blocked',
        issueType: 'format_error',
        issueDescription: 'Domain Rule Constraint: negative annual revenue is disallowed for customer entity.',
        aiSuggestedFix: '450000.00'
      }
    ]
  }
];

function getRealisticSampleValue(
  fieldName: string,
  sampleValues?: Record<string, string>,
  previewRows?: Record<string, string>[],
  idx: number = 0
): string {
  if (sampleValues && sampleValues[fieldName] !== undefined && sampleValues[fieldName] !== '') {
    return String(sampleValues[fieldName]);
  }
  if (previewRows && previewRows.length > 0) {
    for (const r of previewRows) {
      if (r[fieldName] !== undefined && r[fieldName] !== '') {
        return String(r[fieldName]);
      }
    }
  }
  const fn = fieldName.toUpperCase();
  if (fn.includes('DATE') || fn.includes('DAT') || fn.includes('ERDAT') || fn.includes('AEDAT')) return '2026-09-01';
  if (fn.includes('AMT') || fn.includes('PRICE') || fn.includes('SALES') || fn.includes('NETWR') || fn.includes('TOTAL')) return '12,500.00';
  if (fn.includes('CURR') || fn.includes('WAERS')) return 'EUR';
  if (fn.includes('COUNTRY') || fn.includes('LAND')) return 'DE';
  if (fn.includes('CITY') || fn.includes('ORT')) return 'Munich';
  if (fn.includes('ZIP') || fn.includes('PSTLZ')) return '80331';
  if (fn.includes('EMAIL') || fn.includes('MAIL')) return 'contact@enterprise.de';
  if (fn.includes('PHONE') || fn.includes('TEL')) return '+49 89 2345 6789';
  if (fn.includes('NAME') || fn.includes('TEXT') || fn.includes('DESC')) return 'Bavaria Tech Solutions GmbH';
  if (fn.includes('ID') || fn.includes('NUM') || fn.includes('NR') || fn.includes('KUNNR') || fn.includes('MATNR') || fn.includes('LIFNR')) return `ID-${100240 + idx * 13}`;
  if (fn.includes('STATUS') || fn.includes('STAT')) return 'ACTIVE';
  if (fn.includes('ORG') || fn.includes('VKORG')) return '1000';
  if (fn.includes('CHANNEL') || fn.includes('VTWEG')) return '10';
  if (fn.includes('DIVISION') || fn.includes('SPART')) return '00';
  return `val_${fieldName.toLowerCase()}`;
}

function buildWorkspaceJob(
  mappings: MappingRow[],
  selectedPreset: string = 'customer_sales_area',
  parsedSourceSchema?: ParsedSchema | null,
  parsedTargetSchema?: ParsedSchema | null
): { meta: BatchJobMeta; records: BatchRecord[] } {
  const sourceFileName = parsedSourceSchema?.name || (selectedPreset ? `${selectedPreset}_source_feed.csv` : 'active_workspace_feed.csv');
  const sourceSystemName = parsedSourceSchema 
    ? `Uploaded Ingestion (${parsedSourceSchema.name})`
    : selectedPreset === 'customer_sales_area'
    ? 'SAP S/4HANA (KNA1/KNVV Tables)'
    : selectedPreset === 'material_master'
    ? 'SAP S/4HANA (MARA/MARC Tables)'
    : selectedPreset === 'supplier_master'
    ? 'SAP S/4HANA (LFA1/LFB1 Tables)'
    : selectedPreset === 'generic_account_master'
    ? 'Salesforce CRM (Account & Contact Object)'
    : 'Enterprise Source Feed (Batch Ingest)';

  const targetModelName = parsedTargetSchema?.name
    ? `Target: ${parsedTargetSchema.name}`
    : selectedPreset === 'customer_sales_area'
    ? 'Canonical.CustomerMaster (v2.4.0)'
    : selectedPreset === 'material_master'
    ? 'Canonical.ProductMaterial (v2.1.0)'
    : selectedPreset === 'supplier_master'
    ? 'Canonical.VendorSupplier (v2.0.0)'
    : selectedPreset === 'generic_account_master'
    ? 'Canonical.CustomerAccount (v1.5.0)'
    : 'Canonical.EnterpriseModel (v1.0.0)';

  const totalVol = parsedSourceSchema?.parsedPreviewRows?.length 
    ? Math.max(parsedSourceSchema.parsedPreviewRows.length * 150, 2400)
    : Math.max(mappings.length * 180, 1800);

  const meta: BatchJobMeta = {
    jobId: `JOB-WS-${selectedPreset.toUpperCase().replace(/[^A-Z0-9]/g, '-')}`,
    jobName: `Active Pipeline: ${parsedSourceSchema?.name || selectedPreset.replace(/_/g, ' ').toUpperCase()}`,
    sourceSystem: sourceSystemName,
    sourceFile: sourceFileName,
    targetCanonicalModel: targetModelName,
    totalVolume: totalVol,
    dataContractRef: `ODC-ACTIVE-${selectedPreset.toUpperCase().replace(/[^A-Z0-9]/g, '-')}-V2`,
    startedAt: new Date().toISOString().replace('T', ' ').substring(0, 19) + ' UTC'
  };

  const records: BatchRecord[] = mappings.map((m, idx) => {
    const val = getRealisticSampleValue(
      m.sourceField, 
      parsedSourceSchema?.sampleValues, 
      parsedSourceSchema?.parsedPreviewRows, 
      idx
    );

    let status: 'auto_matched' | 'needs_review' | 'blocked' | 'quarantined' = 'auto_matched';
    let issueType: 'new_alias' | 'format_error' | 'ambiguous_match' | 'null_constraint' | 'low_confidence' = 'new_alias';
    let issueDescription = '';

    if (m.decisionStatus === 'rejected') {
      status = 'blocked';
      issueType = 'null_constraint';
      issueDescription = 'Explicitly rejected by analyst in Step 3. Blocked from canonical commit.';
    } else if (m.decisionStatus === 'accepted' || (m.isApproved && m.score >= 0.85)) {
      status = 'auto_matched';
      issueType = 'new_alias';
      issueDescription = `Steward approved: mapped to ${m.targetField} (${Math.round(m.score * 100)}% confidence).`;
    } else if (m.score < 0.45) {
      status = 'blocked';
      issueType = 'format_error';
      issueDescription = `Strict contract failure: match score (${Math.round(m.score * 100)}%) is below minimum execution threshold for ${m.targetField || 'target'}.`;
    } else if (m.score < 0.85) {
      status = 'needs_review';
      issueType = 'ambiguous_match';
      issueDescription = `Sub-threshold confidence (${Math.round(m.score * 100)}%). Verification required before canonical ingestion.`;
    } else {
      status = 'auto_matched';
      issueType = 'new_alias';
      issueDescription = `Deterministic match via semantic signals [${(m.signals || ['lexical', 'semantic']).join(', ')}].`;
    }

    return {
      id: `REC-WS-${String(idx + 1).padStart(3, '0')}`,
      sourceField: m.sourceField,
      sourceValue: val,
      proposedCanonical: m.targetField || 'UNMAPPED',
      confidenceScore: m.score,
      status,
      issueType,
      issueDescription,
      similarOccurrencesCount: Math.floor((1 - m.score) * 20) + 4,
      aiSuggestedFix: m.targetField || 'canonical_field'
    };
  });

  return { meta, records };
}

export const HumanInTheLoopExecutionConsole: React.FC<HumanInTheLoopExecutionConsoleProps> = ({
  activeMappings = [],
  selectedPreset = 'customer_sales_area',
  parsedSourceSchema,
  parsedTargetSchema,
  isWorkspacePipelineMode = false,
  onPublishToCatalog,
  onReturnToWorkspace
}) => {
  // Build active workspace job dynamically
  const workspaceJob = useMemo(() => {
    if (!activeMappings || activeMappings.length === 0) return null;
    return buildWorkspaceJob(activeMappings, selectedPreset, parsedSourceSchema, parsedTargetSchema);
  }, [activeMappings, selectedPreset, parsedSourceSchema, parsedTargetSchema]);

  // Combined available jobs
  const allAvailableJobs = useMemo(() => {
    if (isWorkspacePipelineMode) {
      return workspaceJob ? [workspaceJob] : [];
    }
    // Architecture Studios: references first, then active workspace if available
    const list = [...PRESET_JOBS];
    if (workspaceJob) {
      list.push({
        meta: {
          ...workspaceJob.meta,
          jobName: `Active Workspace Session (${activeMappings.length} mappings)`
        },
        records: workspaceJob.records
      });
    }
    return list;
  }, [isWorkspacePipelineMode, workspaceJob, activeMappings.length]);

  const [selectedJobIndex, setSelectedJobIndex] = useState<number>(0);

  // Active job object
  const currentJob = isWorkspacePipelineMode 
    ? (workspaceJob || PRESET_JOBS[0])
    : (allAvailableJobs[selectedJobIndex] || allAvailableJobs[0] || PRESET_JOBS[0]);

  const [records, setRecords] = useState<BatchRecord[]>(() => currentJob ? currentJob.records : []);
  const [isRunningDryRun, setIsRunningDryRun] = useState(false);
  const [isCommitted, setIsCommitted] = useState(false);
  const [activeFilter, setActiveFilter] = useState<'all' | 'needs_review' | 'blocked' | 'quarantined' | 'auto_matched'>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [stewardName, setStewardName] = useState('Slavisa Milinkovic');
  const [stewardRole, setStewardRole] = useState('Lead Data Steward');
  const [signOffRationale, setSignOffRationale] = useState('Production delta verification for financial period close.');
  const [commitHash, setCommitHash] = useState<string | null>(null);
  const [auditLogs, setAuditLogs] = useState<{ id: string; time: string; msg: string; type: 'info' | 'override' | 'quarantine' }[]>([]);
  const [notificationMsg, setNotificationMsg] = useState<string | null>(null);
  const [editingRecordId, setEditingRecordId] = useState<string | null>(null);
  const [editValue, setEditValue] = useState<string>('');
  const [uploadedBatch, setUploadedBatch] = useState<BatchParseResult | null>(null);
  const [batchError, setBatchError] = useState<string | null>(null);
  const [batchViewMode, setBatchViewMode] = useState<'destination' | 'diff' | 'source'>('destination');
  const [expandedRowId, setExpandedRowId] = useState<string | null>(null);
  const batchFileInputRef = React.useRef<HTMLInputElement | null>(null);

  // Synchronize records when job or mode changes (unless user loaded a custom batch file)
  React.useEffect(() => {
    if (uploadedBatch) return;
    if (currentJob) {
      setRecords(currentJob.records);
      setIsCommitted(false);
      setCommitHash(null);
    }
  }, [selectedJobIndex, isWorkspacePipelineMode, workspaceJob, uploadedBatch]);

  // Switch presets (used in Architecture Studios)
  const handleSelectJob = (index: number) => {
    setUploadedBatch(null);
    setBatchError(null);
    setSelectedJobIndex(index);
    const target = allAvailableJobs[index] || PRESET_JOBS[index];
    if (target) {
      setRecords(target.records);
    }
    setIsCommitted(false);
    setCommitHash(null);
    setNotificationMsg(null);
  };

  // Helper to run validation on uploaded CSV/JSON text
  const processUploadedBatch = (fileName: string, content: string) => {
    if (!activeMappings || activeMappings.length === 0) {
      setBatchError('No active mapping rules found. Complete Workspace Setup first.');
      return;
    }
    try {
      const parsed = parseBatchFileContent(fileName, content, activeMappings);
      if (parsed.rows.length === 0) {
        setBatchError('The uploaded file contains no data rows.');
        return;
      }
      const validated = validateBatchRows(parsed.rows, activeMappings, 5000);
      setUploadedBatch(parsed);
      setBatchError(null);
      setRecords(validated);
      setBatchViewMode('destination');
      setExpandedRowId(null);
      setActiveFilter('all');
      setIsCommitted(false);
      setCommitHash(null);
      const errCount = validated.filter(r => r.status === 'blocked').length;
      const warnCount = validated.filter(r => r.status === 'needs_review').length;
      const msg = `Loaded ${validated.length.toLocaleString()} rows from ${fileName}: ${validated.length - errCount - warnCount} passed, ${warnCount} warnings, ${errCount} blocked.`;
      setAuditLogs(prev => [
        { id: `AUD-${Date.now()}`, time: new Date().toLocaleTimeString(), msg, type: 'info' },
        ...prev
      ]);
      setNotificationMsg(msg);
      setTimeout(() => setNotificationMsg(null), 5000);
    } catch (err) {
      setBatchError(err instanceof Error ? err.message : 'Failed to parse batch file.');
    }
  };

  const handleBatchFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = typeof reader.result === 'string' ? reader.result : '';
      processUploadedBatch(file.name, text);
    };
    reader.onerror = () => setBatchError('Could not read the selected file.');
    reader.readAsText(file);
    e.target.value = '';
  };

  const handleDownloadSampleCsv = () => {
    if (!activeMappings || activeMappings.length === 0) return;
    const csv = generateSampleBatchCsv(activeMappings, 12);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `sample_batch_${selectedPreset}.csv`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleSimulateBatch720 = () => {
    if (!activeMappings || activeMappings.length === 0) {
      setBatchError('No active mapping rules found. Complete Workspace Setup first.');
      return;
    }
    const csv = generateSampleBatchCsv(activeMappings, 720);
    processUploadedBatch(`simulated_${selectedPreset}_720_rows.csv`, csv);
  };

  const handleClearBatch = () => {
    setUploadedBatch(null);
    setBatchError(null);
    setExpandedRowId(null);
    setRecords(currentJob ? currentJob.records : []);
    setActiveFilter('all');
    setIsCommitted(false);
    setCommitHash(null);
  };

  const triggerCsvDownload = (fileName: string, csvText: string) => {
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  const handleExportCleanCsv = () => {
    const cleanRecs = records.filter(r => r.status === 'auto_matched');
    if (cleanRecs.length === 0) return;
    const headers = activeMappings.map(m => (m.targetField && m.targetField !== 'UNMAPPED' ? m.targetField : m.sourceField));
    const uniqueHeaders = Array.from(new Set(headers));
    const rows = cleanRecs.map(r => r.mappedRow || { [r.proposedCanonical]: r.sourceValue });
    triggerCsvDownload(`clean_batch_${selectedPreset}.csv`, exportRowsToCsv(uniqueHeaders, rows));
  };

  const handleExportDlqCsv = () => {
    const issueRecs = records.filter(r => r.status !== 'auto_matched');
    if (issueRecs.length === 0) return;
    const sourceHeaders = uploadedBatch?.headers || activeMappings.map(m => m.sourceField);
    const headers = ['_row_id', '_status', '_issue_reason', ...sourceHeaders];
    const rows = issueRecs.map(r => ({
      _row_id: r.id,
      _status: r.status,
      _issue_reason: r.issueDescription,
      ...(r.rawRow || { [r.sourceField]: r.sourceValue }),
    }));
    triggerCsvDownload(`dlq_exceptions_${selectedPreset}.csv`, exportRowsToCsv(headers, rows));
  };

  // Consistent real counts directly from the active execution records
  const totalInBatch = records.length;
  const sampleCount = records.length;
  const pendingCount = records.filter(r => r.status === 'needs_review').length;
  const blockedCount = records.filter(r => r.status === 'blocked').length;
  const quarantinedCount = records.filter(r => r.status === 'quarantined').length;
  const autoMatchedCount = records.filter(r => r.status === 'auto_matched').length;
  const committableCount = Math.max(0, totalInBatch - quarantinedCount - blockedCount);
  const compliancePct = totalInBatch > 0 ? Math.round((autoMatchedCount / totalInBatch) * 100) : 0;

  // Filtered rows
  const filteredRecords = useMemo(() => {
    return records.filter(rec => {
      if (activeFilter !== 'all' && rec.status !== activeFilter) return false;
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        if (
          rec.id.toLowerCase().includes(q) ||
          rec.sourceField.toLowerCase().includes(q) ||
          rec.sourceValue.toLowerCase().includes(q) ||
          rec.proposedCanonical.toLowerCase().includes(q) ||
          rec.issueDescription.toLowerCase().includes(q)
        ) {
          return true;
        }
        if (rec.rawRow && Object.values(rec.rawRow).some(v => String(v).toLowerCase().includes(q))) {
          return true;
        }
        if (rec.mappedRow && Object.values(rec.mappedRow).some(v => String(v).toLowerCase().includes(q))) {
          return true;
        }
        if (rec.issues && rec.issues.some(i => i.message.toLowerCase().includes(q) || i.field.toLowerCase().includes(q))) {
          return true;
        }
        return false;
      }
      return true;
    });
  }, [records, activeFilter, searchQuery]);

  // Actions
  const handleApproveRecord = (id: string, applyToSimilar = false) => {
    const targetRec = records.find(r => r.id === id);
    if (!targetRec) return;

    setRecords(prev => prev.map(r => {
      if (r.id === id || (applyToSimilar && r.sourceField === targetRec.sourceField)) {
        return {
          ...r,
          status: 'auto_matched',
          reviewedBy: `${stewardName} (${stewardRole})`,
          reviewedAt: new Date().toISOString().substring(11, 19) + ' UTC'
        };
      }
      return r;
    }));

    const msg = applyToSimilar
      ? `Steward approved ${targetRec.sourceField} and auto-applied resolution to all (${targetRec.similarOccurrencesCount || 1}) identical instances.`
      : `Steward approved record ${id} -> ${targetRec.proposedCanonical}. Registered in Semantic Decision Cache.`;

    setAuditLogs(prev => [
      { id: `AUD-${Date.now()}`, time: new Date().toLocaleTimeString(), msg, type: 'override' },
      ...prev
    ]);

    setNotificationMsg(msg);
    setTimeout(() => setNotificationMsg(null), 4500);
  };

  const handleQuarantineRecord = (id: string) => {
    const targetRec = records.find(r => r.id === id);
    if (!targetRec) return;

    setRecords(prev => prev.map(r => r.id === id ? { ...r, status: 'quarantined' } : r));

    const msg = `Record ${id} sent to Dead-Letter Queue (DLQ). Remaining active items: ${Math.max(0, totalInBatch - quarantinedCount - 1)}.`;
    setAuditLogs(prev => [
      { id: `AUD-${Date.now()}`, time: new Date().toLocaleTimeString(), msg, type: 'quarantine' },
      ...prev
    ]);
    setNotificationMsg(msg);
    setTimeout(() => setNotificationMsg(null), 4500);
  };

  const handleStartEdit = (rec: BatchRecord) => {
    setEditingRecordId(rec.id);
    setEditValue(rec.aiSuggestedFix || rec.sourceValue);
  };

  const handleSaveEdit = (id: string) => {
    setRecords(prev => prev.map(r => {
      if (r.id === id) {
        const updatedRaw = r.rawRow ? { ...r.rawRow, [r.sourceField]: editValue } : undefined;
        const updatedMapped = r.mappedRow ? { ...r.mappedRow } : undefined;
        if (updatedMapped) {
          const mapping = activeMappings.find(m => m.sourceField === r.sourceField);
          const targetKey = mapping?.targetField && mapping.targetField !== 'UNMAPPED'
            ? mapping.targetField
            : r.proposedCanonical;
          const preview = mapping
            ? applyPreviewTransformation(editValue, mapping)
            : { value: editValue, transformed: false };
          updatedMapped[targetKey] = preview.value;
        }
        const remainingIssues = r.issues ? r.issues.filter(i => i.field !== r.sourceField) : undefined;
        return {
          ...r,
          sourceValue: editValue,
          rawRow: updatedRaw,
          mappedRow: updatedMapped,
          issues: remainingIssues,
          status: 'auto_matched',
          issueDescription: `Manually corrected "${r.sourceField}" to "${editValue}" by steward.`,
          confidenceScore: 1.0,
          reviewedBy: stewardName,
          reviewedAt: new Date().toLocaleTimeString()
        };
      }
      return r;
    }));
    setEditingRecordId(null);
    const msg = `Record ${id} corrected manually to "${editValue}". Status set to verified.`;
    setAuditLogs(prev => [
      { id: `AUD-${Date.now()}`, time: new Date().toLocaleTimeString(), msg, type: 'override' },
      ...prev
    ]);
    setNotificationMsg(msg);
    setTimeout(() => setNotificationMsg(null), 4500);
  };

  const handleRunDryRun = () => {
    setIsRunningDryRun(true);
    setTimeout(() => {
      setIsRunningDryRun(false);
      setAuditLogs(prev => [
        {
          id: `AUD-${Date.now()}`,
          time: new Date().toLocaleTimeString(),
          msg: `Dry-run completed in memory. ${autoMatchedCount} of ${totalInBatch} items passed cleanly. ${pendingCount} awaiting review, ${blockedCount} blocked, ${quarantinedCount} quarantined.`,
          type: 'info'
        },
        ...prev
      ]);
      setNotificationMsg(`Dry-Run finished successfully: 0 DB mutations. Found ${pendingCount} review warnings and ${blockedCount} blockers.`);
      setTimeout(() => setNotificationMsg(null), 5000);
    }, 1200);
  };

  const handleCommitBatch = () => {
    if (blockedCount > 0) return;
    const generatedHash = `sha256:7f89c02b${Math.floor(Math.random() * 899999 + 100000)}91d6e4a2c1`;
    setCommitHash(generatedHash);
    setIsCommitted(true);

    const msg = `BATCH COMMITTED: ${committableCount} verified items prepared for ${currentJob.meta.targetCanonicalModel}. Hash: ${generatedHash}`;
    setAuditLogs(prev => [
      { id: `AUD-${Date.now()}`, time: new Date().toLocaleTimeString(), msg, type: 'info' },
      ...prev
    ]);
    setNotificationMsg(msg);
  };

  const handleDownloadAuditReport = () => {
    const reportData = {
      jobMeta: currentJob.meta,
      executionTimestamp: new Date().toISOString(),
      steward: { name: stewardName, role: stewardRole, rationale: signOffRationale },
      commitHash: commitHash || 'UNCOMMITTED_DRY_RUN',
      summary: {
        totalRecords: totalInBatch,
        autoMatched: autoMatchedCount,
        needsReview: pendingCount,
        blocked: blockedCount,
        quarantined: quarantinedCount
      },
      resolvedExceptions: records,
      auditTrail: auditLogs
    };

    const blob = new Blob([JSON.stringify(reportData, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `Semantra_HITL_Audit_${currentJob.meta.jobId}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
  };

  if (isWorkspacePipelineMode && (!activeMappings || activeMappings.length === 0)) {
    return (
      <div className="w-full bg-white border border-slate-200 rounded-xl p-10 text-center shadow-xs space-y-4 animate-in fade-in duration-200">
        <div className="w-12 h-12 rounded-xl bg-indigo-50 border border-indigo-100 flex items-center justify-center mx-auto text-indigo-600">
          <ShieldCheck className="w-6 h-6" />
        </div>
        <div className="max-w-md mx-auto space-y-1.5">
          <h3 className="text-base font-bold text-slate-900">No Active Mappings for Pipeline Execution</h3>
          <p className="text-xs text-slate-500">
            Step 6 (HITL Execution) operates on the mapping decisions established in Step 1 (Ingest Setup) and Step 3 (Active Decisions).
          </p>
        </div>
        {onReturnToWorkspace && (
          <button
            onClick={onReturnToWorkspace}
            className="px-4 py-2 bg-indigo-600 hover:bg-indigo-500 text-white rounded-lg text-xs font-semibold shadow-xs cursor-pointer inline-flex items-center gap-2"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Return to Workspace Setup</span>
          </button>
        )}
      </div>
    );
  }

  return (
    <div className="w-full space-y-6 pb-12 animate-in fade-in duration-200">
      
      {/* Notification Toast */}
      {notificationMsg && (
        <div className="bg-slate-900 border border-emerald-500/60 shadow-xl rounded-xl p-3.5 flex items-center justify-between gap-3 text-sm text-emerald-300">
          <div className="flex items-center gap-2.5">
            <Sparkles className="w-4 h-4 text-emerald-400 shrink-0" />
            <span className="font-mono text-xs">{notificationMsg}</span>
          </div>
          <button 
            onClick={() => setNotificationMsg(null)}
            className="text-slate-400 hover:text-white text-xs px-2 py-0.5 rounded hover:bg-slate-800 font-mono"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* TOP HEADER & CONTROLS */}
      <div className="bg-white border border-slate-200 rounded-xl p-6 shadow-xs space-y-5">
        <div className="flex flex-col lg:flex-row justify-between items-start lg:items-center gap-4 border-b border-slate-100 pb-5">
          <div className="space-y-1.5">
            <div className="flex flex-wrap items-center gap-2">
              {isWorkspacePipelineMode ? (
                <>
                  <span className="px-2.5 py-0.5 text-[11px] font-mono font-bold bg-indigo-50 text-indigo-700 border border-indigo-200 rounded">
                    WORKSPACE PIPELINE • STEP 6
                  </span>
                  <span className="px-2.5 py-0.5 text-[11px] font-mono font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 rounded flex items-center gap-1">
                    <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                    LIVE WORKSPACE DATA ({activeMappings.length} FIELDS)
                  </span>
                </>
              ) : (
                <>
                  <span className="px-2.5 py-0.5 text-[11px] font-mono font-bold bg-purple-50 text-purple-700 border border-purple-200 rounded">
                    ARCHITECTURE STUDIOS • SANDBOX
                  </span>
                  <span className="px-2 py-0.5 text-[11px] font-mono text-slate-500 bg-slate-100 rounded border border-slate-200">
                    REFERENCE DEMO &amp; EXCEPTION TRAINING
                  </span>
                </>
              )}
              <span className="px-2 py-0.5 text-[11px] font-mono text-slate-500 bg-slate-100 rounded border border-slate-200">
                Job ID: {currentJob.meta.jobId}
              </span>
              <span className="px-2 py-0.5 text-[11px] font-mono bg-blue-50 text-blue-700 border border-blue-200 rounded flex items-center gap-1">
                <FileCheck2 className="w-3 h-3" />
                Contract: {currentJob.meta.dataContractRef}
              </span>
            </div>

            <h2 className="text-xl font-bold text-slate-900 flex items-center gap-2">
              <ShieldCheck className="w-6 h-6 text-indigo-600" />
              Human-in-the-Loop (HITL) Execution Console
            </h2>

            <p className="text-xs text-slate-500 font-sans">
              Source: <span className="font-mono text-slate-700 font-semibold">{currentJob.meta.sourceFile}</span> ({currentJob.meta.sourceSystem})
              <span className="mx-2 text-slate-300">|</span>
              Target: <span className="font-mono text-indigo-700 font-semibold">{currentJob.meta.targetCanonicalModel}</span>
            </p>
          </div>

          {/* Preset Selector & Action Buttons */}
          <div className="flex flex-wrap items-center gap-2.5 self-stretch lg:self-auto justify-end">
            {!isWorkspacePipelineMode ? (
              <select
                value={selectedJobIndex}
                onChange={(e) => handleSelectJob(Number(e.target.value))}
                className="text-xs font-mono bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-2 text-slate-700 focus:outline-none focus:ring-1 focus:ring-indigo-500"
              >
                {allAvailableJobs.map((j, idx) => (
                  <option key={j.meta.jobId} value={idx}>
                    Preset: {j.meta.jobName} ({j.meta.totalVolume} rows)
                  </option>
                ))}
              </select>
            ) : (
              <div className="flex items-center gap-2 px-3 py-2 bg-indigo-50/70 border border-indigo-200 rounded-lg text-xs font-mono text-indigo-800">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></span>
                <span>Active Feed: {activeMappings.length} Mapped Attributes</span>
              </div>
            )}

            <button
              onClick={handleRunDryRun}
              disabled={isRunningDryRun || isCommitted}
              className="flex items-center gap-1.5 px-4 py-2 text-xs font-semibold bg-slate-100 hover:bg-slate-200 text-slate-800 rounded-lg border border-slate-300/80 transition-colors disabled:opacity-50 cursor-pointer shadow-xs"
              title="Runs transform simulation in memory. Zero writes to target production system."
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isRunningDryRun ? 'animate-spin text-indigo-600' : 'text-slate-600'}`} />
              <span>{isRunningDryRun ? 'Simulating in Memory...' : '1. Run Dry-Run Simulation'}</span>
            </button>

            <button
              onClick={handleCommitBatch}
              disabled={blockedCount > 0 || isCommitted || isRunningDryRun}
              className={`flex items-center gap-1.5 px-4 py-2 text-xs font-bold rounded-lg shadow-sm transition-all cursor-pointer ${
                isCommitted
                  ? 'bg-emerald-700 text-white shadow-emerald-900/20'
                  : blockedCount > 0
                  ? 'bg-slate-200 text-slate-400 cursor-not-allowed border border-slate-300'
                  : 'bg-emerald-600 hover:bg-emerald-500 text-white shadow-emerald-700/20'
              }`}
              title={blockedCount > 0 ? 'Resolve or quarantine all hard blockers before committing.' : 'Commit verified batch to target.'}
            >
              <ShieldCheck className="w-4 h-4" />
              <span>
                {isCommitted 
                  ? 'Committed & Verified' 
                  : `2. Approve & Commit Batch (${committableCount} ${committableCount === 1 ? 'Item' : 'Items'})`}
              </span>
            </button>

            {onReturnToWorkspace && (
              <button
                onClick={onReturnToWorkspace}
                className="px-3 py-2 text-xs font-medium text-slate-600 hover:text-slate-900 bg-slate-50 border border-slate-200 rounded-lg transition-colors cursor-pointer"
              >
                {isWorkspacePipelineMode ? 'Back to Pipeline (Step 4)' : 'Back to Workspace'}
              </button>
            )}
          </div>
        </div>

        {/* MODE BANNER EXPLANATION */}
        {isWorkspacePipelineMode ? (
          <div className="bg-indigo-50/70 border border-indigo-200 rounded-lg p-3 text-xs text-indigo-900 flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">Active Workspace Pipeline Execution:</strong> This console dynamically verifies your live dataset and mapping decisions from Step 3. Run in-memory dry-run simulation, verify sub-threshold or blocked fields, and digitally sign off the batch before promoting to the Enterprise Catalog.
            </div>
          </div>
        ) : (
          <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs text-slate-700 flex items-start gap-2.5">
            <HelpCircle className="w-4 h-4 text-indigo-600 shrink-0 mt-0.5" />
            <div>
              <strong className="font-semibold">Architecture Studios Sandbox:</strong> Interactive reference environment showcasing anomaly quarantine (Dead-Letter Queue), type drift resolution, and EU AI Act Article 14 digital sign-off on enterprise anomaly datasets (e.g. SAP invoices with calendar format errors and non-ISO currency codes).
            </div>
          </div>
        )}

        {/* REAL BATCH FILE UPLOAD & VALIDATION PANEL */}
        {activeMappings.length > 0 && (
          <div className="bg-white border border-slate-200 rounded-lg p-3.5 space-y-3">
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <Upload className="w-4 h-4 text-indigo-600 shrink-0" />
                  <span className="text-xs font-bold text-slate-900">
                    Test with Real Source Batch File (.csv / .json)
                  </span>
                  {uploadedBatch && (
                    <span className="px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-mono font-semibold truncate max-w-[260px]">
                      {uploadedBatch.fileName} · {records.length.toLocaleString()} rows
                    </span>
                  )}
                </div>
                <p className="text-[11px] text-slate-500">
                  {uploadedBatch
                    ? `Matched ${uploadedBatch.matchedColumns.length}/${activeMappings.length} mapped source columns. All validation runs locally in your browser (up to 5,000 rows).`
                    : 'Upload a multi-row source file matching the active integration to validate required keys, types, ISO codes, lengths, and duplicates.'}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                <input
                  ref={batchFileInputRef}
                  type="file"
                  accept=".csv,.json,.txt"
                  onChange={handleBatchFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={handleDownloadSampleCsv}
                  className="px-3 py-1.5 text-xs font-medium bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Download a 12-row sample CSV with intentional errors for the active mapping"
                >
                  <Download className="w-3.5 h-3.5 text-slate-500" />
                  <span>Sample CSV</span>
                </button>
                <button
                  type="button"
                  onClick={handleSimulateBatch720}
                  className="px-3 py-1.5 text-xs font-semibold bg-amber-50 hover:bg-amber-100 text-amber-900 border border-amber-200 rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Generate and validate a simulated 720-row CSV batch with realistic errors and warnings"
                >
                  <Play className="w-3.5 h-3.5 text-amber-700" />
                  <span>Simulate 720 Rows</span>
                </button>
                <button
                  type="button"
                  onClick={() => batchFileInputRef.current?.click()}
                  className="px-3.5 py-1.5 text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer shadow-xs"
                >
                  <Upload className="w-3.5 h-3.5" />
                  <span>{uploadedBatch ? 'Replace Batch File' : 'Upload CSV / JSON'}</span>
                </button>
                {uploadedBatch && (
                  <>
                    <button
                      type="button"
                      onClick={handleExportCleanCsv}
                      disabled={autoMatchedCount === 0}
                      className="px-3 py-1.5 text-xs font-medium bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      Clean CSV ({autoMatchedCount})
                    </button>
                    <button
                      type="button"
                      onClick={handleExportDlqCsv}
                      disabled={records.length - autoMatchedCount === 0}
                      className="px-3 py-1.5 text-xs font-medium bg-rose-50 hover:bg-rose-100 text-rose-800 border border-rose-200 rounded-lg transition-colors disabled:opacity-40 cursor-pointer"
                    >
                      DLQ CSV ({records.length - autoMatchedCount})
                    </button>
                    <button
                      type="button"
                      onClick={handleClearBatch}
                      className="px-2.5 py-1.5 text-xs font-medium text-slate-500 hover:text-slate-900 bg-slate-50 hover:bg-slate-100 border border-slate-200 rounded-lg transition-colors cursor-pointer"
                      title="Clear uploaded batch and return to schema summary"
                    >
                      Clear
                    </button>
                  </>
                )}
              </div>
            </div>

            {batchError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-700 font-medium">
                {batchError}
              </div>
            )}

            {uploadedBatch && uploadedBatch.missingColumns.length > 0 && (
              <div className="p-2.5 rounded-lg bg-amber-50 border border-amber-200 text-[11px] text-amber-800">
                <strong>Missing source columns ({uploadedBatch.missingColumns.length}):</strong>{' '}
                <span className="font-mono">{uploadedBatch.missingColumns.slice(0, 8).join(', ')}</span>
                {uploadedBatch.missingColumns.length > 8 ? ` +${uploadedBatch.missingColumns.length - 8} more` : ''}
              </div>
            )}

            {uploadedBatch && (() => {
              const subThreshold = getUnapprovedLowConfidenceMappings(activeMappings);
              if (subThreshold.length === 0) return null;
              return (
                <div className="p-2.5 rounded-lg bg-indigo-50/70 border border-indigo-200 text-[11px] text-indigo-900">
                  <strong>Schema advisory ({subThreshold.length} unapproved mapping{subThreshold.length === 1 ? '' : 's'} &lt; 85%):</strong>{' '}
                  <span className="font-mono">{subThreshold.slice(0, 6).map(m => m.sourceField).join(', ')}</span>
                  {subThreshold.length > 6 ? ` +${subThreshold.length - 6} more` : ''} — shown here once instead of flagging every data row.
                </div>
              );
            })()}
          </div>
        )}

        {/* WORKFLOW PIPELINE PROGRESS BAR */}
        <div className="bg-slate-50 p-3.5 rounded-lg border border-slate-200">
          <div className="flex items-center justify-between text-[11px] font-mono mb-2">
            <span className="font-bold text-slate-700 flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-indigo-600" />
              EXECUTION PIPELINE STATE
            </span>
            <span className="text-slate-500">
              Contract Compliance:{' '}
              {blockedCount > 0 ? (
                <strong className="text-rose-700">{compliancePct}% ({blockedCount} Blocked)</strong>
              ) : pendingCount > 0 ? (
                <strong className="text-amber-700">{compliancePct}% ({pendingCount} Pending)</strong>
              ) : quarantinedCount > 0 ? (
                <strong className="text-purple-700">{compliancePct}% ({quarantinedCount} Quarantined)</strong>
              ) : (
                <strong className="text-emerald-700">{compliancePct}% Validated</strong>
              )}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-4 gap-2 text-xs font-mono">
            <div className={`p-2 rounded border flex items-center gap-2 ${
              isRunningDryRun ? 'bg-indigo-50 border-indigo-300 text-indigo-900' : 'bg-white border-slate-200 text-slate-700'
            }`}>
              <div className="w-5 h-5 rounded-full bg-indigo-100 text-indigo-700 flex items-center justify-center font-bold text-[10px]">
                1
              </div>
              <div>
                <p className="font-bold leading-tight">Dry-Run Simulation</p>
                <p className="text-[10px] text-slate-500">In-memory isolation</p>
              </div>
            </div>

            <div className={`p-2 rounded border flex items-center gap-2 ${
              blockedCount > 0 ? 'bg-rose-50 border-rose-300 text-rose-900' : 'bg-white border-slate-200 text-slate-700'
            }`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                blockedCount > 0 ? 'bg-rose-200 text-rose-800' : 'bg-emerald-100 text-emerald-700'
              }`}>
                2
              </div>
              <div>
                <p className="font-bold leading-tight">Exception Engine</p>
                <p className="text-[10px] text-slate-500">{blockedCount > 0 ? `${blockedCount} Blockers Found` : 'Clean'}</p>
              </div>
            </div>

            <div className={`p-2 rounded border flex items-center gap-2 ${
              pendingCount > 0 && !isCommitted ? 'bg-amber-50 border-amber-300 text-amber-900' : 'bg-white border-slate-200 text-slate-700'
            }`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                pendingCount > 0 ? 'bg-amber-200 text-amber-800' : 'bg-emerald-100 text-emerald-700'
              }`}>
                3
              </div>
              <div>
                <p className="font-bold leading-tight">Human Sign-off</p>
                <p className="text-[10px] text-slate-500">{pendingCount} Warnings</p>
              </div>
            </div>

            <div className={`p-2 rounded border flex items-center gap-2 ${
              isCommitted
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900 font-bold'
                : blockedCount > 0
                ? 'bg-rose-50 border-rose-200 text-rose-800'
                : pendingCount > 0
                ? 'bg-amber-50 border-amber-200 text-amber-800'
                : 'bg-indigo-50 border-indigo-200 text-indigo-900'
            }`}>
              <div className={`w-5 h-5 rounded-full flex items-center justify-center font-bold text-[10px] ${
                isCommitted
                  ? 'bg-emerald-600 text-white'
                  : blockedCount > 0
                  ? 'bg-rose-200 text-rose-800'
                  : pendingCount > 0
                  ? 'bg-amber-200 text-amber-800'
                  : 'bg-indigo-600 text-white'
              }`}>
                4
              </div>
              <div>
                <p className="font-bold leading-tight">Verified Commit</p>
                <p className="text-[10px] text-slate-600">
                  {isCommitted
                    ? 'Committed'
                    : blockedCount > 0
                    ? 'Resolve Blockers'
                    : pendingCount > 0
                    ? 'Awaiting Review'
                    : 'Ready to Commit'}
                </p>
              </div>
            </div>
          </div>
        </div>

        {/* COMMIT HASH BANNER IF COMMITTED */}
        {isCommitted && commitHash && (
          <div className="bg-emerald-900 text-emerald-100 p-3.5 rounded-lg border border-emerald-700 flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2 text-xs font-mono">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-300 shrink-0" />
              <span>
                <strong>TRANSACTION COMMITTED ATOMICALLY:</strong> {commitHash}
              </span>
            </div>
            <div className="flex items-center gap-2">
              {isWorkspacePipelineMode && onPublishToCatalog && (
                <button
                  onClick={onPublishToCatalog}
                  className="px-3 py-1 bg-emerald-600 hover:bg-emerald-500 text-white rounded font-bold border border-emerald-400 transition-colors flex items-center gap-1.5 cursor-pointer text-[11px]"
                >
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  Promote to Catalog
                </button>
              )}
              <button
                onClick={handleDownloadAuditReport}
                className="px-3 py-1 bg-emerald-800 hover:bg-emerald-700 text-white rounded border border-emerald-600 transition-colors flex items-center gap-1.5 cursor-pointer text-[11px]"
              >
                <Download className="w-3.5 h-3.5" />
                Export Audit Trail (.JSON)
              </button>
            </div>
          </div>
        )}
      </div>

      {/* SUMMARY METRICS CARDS */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5">
        <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-xs">
          <span className="text-[11px] font-mono text-slate-500 font-medium block">
            {isWorkspacePipelineMode ? 'Total Evaluated Fields' : 'Total Sampled Items'}
          </span>
          <div className="text-2xl font-extrabold text-slate-900 mt-1 font-mono">
            {totalInBatch.toLocaleString()}
          </div>
          <span className="text-[10px] font-mono text-slate-400 mt-1 block">
            {isWorkspacePipelineMode
              ? 'Active Workspace Mappings'
              : `Simulated batch: ${currentJob.meta.totalVolume.toLocaleString()}`}
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-emerald-200/80 shadow-xs">
          <span className="text-[11px] font-mono text-emerald-700 font-semibold flex items-center gap-1">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            Auto-Mapped / Approved
          </span>
          <div className="text-2xl font-extrabold text-emerald-700 mt-1 font-mono">
            {autoMatchedCount.toLocaleString()}
          </div>
          <span className="text-[10px] font-mono text-emerald-600/80 mt-1 block">
            Confidence &ge; 85% or approved
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-amber-200/80 shadow-xs">
          <span className="text-[11px] font-mono text-amber-700 font-semibold flex items-center gap-1">
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            Needs Steward Review
          </span>
          <div className="text-2xl font-extrabold text-amber-700 mt-1 font-mono">
            {pendingCount}
          </div>
          <span className="text-[10px] font-mono text-amber-600/80 mt-1 block">
            New aliases / marginal scores
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-rose-200/80 shadow-xs">
          <span className="text-[11px] font-mono text-rose-700 font-semibold flex items-center gap-1">
            <XCircle className="w-3.5 h-3.5 text-rose-600" />
            Hard Blockers (Errors)
          </span>
          <div className="text-2xl font-extrabold text-rose-700 mt-1 font-mono">
            {blockedCount}
          </div>
          <span className="text-[10px] font-mono text-rose-600/80 mt-1 block">
            Strict schema / null violations
          </span>
        </div>

        <div className="bg-white p-4 rounded-xl border border-purple-200/80 shadow-xs">
          <span className="text-[11px] font-mono text-purple-700 font-semibold flex items-center gap-1">
            <Ban className="w-3.5 h-3.5 text-purple-600" />
            Quarantined (DLQ)
          </span>
          <div className="text-2xl font-extrabold text-purple-700 mt-1 font-mono">
            {quarantinedCount}
          </div>
          <span className="text-[10px] font-mono text-purple-600/80 mt-1 block">
            Isolated to Dead-Letter Queue
          </span>
        </div>
      </div>

      {/* INTERACTIVE BATCH EXCEPTION & OVERRIDE GRID */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-xs overflow-hidden">
        {/* Table Top Toolbar */}
        <div className="p-4 border-b border-slate-200 bg-slate-50/70 flex flex-col gap-3">
          <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <Database className="w-4 h-4 text-indigo-600" />
              <h3 className="text-xs font-bold text-slate-800 uppercase tracking-wider font-mono">
                {uploadedBatch
                  ? batchViewMode === 'destination'
                    ? 'Destination Data Preview & Validation'
                    : batchViewMode === 'diff'
                    ? 'Source → Destination Transform Diff'
                    : 'Uploaded Source Data'
                  : 'Batch Exception Resolution Grid'}
              </h3>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-slate-200 text-slate-700 font-medium">
                Showing {Math.min(filteredRecords.length, 200)} of {filteredRecords.length} matching ({records.length} total)
              </span>
            </div>

            {/* View Toggle, Search & Filter Pills */}
            <div className="flex flex-wrap items-center gap-2 w-full xl:w-auto">
              {uploadedBatch && (
                <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-[11px] font-mono">
                  <button
                    type="button"
                    onClick={() => setBatchViewMode('destination')}
                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      batchViewMode === 'destination' ? 'bg-white text-indigo-700 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Destination
                  </button>
                  <button
                    type="button"
                    onClick={() => setBatchViewMode('diff')}
                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer flex items-center gap-1 ${
                      batchViewMode === 'diff' ? 'bg-white text-indigo-700 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <ArrowLeftRight className="w-3 h-3" />
                    Source → Dest
                  </button>
                  <button
                    type="button"
                    onClick={() => setBatchViewMode('source')}
                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      batchViewMode === 'source' ? 'bg-white text-indigo-700 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    Source
                  </button>
                </div>
              )}

              <div className="relative flex-1 sm:w-48">
                <Search className="w-3.5 h-3.5 absolute left-2.5 top-2.5 text-slate-400" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder={uploadedBatch ? 'Search any value, ID, error...' : 'Search field, ID, error...'}
                  className="w-full text-xs pl-8 pr-2.5 py-1.5 bg-white border border-slate-300 rounded-lg text-slate-800 focus:outline-none focus:ring-1 focus:ring-indigo-500 font-mono"
                />
              </div>

              <div className="inline-flex rounded-lg bg-slate-200/80 p-0.5 text-xs font-mono">
                <button
                  onClick={() => setActiveFilter('all')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    activeFilter === 'all' ? 'bg-white text-slate-900 font-bold shadow-xs' : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  All ({records.length})
                </button>
                {uploadedBatch && (
                  <button
                    onClick={() => setActiveFilter('auto_matched')}
                    className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                      activeFilter === 'auto_matched' ? 'bg-emerald-600 text-white font-bold shadow-xs' : 'text-emerald-800 hover:text-emerald-950'
                    }`}
                  >
                    Clean ({autoMatchedCount})
                  </button>
                )}
                <button
                  onClick={() => setActiveFilter('needs_review')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    activeFilter === 'needs_review' ? 'bg-amber-500 text-white font-bold shadow-xs' : 'text-amber-800 hover:text-amber-950'
                  }`}
                >
                  Review ({pendingCount})
                </button>
                <button
                  onClick={() => setActiveFilter('blocked')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    activeFilter === 'blocked' ? 'bg-rose-600 text-white font-bold shadow-xs' : 'text-rose-800 hover:text-rose-950'
                  }`}
                >
                  Blocked ({blockedCount})
                </button>
                <button
                  onClick={() => setActiveFilter('quarantined')}
                  className={`px-2.5 py-1 rounded-md transition-all cursor-pointer ${
                    activeFilter === 'quarantined' ? 'bg-purple-600 text-white font-bold shadow-xs' : 'text-purple-800 hover:text-purple-950'
                  }`}
                >
                  DLQ ({quarantinedCount})
                </button>
              </div>
            </div>
          </div>

          {/* Active Mapping Legend Strip for Uploaded/Simulated Batch */}
          {uploadedBatch && activeMappings.length > 0 && (
            <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-200/70">
              <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mr-1">
                Active Mapping:
              </span>
              {activeMappings.map(m => {
                const isSwapped = m.targetField && m.targetField !== 'UNMAPPED' && m.sourceField !== m.targetField;
                const isRejected = m.decisionStatus === 'rejected';
                const label = m.conceptName ? m.conceptName.replace(/_/g, ' ') : '';
                return (
                  <span
                    key={m.id}
                    title={m.transformation ? `Rule: ${m.transformation}` : `${m.sourceDesc || ''} → ${m.targetDesc || ''}`}
                    className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[10px] font-mono border ${
                      isRejected
                        ? 'bg-slate-100 border-slate-200 text-slate-400 line-through'
                        : isSwapped
                        ? 'bg-indigo-50 border-indigo-200 text-indigo-800'
                        : 'bg-white border-slate-200 text-slate-700'
                    }`}
                  >
                    <span className="text-slate-500">{m.sourceField}</span>
                    <ArrowRight className="w-2.5 h-2.5 text-slate-400" />
                    <span className="font-bold">{m.targetField || 'UNMAPPED'}</span>
                    {label && <span className="text-slate-500 font-sans">({label})</span>}
                  </span>
                );
              })}
            </div>
          )}
        </div>

        {/* Dedicated Batch Destination / Diff / Source Table when a batch file is loaded */}
        {uploadedBatch && activeMappings.length > 0 ? (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs text-slate-700 border-collapse">
              <thead className="bg-slate-100/90 text-[10px] text-slate-600 font-mono border-b border-slate-200">
                <tr>
                  <th className="px-3 py-2.5 uppercase tracking-wider whitespace-nowrap sticky left-0 bg-slate-100/95 z-10 border-r border-slate-200/70">
                    Row
                  </th>
                  {activeMappings.map(m => {
                    const targetName = m.targetField && m.targetField !== 'UNMAPPED' ? m.targetField : m.sourceField;
                    const isSwapped = m.targetField && m.targetField !== 'UNMAPPED' && m.sourceField !== m.targetField;
                    const isRejected = m.decisionStatus === 'rejected';
                    const readableHint = m.conceptName
                      ? m.conceptName.replace(/_/g, ' ')
                      : m.targetDesc
                      ? m.targetDesc.slice(0, 32)
                      : '';
                    return (
                      <th
                        key={m.id}
                        className={`px-3 py-2.5 align-top min-w-[140px] border-r border-slate-200/50 ${
                          isRejected ? 'bg-slate-100 text-slate-400' : ''
                        }`}
                        title={m.transformation ? `Transform: ${m.transformation}\n${m.targetDesc || ''}` : (m.targetDesc || m.sourceDesc)}
                      >
                        <div className="flex items-center gap-1.5 flex-wrap">
                          <span className="font-bold text-slate-900 text-[11px]">
                            {batchViewMode === 'source' ? m.sourceField : targetName}
                          </span>
                          {isRejected && (
                            <span className="text-[9px] px-1 py-0.2 rounded bg-slate-200 text-slate-500 uppercase">
                              dropped
                            </span>
                          )}
                          {!isRejected && batchViewMode !== 'source' && isSwapped && (
                            <span className="text-[9px] px-1 rounded bg-indigo-100 text-indigo-700 font-semibold">
                              ← {m.sourceField}
                            </span>
                          )}
                          {!isRejected && batchViewMode === 'source' && isSwapped && (
                            <span className="text-[9px] px-1 rounded bg-slate-200 text-slate-600">
                              → {targetName}
                            </span>
                          )}
                        </div>
                        {readableHint && (
                          <div className="text-[10px] font-sans font-normal text-slate-500 mt-0.5 leading-tight truncate max-w-[175px]">
                            {readableHint}
                          </div>
                        )}
                        <div className="text-[9px] font-normal text-slate-400 mt-0.5 uppercase">
                          {batchViewMode === 'source' ? m.sourceType || 'TEXT' : m.targetType || m.sourceType || 'TEXT'}
                        </div>
                      </th>
                    );
                  })}
                  <th className="px-3 py-2.5 uppercase tracking-wider min-w-[230px]">
                    Status &amp; Problems
                  </th>
                  <th className="px-3 py-2.5 uppercase tracking-wider text-right whitespace-nowrap">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 font-sans">
                {filteredRecords.length === 0 ? (
                  <tr>
                    <td colSpan={activeMappings.length + 3} className="px-4 py-8 text-center text-slate-400 font-mono text-xs">
                      No rows match the selected filter.
                    </td>
                  </tr>
                ) : (
                  filteredRecords.slice(0, 200).map((rec) => {
                    const isExpanded = expandedRowId === rec.id;
                    const isEditing = editingRecordId === rec.id;
                    const rowIssues = rec.issues || [];
                    const rowHasError = rec.status === 'blocked';
                    const rowHasWarning = rec.status === 'needs_review';
                    return (
                      <React.Fragment key={rec.id}>
                        <tr
                          className={`transition-colors ${
                            rowHasError
                              ? 'bg-rose-50/35 hover:bg-rose-50/60'
                              : rowHasWarning
                              ? 'bg-amber-50/35 hover:bg-amber-50/60'
                              : 'hover:bg-slate-50/80'
                          }`}
                        >
                          {/* Row ID & Expand */}
                          <td className="px-3 py-2.5 font-mono text-[11px] whitespace-nowrap sticky left-0 bg-inherit border-r border-slate-200/70 align-top">
                            <button
                              type="button"
                              onClick={() => setExpandedRowId(isExpanded ? null : rec.id)}
                              className="flex items-center gap-1 font-bold text-slate-700 hover:text-indigo-700 cursor-pointer"
                              title="Inspect source → destination mapping for this row"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5 text-indigo-600 shrink-0" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                              )}
                              <span>{rec.id}</span>
                            </button>
                            {rec.reviewedBy && (
                              <span className="text-[9px] text-emerald-600 flex items-center gap-0.5 mt-0.5 pl-4">
                                <Check className="w-2.5 h-2.5" /> Reviewed
                              </span>
                            )}
                          </td>

                          {/* Mapped Column Cells */}
                          {activeMappings.map(m => {
                            const targetName = m.targetField && m.targetField !== 'UNMAPPED' ? m.targetField : m.sourceField;
                            const isRejected = m.decisionStatus === 'rejected';
                            const rawVal = rec.rawRow?.[m.sourceField] ?? '';
                            const mappedVal = rec.mappedRow?.[targetName] ?? rawVal;
                            const cellIssues = rowIssues.filter(i => i.field === m.sourceField);
                            const cellError = cellIssues.find(i => i.severity === 'error');
                            const cellWarning = cellIssues.find(i => i.severity === 'warning');
                            const isChanged = rawVal !== mappedVal;
                            const isThisCellEditing = isEditing && rec.sourceField === m.sourceField;

                            return (
                              <td
                                key={m.id}
                                title={
                                  cellError
                                    ? cellError.message
                                    : cellWarning
                                    ? cellWarning.message
                                    : isChanged
                                    ? `Transformed from "${rawVal}" → "${mappedVal}"`
                                    : undefined
                                }
                                className={`px-3 py-2.5 align-top border-r border-slate-200/40 font-mono text-[11px] ${
                                  isRejected
                                    ? 'bg-slate-100/60 text-slate-400 italic'
                                    : cellError
                                    ? 'bg-rose-100/70 text-rose-900 ring-1 ring-inset ring-rose-300'
                                    : cellWarning
                                    ? 'bg-amber-100/60 text-amber-900 ring-1 ring-inset ring-amber-300'
                                    : ''
                                }`}
                              >
                                {isRejected ? (
                                  <span className="text-[10px]">— dropped —</span>
                                ) : isThisCellEditing ? (
                                  <div className="flex flex-col gap-1">
                                    <input
                                      type="text"
                                      value={editValue}
                                      onChange={(e) => setEditValue(e.target.value)}
                                      className="px-1.5 py-0.5 bg-white border border-indigo-400 rounded text-[11px] font-mono text-slate-900 focus:outline-none w-full min-w-[90px]"
                                      autoFocus
                                    />
                                    <div className="flex items-center gap-1.5">
                                      <button
                                        onClick={() => handleSaveEdit(rec.id)}
                                        className="px-2 py-0.5 bg-indigo-600 text-white rounded text-[10px] font-semibold hover:bg-indigo-700 cursor-pointer"
                                      >
                                        Save
                                      </button>
                                      <button
                                        onClick={() => setEditingRecordId(null)}
                                        className="text-slate-500 hover:text-slate-800 text-[10px] cursor-pointer"
                                      >
                                        Cancel
                                      </button>
                                    </div>
                                  </div>
                                ) : batchViewMode === 'source' ? (
                                  <div>
                                    {rawVal ? (
                                      <span className="font-medium text-slate-800">{rawVal}</span>
                                    ) : (
                                      <span className="italic text-slate-400">(empty)</span>
                                    )}
                                  </div>
                                ) : batchViewMode === 'diff' ? (
                                  <div className="space-y-0.5">
                                    {isChanged ? (
                                      <div className="flex flex-wrap items-center gap-1">
                                        <span className="text-slate-400 line-through text-[10px]">
                                          {rawVal || '(empty)'}
                                        </span>
                                        <ArrowRight className="w-2.5 h-2.5 text-indigo-500 shrink-0" />
                                        <span className="font-bold text-indigo-800">
                                          {mappedVal || '(empty)'}
                                        </span>
                                      </div>
                                    ) : mappedVal ? (
                                      <span className="text-slate-800">{mappedVal}</span>
                                    ) : (
                                      <span className="italic text-slate-400">(empty)</span>
                                    )}
                                  </div>
                                ) : (
                                  <div className="flex items-center gap-1.5">
                                    {mappedVal ? (
                                      <span className={`${isChanged && !cellError && !cellWarning ? 'font-semibold text-indigo-900' : 'text-slate-800'}`}>
                                        {mappedVal}
                                      </span>
                                    ) : (
                                      <span className={`italic ${cellError ? 'text-rose-700 font-semibold' : 'text-slate-400'}`}>
                                        (empty)
                                      </span>
                                    )}
                                  </div>
                                )}

                                {/* Compact inline error/warning caption directly inside offending cell */}
                                {!isRejected && !isThisCellEditing && cellError && (
                                  <div className="text-[10px] font-sans font-semibold text-rose-700 mt-1 flex items-start gap-1 leading-tight">
                                    <XCircle className="w-3 h-3 shrink-0 mt-0.5" />
                                    <span className="line-clamp-2">{cellError.message}</span>
                                  </div>
                                )}
                                {!isRejected && !isThisCellEditing && !cellError && cellWarning && (
                                  <div className="text-[10px] font-sans font-medium text-amber-800 mt-1 flex items-start gap-1 leading-tight">
                                    <AlertTriangle className="w-3 h-3 shrink-0 mt-0.5" />
                                    <span className="line-clamp-2">{cellWarning.message}</span>
                                  </div>
                                )}
                              </td>
                            );
                          })}

                          {/* Row Status & Full Issues Summary */}
                          <td className="px-3 py-2.5 align-top max-w-[280px]">
                            {rec.status === 'auto_matched' && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                                <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Valid
                              </span>
                            )}
                            {rec.status === 'needs_review' && (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                                  <AlertTriangle className="w-3 h-3 text-amber-700" /> Warning ({rowIssues.length || 1})
                                </span>
                                {rowIssues.length > 0 ? (
                                  <ul className="space-y-0.5 text-[10px] text-amber-900 leading-tight">
                                    {rowIssues.map((iss, iIdx) => (
                                      <li key={iIdx}>• {iss.message}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-[10px] text-amber-900 leading-tight">{rec.issueDescription}</p>
                                )}
                              </div>
                            )}
                            {rec.status === 'blocked' && (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-900 border border-rose-300">
                                  <XCircle className="w-3 h-3 text-rose-700" /> Blocked ({rowIssues.length || 1})
                                </span>
                                {rowIssues.length > 0 ? (
                                  <ul className="space-y-0.5 text-[10px] text-rose-900 leading-tight">
                                    {rowIssues.map((iss, iIdx) => (
                                      <li key={iIdx}>• {iss.message}</li>
                                    ))}
                                  </ul>
                                ) : (
                                  <p className="text-[10px] text-rose-900 leading-tight">{rec.issueDescription}</p>
                                )}
                              </div>
                            )}
                            {rec.status === 'quarantined' && (
                              <div className="space-y-1">
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-900 border border-purple-300">
                                  <Ban className="w-3 h-3 text-purple-700" /> Quarantined (DLQ)
                                </span>
                                <p className="text-[10px] text-purple-800/80 leading-tight">Isolated from destination load.</p>
                              </div>
                            )}
                          </td>

                          {/* Row Actions */}
                          <td className="px-3 py-2.5 text-right align-top whitespace-nowrap">
                            <div className="flex items-center justify-end gap-1.5">
                              {rec.status === 'needs_review' && (
                                <button
                                  onClick={() => handleApproveRecord(rec.id, false)}
                                  className="px-2 py-1 text-[11px] font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded transition-colors cursor-pointer"
                                >
                                  Approve
                                </button>
                              )}
                              {rec.status === 'blocked' && (
                                <>
                                  <button
                                    onClick={() => handleStartEdit(rec)}
                                    className="px-2 py-1 text-[11px] font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded transition-colors cursor-pointer"
                                  >
                                    Fix
                                  </button>
                                  <button
                                    onClick={() => handleQuarantineRecord(rec.id)}
                                    className="px-2 py-1 text-[11px] font-semibold bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-300 rounded transition-colors cursor-pointer"
                                  >
                                    DLQ
                                  </button>
                                </>
                              )}
                              {rec.status === 'quarantined' && (
                                <button
                                  onClick={() => setRecords(prev => prev.map(r => r.id === rec.id ? { ...r, status: 'blocked' } : r))}
                                  className="text-[10px] text-slate-500 hover:text-slate-800 underline font-mono cursor-pointer"
                                >
                                  Restore
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => setExpandedRowId(isExpanded ? null : rec.id)}
                                className="px-2 py-1 text-[11px] font-medium text-slate-600 hover:text-indigo-700 bg-white border border-slate-200 rounded transition-colors cursor-pointer"
                              >
                                {isExpanded ? 'Hide' : 'Inspect'}
                              </button>
                            </div>
                          </td>
                        </tr>

                        {/* Expandable Source → Destination Row Inspector */}
                        {isExpanded && (
                          <tr className="bg-slate-50/90">
                            <td colSpan={activeMappings.length + 3} className="px-4 py-3 border-t border-slate-200">
                              <div className="text-[10px] font-mono uppercase tracking-wider text-slate-500 mb-2 font-bold">
                                Row {rec.id} — Full Source → Destination Field Breakdown
                              </div>
                              <div className="overflow-x-auto rounded-lg border border-slate-200 bg-white">
                                <table className="w-full text-[11px] text-left">
                                  <thead className="bg-slate-100 text-[10px] font-mono uppercase text-slate-500 border-b border-slate-200">
                                    <tr>
                                      <th className="px-3 py-1.5">Source Field</th>
                                      <th className="px-3 py-1.5">Source Value</th>
                                      <th className="px-3 py-1.5">Rule / Transform</th>
                                      <th className="px-3 py-1.5">Target Field</th>
                                      <th className="px-3 py-1.5">Destination Value</th>
                                      <th className="px-3 py-1.5">Validation</th>
                                    </tr>
                                  </thead>
                                  <tbody className="divide-y divide-slate-100 font-mono">
                                    {activeMappings.map(m => {
                                      const targetName = m.targetField && m.targetField !== 'UNMAPPED' ? m.targetField : m.sourceField;
                                      const rawVal = rec.rawRow?.[m.sourceField] ?? '';
                                      const mappedVal = rec.mappedRow?.[targetName] ?? rawVal;
                                      const cellIssues = rowIssues.filter(i => i.field === m.sourceField);
                                      return (
                                        <tr key={m.id}>
                                          <td className="px-3 py-1.5 text-slate-700 font-semibold">{m.sourceField}</td>
                                          <td className="px-3 py-1.5 text-slate-600">{rawVal || <span className="italic text-slate-400">(empty)</span>}</td>
                                          <td className="px-3 py-1.5 font-sans text-slate-500 text-[10px]">
                                            {m.decisionStatus === 'rejected'
                                              ? 'Dropped (rejected)'
                                              : m.transformation || 'Direct map'}
                                          </td>
                                          <td className="px-3 py-1.5 text-indigo-700 font-semibold">
                                            {targetName}
                                            {m.conceptName && (
                                              <span className="font-sans font-normal text-slate-400 ml-1 text-[10px]">
                                                ({m.conceptName.replace(/_/g, ' ')})
                                              </span>
                                            )}
                                          </td>
                                          <td className="px-3 py-1.5 font-bold text-slate-900">
                                            {m.decisionStatus === 'rejected'
                                              ? <span className="text-slate-400 font-normal italic">—</span>
                                              : (mappedVal || <span className="italic text-slate-400 font-normal">(empty)</span>)}
                                          </td>
                                          <td className="px-3 py-1.5 font-sans text-[10px]">
                                            {cellIssues.length === 0 ? (
                                              <span className="text-emerald-700 font-medium">OK</span>
                                            ) : (
                                              cellIssues.map((iss, idx) => (
                                                <div
                                                  key={idx}
                                                  className={iss.severity === 'error' ? 'text-rose-700 font-semibold' : 'text-amber-800 font-medium'}
                                                >
                                                  {iss.message}
                                                </div>
                                              ))
                                            )}
                                          </td>
                                        </tr>
                                      );
                                    })}
                                  </tbody>
                                </table>
                              </div>
                            </td>
                          </tr>
                        )}
                      </React.Fragment>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        ) : (
        /* The Schema-Level Exception Table (when no batch file is loaded) */
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs text-slate-700">
            <thead className="bg-slate-100/90 text-[10px] text-slate-500 uppercase font-mono tracking-wider border-b border-slate-200">
              <tr>
                <th className="px-4 py-3">Record ID</th>
                <th className="px-4 py-3">Source Field &amp; Raw Value</th>
                <th className="px-4 py-3">Proposed Canonical Field</th>
                <th className="px-4 py-3">Confidence</th>
                <th className="px-4 py-3">Status &amp; Root Cause</th>
                <th className="px-4 py-3 text-right">Steward Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-sans">
              {filteredRecords.length === 0 ? (
                <tr>
                  <td colSpan={6} className="px-4 py-8 text-center text-slate-400 font-mono text-xs">
                    No exceptions match the selected filter.
                  </td>
                </tr>
              ) : (
                filteredRecords.slice(0, 200).map((rec) => {
                  const isEditing = editingRecordId === rec.id;
                  return (
                    <tr key={rec.id} className="hover:bg-slate-50/80 transition-colors">
                      {/* ID */}
                      <td className="px-4 py-3.5 font-mono text-[11px] text-slate-500 whitespace-nowrap">
                        <div className="font-bold text-slate-700">{rec.id}</div>
                        {rec.reviewedBy && (
                          <span className="text-[9px] text-emerald-600 flex items-center gap-0.5 mt-0.5">
                            <Check className="w-2.5 h-2.5" /> Reviewed
                          </span>
                        )}
                      </td>

                      {/* Source Field & Value */}
                      <td className="px-4 py-3.5">
                        <div className="font-bold text-slate-900 font-mono text-xs">{rec.sourceField}</div>
                        {isEditing ? (
                          <div className="mt-1 flex items-center gap-1.5">
                            <input
                              type="text"
                              value={editValue}
                              onChange={(e) => setEditValue(e.target.value)}
                              className="px-2 py-0.5 bg-white border border-indigo-400 rounded text-xs font-mono text-slate-900 focus:outline-none"
                            />
                            <button
                              onClick={() => handleSaveEdit(rec.id)}
                              className="px-2 py-0.5 bg-indigo-600 text-white rounded text-[10px] font-semibold hover:bg-indigo-700 cursor-pointer"
                            >
                              Save
                            </button>
                            <button
                              onClick={() => setEditingRecordId(null)}
                              className="text-slate-400 hover:text-slate-600 text-[10px]"
                            >
                              Cancel
                            </button>
                          </div>
                        ) : (
                          <div className="text-[11px] font-mono text-slate-600 mt-0.5 bg-slate-100/80 px-1.5 py-0.5 rounded inline-block">
                            Value: <span className="font-bold text-slate-800">{rec.sourceValue}</span>
                          </div>
                        )}
                      </td>

                      {/* Proposed Canonical */}
                      <td className="px-4 py-3.5 font-mono text-xs text-indigo-700 font-semibold">
                        <div className="flex items-center gap-1.5">
                          <ArrowRight className="w-3 h-3 text-indigo-400" />
                          <span>{rec.proposedCanonical}</span>
                        </div>
                        {rec.aiSuggestedFix && rec.status === 'blocked' && (
                          <span className="text-[10px] text-slate-400 font-normal block mt-0.5">
                            Suggested Coercion: <code className="text-slate-600 font-bold">{rec.aiSuggestedFix}</code>
                          </span>
                        )}
                      </td>

                      {/* Confidence Score */}
                      <td className="px-4 py-3.5">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <div className="w-16 bg-slate-200 rounded-full h-1.5 overflow-hidden">
                              <div 
                                className={`h-full rounded-full ${
                                  rec.confidenceScore >= 0.9 ? 'bg-emerald-500' : 
                                  rec.confidenceScore >= 0.7 ? 'bg-amber-500' : 'bg-rose-500'
                                }`}
                                style={{ width: `${rec.confidenceScore * 100}%` }}
                              />
                            </div>
                            <span className="text-xs font-mono font-bold text-slate-700">
                              {Math.round(rec.confidenceScore * 100)}%
                            </span>
                          </div>
                          <span className="text-[9px] font-mono text-slate-400 block">
                            {rec.confidenceScore >= 0.9 ? 'Safe / Deterministic' : rec.confidenceScore >= 0.7 ? 'Marginal Drift' : 'Type / Schema Conflict'}
                          </span>
                        </div>
                      </td>

                      {/* Status & Issue */}
                      <td className="px-4 py-3.5 max-w-xs">
                        {rec.status === 'auto_matched' && (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-100 text-emerald-800 border border-emerald-200">
                            <CheckCircle2 className="w-3 h-3 text-emerald-600" /> Confirmed / Auto-Matched
                          </span>
                        )}
                        {rec.status === 'needs_review' && (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-100 text-amber-900 border border-amber-300">
                              <AlertTriangle className="w-3 h-3 text-amber-700" /> Needs Review
                            </span>
                            <p className="text-[11px] text-amber-900/90 leading-tight">{rec.issueDescription}</p>
                            {rec.similarOccurrencesCount && (
                              <span className="text-[9px] font-mono text-slate-500 block">
                                Affects {rec.similarOccurrencesCount} identical records in batch
                              </span>
                            )}
                          </div>
                        )}
                        {rec.status === 'blocked' && (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-100 text-rose-900 border border-rose-300">
                              <XCircle className="w-3 h-3 text-rose-700" /> Hard Blocker
                            </span>
                            <p className="text-[11px] text-rose-900 leading-tight">{rec.issueDescription}</p>
                          </div>
                        )}
                        {rec.status === 'quarantined' && (
                          <div className="space-y-1">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-purple-100 text-purple-900 border border-purple-300">
                              <Ban className="w-3 h-3 text-purple-700" /> Quarantined (DLQ)
                            </span>
                            <p className="text-[10px] text-purple-800/80 leading-tight">Isolated to Dead-Letter Queue. Execution unblocked.</p>
                          </div>
                        )}
                      </td>

                      {/* Action Buttons */}
                      <td className="px-4 py-3.5 text-right whitespace-nowrap">
                        <div className="flex items-center justify-end gap-1.5">
                          {rec.status === 'needs_review' && (
                            <>
                              <button
                                onClick={() => handleApproveRecord(rec.id, false)}
                                className="px-2.5 py-1 text-xs font-semibold bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-300 rounded transition-colors cursor-pointer shadow-xs"
                                title="Approve this single record"
                              >
                                Approve
                              </button>
                              {rec.similarOccurrencesCount && rec.similarOccurrencesCount > 1 && (
                                <button
                                  onClick={() => handleApproveRecord(rec.id, true)}
                                  className="px-2.5 py-1 text-xs font-semibold bg-indigo-50 hover:bg-indigo-100 text-indigo-800 border border-indigo-300 rounded transition-colors cursor-pointer shadow-xs flex items-center gap-1"
                                  title={`Authorize alias and apply to all ${rec.similarOccurrencesCount} records`}
                                >
                                  <Sparkles className="w-3 h-3 text-indigo-600" />
                                  Apply to All ({rec.similarOccurrencesCount})
                                </button>
                              )}
                            </>
                          )}

                          {rec.status === 'blocked' && (
                            <>
                              <button
                                onClick={() => handleStartEdit(rec)}
                                className="px-2.5 py-1 text-xs font-medium bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-300 rounded transition-colors cursor-pointer"
                                title="Edit invalid value inline"
                              >
                                Correct Value
                              </button>
                              <button
                                onClick={() => handleQuarantineRecord(rec.id)}
                                className="px-2.5 py-1 text-xs font-semibold bg-purple-50 hover:bg-purple-100 text-purple-800 border border-purple-300 rounded transition-colors cursor-pointer flex items-center gap-1"
                                title="Quarantine row to DLQ and unblock batch execution"
                              >
                                <Ban className="w-3 h-3 text-purple-600" />
                                Quarantine (DLQ)
                              </button>
                            </>
                          )}

                          {rec.status === 'auto_matched' && (
                            <span className="text-[11px] font-mono text-emerald-700 flex items-center gap-1 justify-end">
                              <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Verified
                            </span>
                          )}

                          {rec.status === 'quarantined' && (
                            <button
                              onClick={() => {
                                setRecords(prev => prev.map(r => r.id === rec.id ? { ...r, status: 'blocked' } : r));
                              }}
                              className="text-[10px] text-slate-500 hover:text-slate-800 underline font-mono"
                            >
                              Restore
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
        )}
      </div>

      {/* AUDIT SIGN-OFF & COMPLIANCE FOOTER */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 shadow-xs space-y-4">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-3 border-b border-slate-100 pb-3">
          <div className="flex items-center gap-2">
            <UserCheck className="w-4 h-4 text-emerald-600" />
            <h4 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
              Steward Digital Sign-off &amp; Regulatory Audit (SOC2 / ISO 27001 / EU AI Act Art. 14)
            </h4>
          </div>
          <div className="text-[11px] font-mono text-slate-500 flex items-center gap-2">
            <span>Audit Ledger Ref:</span>
            <code className="text-slate-800 font-bold bg-slate-100 px-1.5 py-0.5 rounded border border-slate-200">
              AUDIT-2026-0905-HITL
            </code>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-mono">
          <div className="space-y-1">
            <label className="text-slate-500 font-medium text-[10px] uppercase">Data Steward Name</label>
            <input
              type="text"
              value={stewardName}
              onChange={(e) => setStewardName(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-slate-500 font-medium text-[10px] uppercase">Governance Role / Authority</label>
            <input
              type="text"
              value={stewardRole}
              onChange={(e) => setStewardRole(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>

          <div className="space-y-1">
            <label className="text-slate-500 font-medium text-[10px] uppercase">Approval Rationale</label>
            <input
              type="text"
              value={signOffRationale}
              onChange={(e) => setSignOffRationale(e.target.value)}
              className="w-full bg-slate-50 border border-slate-200 rounded-lg px-2.5 py-1.5 text-slate-800 text-xs font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
            />
          </div>
        </div>

        {/* Live Audit Log Stream */}
        <div className="pt-2">
          <div className="flex items-center justify-between text-[10px] font-mono text-slate-500 mb-1.5">
            <span className="font-bold flex items-center gap-1 text-slate-700">
              <Clock className="w-3 h-3 text-indigo-600" />
              SESSION AUDIT LOG TRAIL
            </span>
            <button
              onClick={handleDownloadAuditReport}
              className="text-indigo-600 hover:text-indigo-800 flex items-center gap-1 font-semibold hover:underline cursor-pointer"
            >
              <Download className="w-3 h-3" />
              Download Audit Session Report (.JSON)
            </button>
          </div>

          <div className="bg-slate-900 text-slate-300 p-3 rounded-lg font-mono text-[11px] space-y-1 max-h-32 overflow-y-auto border border-slate-800">
            {auditLogs.length === 0 ? (
              <div className="text-slate-500 italic">
                Session initialized. Awaiting Dry-Run or manual steward override actions.
              </div>
            ) : (
              auditLogs.map((log) => (
                <div key={log.id} className="flex items-start gap-2">
                  <span className="text-slate-500 text-[10px]">[{log.time}]</span>
                  <span className={
                    log.type === 'override' ? 'text-amber-300' :
                    log.type === 'quarantine' ? 'text-purple-300' : 'text-emerald-400'
                  }>
                    {log.msg}
                  </span>
                </div>
              ))
            )}
          </div>
        </div>
      </div>

    </div>
  );
};

export default HumanInTheLoopExecutionConsole;
