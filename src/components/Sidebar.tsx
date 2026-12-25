import React, { useState } from 'react';
import { 
  FolderGit2, 
  SearchCode, 
  TrendingUp, 
  ShieldCheck, 
  Settings, 
  HelpCircle,
  GitBranch,
  FileCheck,
  Users,
  Radio,
  ArrowLeftRight,
  ChevronDown,
  ChevronRight,
  Terminal,
  Presentation
} from 'lucide-react';
import { SemantraCopilot } from './SemantraCopilot';

interface SidebarProps {
  activeTab: string;
  setActiveTab: (tab: string) => void;
  activeProvider?: string;
  activeModelName?: string;
  onOpenHelp?: () => void;
  onOpenPresentations?: () => void;
  mappingCount?: number;
  lowConfidenceCount?: number;
  activeBranch?: string;
  selectedPreset?: string;
  workspaceStep?: string;
  allowedTabs?: string[];
}

export const Sidebar: React.FC<SidebarProps> = ({ 
  activeTab, 
  setActiveTab, 
  activeProvider = 'gemini',
  activeModelName = 'gemini-4-hydrogen', 
  onOpenHelp,
  onOpenPresentations,
  mappingCount = 5,
  lowConfidenceCount = 1,
  activeBranch = 'main',
  selectedPreset = 'customer_sales_area',
  workspaceStep = 'setup',
  allowedTabs
}) => {
  const allPrimaryMenuItems = [
    { id: 'workspace', label: 'Workspace', icon: FolderGit2, description: 'Design & Map Data' },
    { id: 'catalog', label: 'Catalog', icon: SearchCode, description: 'Approved Concept Reuse' },
    { id: 'benchmarks', label: 'Benchmarks', icon: TrendingUp, description: 'Evaluation & Impact' },
    { id: 'admin', label: 'Governance', icon: ShieldCheck, description: 'Canonical Console' },
    { id: 'mcp_gateway', label: 'MCP Gateway', icon: Terminal, description: 'External AI Gateway & RBAC' },
    { id: 'system', label: 'AI & System Settings', icon: Settings, description: 'Models & API Contract' }
  ];

  const allEnterpriseLabItems = [
    { id: 'hitl_execution', label: 'HITL Execution Console', icon: ShieldCheck, description: 'Dry-Run & Exception Gate' },
    { id: 'schema_drift', label: 'Schema Drift Studio', icon: GitBranch, description: 'Dynamic JSONB & DLQ' },
    { id: 'type_coercion', label: 'Type Coercion Studio', icon: FileCheck, description: 'Strict ISO & Numeric Casting' },
    { id: 'entity_resolution', label: 'Entity Resolution', icon: Users, description: 'Golden Records & Fuzzy Dedup' },
    { id: 'transactional_outbox', label: 'Transactional Outbox', icon: Radio, description: 'CDC Debezium & Kafka Relay' },
    { id: 'protocol_translation', label: 'Multi-Protocol Studio', icon: ArrowLeftRight, description: 'GraphQL AST ⇄ gRPC FieldMask' }
  ];

  const allowSet = allowedTabs ? new Set(allowedTabs) : null;
  const primaryMenuItems = allowSet ? allPrimaryMenuItems.filter(i => allowSet.has(i.id)) : allPrimaryMenuItems;
  const enterpriseLabItems = allowSet ? allEnterpriseLabItems.filter(i => allowSet.has(i.id)) : allEnterpriseLabItems;

  const isAnyStudioActive = enterpriseLabItems.some(item => item.id === activeTab);
  const [isStudiosOpen, setIsStudiosOpen] = useState<boolean>(true);

  return (
    <aside className="w-64 bg-slate-900 text-slate-300 flex flex-col justify-between border-r border-slate-800 shrink-0">
      <div className="flex flex-col flex-1 overflow-y-auto">
        {/* Brand Header */}
        <div className="p-6 border-b border-slate-800 flex items-center gap-3">
          <div className="w-8 h-8 rounded bg-gradient-to-tr from-emerald-500 to-teal-400 flex items-center justify-center font-bold text-slate-900 tracking-tight text-lg shadow-md">
            S
          </div>
          <div>
            <h1 className="font-sans font-bold text-lg text-white leading-none tracking-tight">Semantra</h1>
            <span className="font-mono text-[10px] text-slate-500 uppercase tracking-widest">v2.0 Workbench</span>
          </div>
        </div>

        {/* Core Navigation Items */}
        <div className="p-4 space-y-1">
          <div className="px-2 pb-1.5 text-[10px] font-mono uppercase font-bold text-slate-500 tracking-wider">
            Core Workbench
          </div>
          {primaryMenuItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                onClick={() => setActiveTab(item.id)}
                className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-left transition-all duration-200 group ${
                  isActive 
                    ? 'bg-slate-800 text-white shadow-sm ring-1 ring-slate-700/50' 
                    : 'hover:bg-slate-800/40 hover:text-slate-100'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 transition-transform duration-200 group-hover:scale-105 ${
                  isActive ? 'text-emerald-400' : 'text-slate-400 group-hover:text-slate-300'
                }`} />
                <div className="leading-none min-w-0">
                  <p className="text-xs font-semibold truncate">{item.label}</p>
                  <p className="text-[10px] text-slate-500 mt-0.5 font-light truncate">{item.description}</p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Enterprise Architecture Labs Accordion */}
        {enterpriseLabItems.length > 0 && (
        <div className="p-4 pt-2 space-y-1 border-t border-slate-800/60">
          <button
            type="button"
            onClick={() => setIsStudiosOpen(!isStudiosOpen)}
            className="w-full px-2 py-1.5 flex items-center justify-between text-left rounded-md hover:bg-slate-800/50 transition-colors group cursor-pointer"
            aria-expanded={isStudiosOpen}
          >
            <div className="flex items-center gap-1.5 min-w-0">
              {isStudiosOpen ? (
                <ChevronDown className="w-3.5 h-3.5 text-indigo-400 shrink-0 transition-transform" />
              ) : (
                <ChevronRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-indigo-400 shrink-0 transition-transform" />
              )}
              <span className="text-[11px] font-mono uppercase font-bold text-indigo-400 group-hover:text-indigo-300 tracking-wider truncate">
                Architecture Studios
              </span>
            </div>
            
            <div className="flex items-center gap-1 shrink-0">
              {!isStudiosOpen && isAnyStudioActive && (
                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse" title="Active Studio Selected" />
              )}
              <span className="text-[9px] font-mono bg-indigo-500/20 text-indigo-300 px-1.5 py-0.5 rounded font-semibold border border-indigo-500/30">
                P0-P2
              </span>
            </div>
          </button>

          {isStudiosOpen && (
            <div className="space-y-1 pt-1 pl-1 transition-all duration-200">
              {enterpriseLabItems.map((item) => {
                const Icon = item.icon;
                const isActive = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    onClick={() => setActiveTab(item.id)}
                    className={`w-full flex items-center gap-2.5 px-2.5 py-2 rounded-lg text-left transition-all duration-200 group cursor-pointer ${
                      isActive 
                        ? 'bg-indigo-950/90 text-white shadow-xs ring-1 ring-indigo-500/50 border border-indigo-500/30' 
                        : 'hover:bg-slate-800/50 hover:text-slate-100'
                    }`}
                  >
                    <Icon className={`w-3.5 h-3.5 shrink-0 transition-transform duration-200 group-hover:scale-110 ${
                      isActive ? 'text-indigo-400' : 'text-slate-400 group-hover:text-slate-300'
                    }`} />
                    <div className="leading-none min-w-0">
                      <p className="text-xs font-medium truncate">{item.label}</p>
                      <p className="text-[10px] text-slate-500 mt-0.5 font-light truncate">{item.description}</p>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </div>
        )}
      </div>

      {/* Sidebar Footer */}
      <div className="p-4 border-t border-slate-800 space-y-2">
        {/* Semantra Copilot Assistant Widget */}
        <SemantraCopilot
          activeTab={activeTab}
          workspaceStep={workspaceStep}
          mappingCount={mappingCount}
          lowConfidenceCount={lowConfidenceCount}
          activeBranch={activeBranch}
          selectedPreset={selectedPreset}
          onNavigateTab={setActiveTab}
          aiProvider={activeProvider}
          aiModelName={activeModelName}
        />

        {onOpenPresentations && (
          <button
            onClick={onOpenPresentations}
            className="w-full flex items-center justify-between px-4 py-2 text-xs text-indigo-300 hover:bg-indigo-950/50 rounded-lg hover:text-indigo-200 text-left transition-colors font-medium border border-indigo-900/50 cursor-pointer"
            title="Open Semantra v2.0 Interactive Presentations"
          >
            <div className="flex items-center gap-2.5">
              <Presentation className="w-4 h-4 text-indigo-400" />
              <span>Presentations</span>
            </div>
            <span className="text-[9px] font-mono bg-indigo-900/60 text-indigo-200 px-1.5 py-0.5 rounded uppercase">v2.0</span>
          </button>
        )}

        {onOpenHelp && (
          <button 
            onClick={onOpenHelp}
            className="w-full flex items-center justify-between px-4 py-2 text-xs text-emerald-400 hover:bg-emerald-950/40 rounded-lg hover:text-emerald-300 text-left transition-colors font-medium border border-emerald-900/40"
            title="Open Semantra Help Documentation"
          >
            <div className="flex items-center gap-2.5">
              <HelpCircle className="w-4 h-4 text-emerald-400" />
              <span>Help &amp; Docs</span>
            </div>
            <span className="text-[9px] font-mono bg-emerald-900/60 text-emerald-300 px-1.5 py-0.5 rounded uppercase">Docs</span>
          </button>
        )}

        <div className="px-4 py-2 text-[10px] font-mono text-slate-500 bg-slate-950/60 rounded-lg my-1">
          <div className="flex justify-between items-center gap-2">
            <span className="text-slate-400">MODEL:</span>
            <span className="text-emerald-400 font-bold truncate max-w-[130px]" title={activeModelName}>{activeModelName}</span>
          </div>
        </div>
      </div>
    </aside>
  );
};


