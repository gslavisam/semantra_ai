import React, { useState } from 'react';
import { 
  X, 
  HelpCircle, 
  BookOpen, 
  Layers, 
  ShieldCheck, 
  Sparkles,
  Search,
  ChevronRight,
  Terminal,
  CheckCircle2,
  Calculator,
  Scale,
  Zap,
  Check,
  Code,
  Info,
  Sliders,
  AlertTriangle,
  TrendingUp,
  GitBranch,
  ArrowRight,
  Database,
  RefreshCw,
  GitPullRequest,
  Network,
  Fingerprint,
  FileSignature,
  Shield,
  Hash,
  Lock,
  FileCheck,
  ArrowLeftRight,
  Server,
  FileCheck2,
  Clock,
  FolderGit2,
  UploadCloud,
  Table,
  FileSpreadsheet,
  Undo2
} from 'lucide-react';

interface HelpModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const HelpModal: React.FC<HelpModalProps> = ({ isOpen, onClose }) => {
  const [activeSection, setActiveSection] = useState<string>('overview');
  const [searchQuery, setSearchQuery] = useState<string>('');

  if (!isOpen) return null;

  const helpSections = [
    { id: 'overview', title: '1. Overview & Quick Start', icon: BookOpen, badge: 'Start Here' },
    { id: 'auth_rbac', title: '2. Auth, Roles & Access Control', icon: Lock, badge: 'RBAC' },
    { id: 'pipeline', title: '3. Workspace Mapping Pipeline', icon: Layers, badge: 'Steps 1–6' },
    { id: 'hitl_execution_console', title: '4. HITL Console & Dest Preview', icon: ShieldCheck, badge: 'WF-15' },
    { id: 'mcp_gateway', title: '5. Governed MCP Gateway (/mcp)', icon: Terminal, badge: 'JSON-RPC' },
    { id: 'governance', title: '6. Governance, Catalog & Roles', icon: ShieldCheck },
    { id: 'import_enrichment_studio', title: '7. Import & AI Enrichment Studio', icon: Sparkles, badge: 'Ingestion' },
    { id: 'benchmarks', title: '8. Benchmarks & Learning Curves', icon: TrendingUp },
    { id: 'bounded_ai', title: '9. Bounded AI Gate & Rules', icon: Sparkles, badge: 'Live Proxy' },
    { id: 'signals_scoring', title: '10. Mapping Signals & Scoring', icon: Calculator, badge: 'Reference' },
    { id: 'mental_model', title: '11. Canonical, Knowledge & Overlays', icon: GitBranch, badge: 'Data Model' },
    { id: 'architecture_studios', title: '12. Architecture Studios (P0–P2)', icon: Sparkles, badge: 'Labs' },
    { id: 'mtls_hsm_security', title: '13. Security Blueprints (mTLS/HSM)', icon: Fingerprint, badge: 'Blueprint' },
    { id: 'data_contracts_gitops', title: '14. Data Contracts & GitOps (ODC)', icon: FileCheck2, badge: 'ODC' },
    { id: 'workflows', title: '15. Workflows Index (WF-01–15)', icon: GitPullRequest, badge: 'Index' },
    { id: 'standalone_web', title: '16. Deployment & v1 Archive', icon: Server, badge: 'Vercel' }
  ];

  const filteredSections = helpSections.filter(sec => 
    !searchQuery || 
    sec.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
    sec.id.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-md flex items-center justify-center p-3 md:p-6 animate-in fade-in duration-200 font-sans">
      <div className="bg-slate-900 border border-slate-800 rounded-2xl w-full max-w-6xl h-[90vh] flex flex-col shadow-2xl overflow-hidden text-slate-200">
        
        {/* Header */}
        <div className="px-6 py-4 bg-slate-900 border-b border-slate-800 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-xl bg-emerald-500/10 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
              <HelpCircle className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-base font-bold text-white font-sans tracking-tight">Semantra Documentation & Reference Console</h2>
                <span className="px-2 py-0.5 text-[10px] font-mono font-bold bg-slate-800 text-emerald-400 border border-slate-700 rounded">v2.0 Enterprise Workbench</span>
              </div>
              <p className="text-xs text-slate-400 mt-0.5">Deterministic-first semantic integration workbench with RBAC, HITL Destination Preview &amp; Governed MCP</p>
            </div>
          </div>

          <button 
            onClick={onClose}
            className="p-2 text-slate-400 hover:text-white hover:bg-slate-800 rounded-lg transition-colors cursor-pointer"
            title="Close Help Guide"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Search Bar */}
        <div className="px-6 py-2.5 bg-slate-950/60 border-b border-slate-800 flex items-center gap-3 shrink-0">
          <Search className="w-4 h-4 text-slate-400 shrink-0" />
          <input
            type="text"
            placeholder="Search docs (e.g. 'auth', 'rbac', 'mcp', 'hitl', 'vercel', 'signals', 'canonical')..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="bg-transparent border-none text-xs text-slate-200 placeholder-slate-500 focus:outline-none w-full font-sans"
          />
          {searchQuery && (
            <button onClick={() => setSearchQuery('')} className="text-xs text-slate-500 hover:text-slate-300">
              Clear
            </button>
          )}
        </div>

        {/* Main Content Area */}
        <div className="flex flex-1 overflow-hidden">
          
          {/* Left Navigation Sidebar */}
          <div className="w-72 bg-slate-950/50 border-r border-slate-800 p-3 space-y-1 overflow-y-auto shrink-0">
            <span className="text-[10px] font-mono uppercase tracking-wider text-slate-500 px-3 py-1.5 block font-semibold">Documentation Index</span>
            {filteredSections.map((sec) => {
              const Icon = sec.icon;
              const isActive = activeSection === sec.id;
              return (
                <button
                  key={sec.id}
                  onClick={() => setActiveSection(sec.id)}
                  className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs text-left transition-all cursor-pointer ${
                    isActive 
                      ? 'bg-slate-800 text-emerald-400 font-semibold shadow-xs border border-slate-700/80' 
                      : 'text-slate-400 hover:bg-slate-800/40 hover:text-slate-200'
                  }`}
                >
                  <div className="flex items-center gap-2.5 truncate">
                    <Icon className={`w-4 h-4 shrink-0 ${isActive ? 'text-emerald-400' : 'text-slate-500'}`} />
                    <span className="truncate">{sec.title}</span>
                  </div>
                  {sec.badge && (
                    <span className="px-1.5 py-0.2 text-[9px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded shrink-0">
                      {sec.badge}
                    </span>
                  )}
                  {isActive && !sec.badge && <ChevronRight className="w-3.5 h-3.5 shrink-0 text-emerald-400" />}
                </button>
              );
            })}

            <div className="mt-6 p-3 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2">
              <span className="text-[10px] font-mono text-slate-400 font-bold block uppercase flex items-center gap-1 text-emerald-400">
                <ShieldCheck className="w-3.5 h-3.5" />
                Semantra Operating Model
              </span>
              <p className="text-[11px] text-slate-400 leading-relaxed font-sans">
                Deterministic heuristics first, bounded LLM validation second. Human-in-the-loop stewardship guarantees zero silent AI mistakes in production.
              </p>
            </div>
          </div>

          {/* Right Section Content Viewer */}
          <div className="flex-1 p-6 overflow-y-auto space-y-6 font-sans text-xs leading-relaxed text-slate-300">
            
            {/* SECTION 1: MAPPING SIGNALS & SCORING REFERENCE */}
            {activeSection === 'signals_scoring' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Calculator className="w-5 h-5 text-emerald-400" />
                      10. Mapping Signals and Scoring Reference
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded">
                      src/components/WorkspaceSetup.tsx • server/createApp.ts
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    Detailed reference for how Semantra computes mapping scores, derives confidence labels, and applies bounded LLM validation.
                  </p>
                </div>

                {/* Framing & Purpose */}
                <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
                  <h4 className="text-sm font-bold text-emerald-300 flex items-center gap-2 font-mono">
                    <Info className="w-4 h-4 text-emerald-400" />
                    Operational Framing: What the Score Means
                  </h4>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    The Semantra mapping score is a <strong>normalized heuristic score in the 0.00 – 1.00 range</strong> designed for ranking and review prioritization — <em>not</em> a calibrated mathematical probability of correctness.
                  </p>
                  <ul className="list-disc list-inside text-slate-400 text-[11px] space-y-1 pt-1">
                    <li><strong>Higher score:</strong> Candidate possesses stronger composite evidence relative to the active scoring profile.</li>
                    <li><strong>Review necessity:</strong> Governance and analyst validation still apply even for high-confidence candidates.</li>
                  </ul>
                </div>

                {/* Score Profiles & Weights Table */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Scale className="w-4 h-4 text-emerald-400" />
                    Built-in Scoring Profiles & Weights Matrix
                  </h4>
                  <p className="text-slate-400 text-[11px]">
                    Semantra uses configurable scoring profiles selected via <code className="text-emerald-400 font-mono text-[10px]">SEMANTRA_SCORING_PROFILE</code> in configuration.
                  </p>

                  <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/60">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 font-mono text-[10px] uppercase">
                          <th className="p-2.5">Signal</th>
                          <th className="p-2.5 text-emerald-400">Balanced (Default)</th>
                          <th className="p-2.5">Schema Only</th>
                          <th className="p-2.5">Data Rich</th>
                          <th className="p-2.5">Canonical First</th>
                          <th className="p-2.5">Description Priority</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-mono text-slate-300">
                        <tr>
                          <td className="p-2.5 font-bold text-slate-200">name</td>
                          <td className="p-2.5 font-bold text-emerald-400 bg-emerald-500/5">0.20</td>
                          <td className="p-2.5 text-slate-400">0.30</td>
                          <td className="p-2.5 text-slate-400">0.10</td>
                          <td className="p-2.5 text-slate-400">0.15</td>
                          <td className="p-2.5 text-slate-400">0.15</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-bold text-slate-200">semantic</td>
                          <td className="p-2.5 font-bold text-emerald-400 bg-emerald-500/5">0.12</td>
                          <td className="p-2.5 text-slate-400">0.20</td>
                          <td className="p-2.5 text-slate-400">0.08</td>
                          <td className="p-2.5 text-slate-400">0.10</td>
                          <td className="p-2.5 text-slate-400">0.25</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-bold text-slate-200">knowledge</td>
                          <td className="p-2.5 font-bold text-emerald-400 bg-emerald-500/5">0.10</td>
                          <td className="p-2.5 text-slate-400">0.15</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                          <td className="p-2.5 text-slate-400">0.25</td>
                          <td className="p-2.5 text-slate-400">0.20</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-bold text-slate-200">canonical</td>
                          <td className="p-2.5 font-bold text-emerald-400 bg-emerald-500/5">0.05</td>
                          <td className="p-2.5 text-slate-400">0.10</td>
                          <td className="p-2.5 text-slate-400">0.02</td>
                          <td className="p-2.5 text-slate-400">0.20</td>
                          <td className="p-2.5 text-slate-400">0.10</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-bold text-slate-200">pattern</td>
                          <td className="p-2.5 font-bold text-emerald-400 bg-emerald-500/5">0.20</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                          <td className="p-2.5 text-slate-400">0.25</td>
                          <td className="p-2.5 text-slate-400">0.10</td>
                          <td className="p-2.5 text-slate-400">0.10</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-bold text-slate-200">statistical</td>
                          <td className="p-2.5 font-bold text-emerald-400 bg-emerald-500/5">0.15</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                          <td className="p-2.5 text-slate-400">0.25</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-bold text-slate-200">overlap</td>
                          <td className="p-2.5 font-bold text-emerald-400 bg-emerald-500/5">0.10</td>
                          <td className="p-2.5 text-slate-400">0.00</td>
                          <td className="p-2.5 text-slate-400">0.20</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-bold text-slate-200">embedding</td>
                          <td className="p-2.5 font-bold text-emerald-400 bg-emerald-500/5">0.12</td>
                          <td className="p-2.5 text-slate-400">0.10</td>
                          <td className="p-2.5 text-slate-400">0.03</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-bold text-slate-200">correction</td>
                          <td className="p-2.5 font-bold text-emerald-400 bg-emerald-500/5">0.10</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                          <td className="p-2.5 text-slate-400">0.02</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                          <td className="p-2.5 text-slate-400">0.05</td>
                        </tr>
                        <tr>
                          <td className="p-2.5 font-bold text-slate-200">llm</td>
                          <td className="p-2.5 font-bold text-emerald-400 bg-emerald-500/5">0.05</td>
                          <td className="p-2.5 text-slate-400">0.00</td>
                          <td className="p-2.5 text-slate-400">0.00</td>
                          <td className="p-2.5 text-slate-400">0.00</td>
                          <td className="p-2.5 text-slate-400">0.00</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 10 Signal Meanings Breakdown */}
                <div className="space-y-3 pt-2">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    The 10 Signal Meanings Breakdown
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between font-mono font-bold text-emerald-400">
                        <span>1. name (Lexical)</span>
                        <span className="text-[10px] text-slate-500">Weight: 0.20</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">
                        Fuzzy similarity & Jaccard token overlap between normalized physical field names.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between font-mono font-bold text-teal-400">
                        <span>2. semantic (Tokens)</span>
                        <span className="text-[10px] text-slate-500">Weight: 0.12</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">
                        Normalized field meaning & metadata token expansion for domain acronyms and synonyms.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between font-mono font-bold text-cyan-400">
                        <span>3. knowledge (Catalog)</span>
                        <span className="text-[10px] text-slate-500">Weight: 0.10</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">
                        Metadata knowledge layer alignment & active user stewardship overlays.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between font-mono font-bold text-sky-400">
                        <span>4. canonical (Concepts)</span>
                        <span className="text-[10px] text-slate-500">Weight: 0.05</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">
                        Direct alignment through shared canonical business concept models.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between font-mono font-bold text-indigo-400">
                        <span>5. pattern (Value Shapes)</span>
                        <span className="text-[10px] text-slate-500">Weight: 0.20</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">
                        Value shape compatibility (emails, dates, codes, ISO currencies, numeric ranges).
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between font-mono font-bold text-violet-400">
                        <span>6. statistical (Distributions)</span>
                        <span className="text-[10px] text-slate-500">Weight: 0.15</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">
                        Column statistics compatibility: unique_ratio, null_ratio, average length.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between font-mono font-bold text-fuchsia-400">
                        <span>7. overlap (Sample Values)</span>
                        <span className="text-[10px] text-slate-500">Weight: 0.10</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">
                        Direct Jaccard overlap of representative sample values (inactive when data absent).
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between font-mono font-bold text-amber-400">
                        <span>8. embedding (Vectors)</span>
                        <span className="text-[10px] text-slate-500">Weight: 0.12</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">
                        Dense vector embedding similarity hint when an embedding provider is configured.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between font-mono font-bold text-emerald-300">
                        <span>9. correction (History)</span>
                        <span className="text-[10px] text-slate-500">Weight: 0.10</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">
                        Historical signal from durable review feedback & promoted reusable rules.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-xl space-y-1">
                      <div className="flex items-center justify-between font-mono font-bold text-purple-400">
                        <span>10. llm (AI Gate)</span>
                        <span className="text-[10px] text-slate-500">Weight: 0.05</span>
                      </div>
                      <p className="text-slate-400 text-[11px]">
                        Bounded LLM recommendation score (only added if LLM is executed and valid).
                      </p>
                    </div>
                  </div>
                </div>

                {/* Score Formula & Active Normalization */}
                <div className="p-4 bg-slate-950/90 border border-slate-800 rounded-xl space-y-3 font-mono text-xs">
                  <h4 className="font-bold text-emerald-400 uppercase tracking-wider text-[11px] flex items-center gap-2">
                    <Code className="w-4 h-4 text-emerald-400" />
                    Final Normalized Score Formula
                  </h4>
                  <p className="text-slate-300 font-sans text-xs">
                    Semantra normalizes strictly over <strong>active signals</strong> ($A$), ensuring schema-only cases or datasets without sample values are never unfairly penalized.
                  </p>
                  <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 text-slate-200 text-xs overflow-x-auto space-y-1">
                    <div><span className="text-slate-400">raw_score</span> = ∑<sub>i ∈ A</sub> (signal<sub>i</sub> × weight<sub>i</sub>)</div>
                    <div><span className="text-emerald-400">final_score</span> = clamp( raw_score / ∑<sub>i ∈ A</sub> weight<sub>i</sub>, 0.0, 1.0 )</div>
                  </div>
                </div>

                {/* Canonical Lock & Special Rules */}
                <div className="p-4 bg-purple-950/30 border border-purple-900/50 rounded-xl space-y-2">
                  <h4 className="font-bold text-purple-200 text-xs flex items-center gap-2 font-mono">
                    <Zap className="w-4 h-4 text-purple-400" />
                    Canonical Concept Lock Behavior
                  </h4>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    When target resolves to a canonical concept with <code className="text-purple-300 font-mono">knowledge &gt;= 0.85</code> and <code className="text-purple-300 font-mono">canonical &gt;= 0.60</code>, physical field-name mismatch is automatically removed from active signals to prevent lexical dilution of strong business concept locks.
                  </p>
                </div>

                {/* Reciprocal Rank Fusion (RRF) Hybrid Search Diagnostics & Interpretation */}
                <div className="p-4 bg-emerald-950/30 border border-emerald-800/50 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-emerald-300 text-xs flex items-center gap-2 font-mono">
                      <Sparkles className="w-4 h-4 text-emerald-400" />
                      RRF (Reciprocal Rank Fusion) Hybrid Search Consensus
                    </h4>
                    <span className="px-2 py-0.5 text-[9px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded">
                      Industry Standard (k=60)
                    </span>
                  </div>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    Semantra employs <strong>Reciprocal Rank Fusion (RRF)</strong> to combine results from two independent search engines: <em>Lexical exact-match (BM25/Fuzzy)</em> and <em>Semantic conceptual similarity (Vector/Synonym embeddings)</em>. This provides mathematical explainability and guarantees candidates are vetted against false hallucinations.
                  </p>

                  <div className="p-3 bg-slate-950 rounded-lg border border-slate-800 space-y-2 font-mono text-[11px]">
                    <div className="text-slate-400">
                      <strong>Mathematical Formula:</strong>
                    </div>
                    <div className="text-emerald-400 pl-2">
                      RRF_Score = 1 / (60 + Rank<sub>Lexical</sub>) + 1 / (60 + Rank<sub>Semantic</sub>)
                    </div>
                  </div>

                  <div className="space-y-2 pt-1">
                    <span className="text-[11px] font-bold text-slate-200 font-mono uppercase tracking-wider block">
                      Score Range & Interpretation Matrix:
                    </span>
                    <div className="overflow-x-auto border border-slate-800 rounded-lg bg-slate-950/80">
                      <table className="w-full text-left text-[11px] font-sans">
                        <thead>
                          <tr className="bg-slate-900 text-slate-400 font-mono text-[10px] uppercase border-b border-slate-800">
                            <th className="p-2">RRF Range</th>
                            <th className="p-2">Consensus Level</th>
                            <th className="p-2">Underlying Meaning</th>
                            <th className="p-2">Status Action</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-800/60 font-mono text-[11px]">
                          <tr className="text-emerald-300">
                            <td className="p-2 font-bold">0.03000 – 0.03279</td>
                            <td className="p-2 font-sans font-bold">🟢 Perfect Consensus (Gold Standard)</td>
                            <td className="p-2 font-sans text-slate-300">Both Lexical & Semantic ranked #1 (Max theoretical: 0.03279).</td>
                            <td className="p-2 font-bold text-emerald-400">Auto-Accepted</td>
                          </tr>
                          <tr className="text-teal-300">
                            <td className="p-2 font-bold">0.02000 – 0.02999</td>
                            <td className="p-2 font-sans font-bold">🔵 High Alignment</td>
                            <td className="p-2 font-sans text-slate-300">Top-1 in one engine, top 10–15 in the other (e.g. acronyms).</td>
                            <td className="p-2 font-sans text-slate-300">Recommended Accept</td>
                          </tr>
                          <tr className="text-amber-300">
                            <td className="p-2 font-bold">0.01000 – 0.01999</td>
                            <td className="p-2 font-sans font-bold">🟡 Moderate / Partial</td>
                            <td className="p-2 font-sans text-slate-300">Weaker ranking across one or both engines.</td>
                            <td className="p-2 font-bold text-amber-400">Needs Review</td>
                          </tr>
                          <tr className="text-rose-400">
                            <td className="p-2 font-bold">&lt; 0.01000</td>
                            <td className="p-2 font-sans font-bold">🔴 Low / Disjoint</td>
                            <td className="p-2 font-sans text-slate-300">Low mutual rank across both engines.</td>
                            <td className="p-2 font-bold text-rose-400">Review / Override</td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>

                {/* Confidence Labels & Auto-Accept */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h5 className="font-bold text-slate-200 text-xs font-mono uppercase tracking-wider text-emerald-400">
                      Confidence Labels
                    </h5>
                    <ul className="space-y-1.5 text-[11px] font-mono">
                      <li className="flex items-center justify-between text-emerald-400">
                        <span>HIGH CONFIDENCE:</span>
                        <span className="font-bold">&ge; 0.85 (SAP: 0.82)</span>
                      </li>
                      <li className="flex items-center justify-between text-amber-400">
                        <span>MEDIUM CONFIDENCE:</span>
                        <span className="font-bold">&ge; 0.65 (SAP: 0.58)</span>
                      </li>
                      <li className="flex items-center justify-between text-rose-400">
                        <span>LOW CONFIDENCE:</span>
                        <span className="font-bold">&lt; 0.65</span>
                      </li>
                    </ul>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h5 className="font-bold text-slate-200 text-xs font-mono uppercase tracking-wider text-emerald-400">
                      Auto-Accept Thresholds
                    </h5>
                    <p className="text-[11px] text-slate-400 font-sans">
                      Candidates with score <strong className="text-slate-200 font-mono">&ge; 0.85</strong> (0.82 for SAP PIR) default to status <span className="text-emerald-400 font-mono font-bold">accepted</span>. Candidates below require <span className="text-amber-400 font-mono font-bold">needs_review</span>.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 2: CANONICAL, KNOWLEDGE & OVERLAY MENTAL MODEL */}
            {activeSection === 'mental_model' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <GitBranch className="w-5 h-5 text-emerald-400" />
                      11. Canonical, Knowledge, Overlay & Runtime Mental Model
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded">
                      src/components/AdminView.tsx • server/mcpGateway.ts
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    Theoretical foundations of knowledge organization and decision-making: from stable canonical business terms to operational runtime layers.
                  </p>
                </div>

                {/* 4 Layer Mental Model */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Database className="w-4 h-4 text-emerald-400" />
                    The Four Core Layers (Mental Model)
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-4 bg-slate-950 border border-emerald-500/30 rounded-xl space-y-2 relative overflow-hidden">
                      <div className="flex items-center justify-between font-mono font-bold text-emerald-400">
                        <span className="flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                          Canonical Glossary
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-300 rounded border border-emerald-500/40">Highest Authority</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Stable business language:</strong> Defines what the "correct" business concept is (e.g. <code className="text-emerald-300 font-mono">Customer_Tax_ID</code>, <code className="text-emerald-300 font-mono">Payment_Terms</code>). Represents the ultimate semantic source of truth within the system.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-950 border border-cyan-500/30 rounded-xl space-y-2">
                      <div className="flex items-center justify-between font-mono font-bold text-cyan-400">
                        <span className="flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4 text-cyan-400" />
                          Knowledge Concepts
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-cyan-500/20 text-cyan-300 rounded border border-cyan-500/40">Operational Translation</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>System-level operational translation:</strong> How a canonical concept manifests across real vendor and legacy systems (e.g. SAP <code className="text-cyan-300 font-mono">KUNNR</code>, Oracle <code className="text-cyan-300 font-mono">CUST_ACCT_NUM</code>, Salesforce <code className="text-cyan-300 font-mono">AccountId</code>).
                      </p>
                    </div>

                    <div className="p-4 bg-slate-950 border border-purple-500/30 rounded-xl space-y-2">
                      <div className="flex items-center justify-between font-mono font-bold text-purple-400">
                        <span className="flex items-center gap-1.5">
                          <Zap className="w-4 h-4 text-purple-400" />
                          Active Overlay
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-purple-500/20 text-purple-300 rounded border border-purple-500/40">Fast Patch</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Controlled additions without database revisions:</strong> Quickly add local aliases and context for specific rollouts or projects. Takes highest precedence over base entries in the runtime.
                      </p>
                    </div>

                    <div className="p-4 bg-slate-950 border border-indigo-500/30 rounded-xl space-y-2">
                      <div className="flex items-center justify-between font-mono font-bold text-indigo-400">
                        <span className="flex items-center gap-1.5">
                          <RefreshCw className="w-4 h-4 text-indigo-400" />
                          Runtime View
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-indigo-500/20 text-indigo-300 rounded border border-indigo-500/40">Effective State</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Active real-time composition:</strong> The "effective state" that the mapping engine actually uses during recommendations. Not a separate source of truth, but the composite sum of active rules.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Semantic Hierarchy & Authority */}
                <div className="p-4 bg-slate-950/90 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2 text-emerald-400">
                    <Scale className="w-4 h-4 text-emerald-400" />
                    Authority Hierarchy (Precedence Order)
                  </h4>
                  <div className="flex flex-col md:flex-row items-center justify-between gap-2 p-3 bg-slate-900 border border-slate-800 rounded-lg text-xs font-mono text-center">
                    <div className="px-3 py-2 bg-emerald-500/10 border border-emerald-500/30 text-emerald-300 rounded-lg w-full md:w-auto font-bold">
                      Canonical Glossary <br/><span className="text-[10px] text-slate-400 font-normal">Highest Semantic Authority</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 shrink-0 hidden md:block" />
                    <div className="px-3 py-2 bg-cyan-500/10 border border-cyan-500/30 text-cyan-300 rounded-lg w-full md:w-auto font-bold">
                      Knowledge Concepts <br/><span className="text-[10px] text-slate-400 font-normal">System / Vendor Translation</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 shrink-0 hidden md:block" />
                    <div className="px-3 py-2 bg-purple-500/10 border border-purple-500/30 text-purple-300 rounded-lg w-full md:w-auto font-bold">
                      Active Overlay <br/><span className="text-[10px] text-slate-400 font-normal">Runtime Override Precedence</span>
                    </div>
                    <ArrowRight className="w-4 h-4 text-slate-500 shrink-0 hidden md:block" />
                    <div className="px-3 py-2 bg-indigo-500/10 border border-indigo-500/30 text-indigo-300 rounded-lg w-full md:w-auto font-bold">
                      Runtime State <br/><span className="text-[10px] text-slate-400 font-normal">Effective Engine Input</span>
                    </div>
                  </div>
                </div>

                {/* How Engine Uses Layers Across Phases */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-400" />
                    How and When Each Layer Influences Recommendations
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-emerald-400 block font-mono">1. Candidate Phase</span>
                      <p className="text-slate-400 text-[11px]">
                        Candidate generation based on physical field names, semantics, data types, value patterns, statistics + knowledge and canonical signals.
                      </p>
                    </div>
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-cyan-400 block font-mono">2. Ranking Phase</span>
                      <p className="text-slate-400 text-[11px]">
                        Knowledge and canonical signals enter as weighted inputs into the final confidence score based on the active scoring profile.
                      </p>
                    </div>
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-indigo-400 block font-mono">3. Explainability Phase</span>
                      <p className="text-slate-400 text-[11px]">
                        Explanations explicitly state whether a match originated from a direct canonical concept lock or a system knowledge alias.
                      </p>
                    </div>
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-purple-400 block font-mono">4. Canonical-Only Mode</span>
                      <p className="text-slate-400 text-[11px]">
                        When the target schema is virtual, canonical signals carry even higher weight to guarantee semantic coherence.
                      </p>
                    </div>
                  </div>
                </div>

                {/* 5 Recommendation Cases */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Code className="w-4 h-4 text-emerald-400" />
                    Typical Recommendation Flow Scenarios (5 Cases)
                  </h4>
                  <div className="space-y-2 text-xs font-sans">
                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-start gap-3">
                      <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/20 text-emerald-400 rounded shrink-0 font-bold">CASE 1</span>
                      <div>
                        <strong className="text-white block font-mono">Direct Canonical Match</strong>
                        <p className="text-slate-400 text-[11px]">Source column and target align directly to the same canonical concept. High score, eligible for auto-accept.</p>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-start gap-3">
                      <span className="px-2 py-0.5 text-[10px] font-mono bg-cyan-500/20 text-cyan-400 rounded shrink-0 font-bold">CASE 2</span>
                      <div>
                        <strong className="text-white block font-mono">Knowledge Alias Match</strong>
                        <p className="text-slate-400 text-[11px]">Candidate identified via a system-specific alias from the source domain (e.g. SAP <code className="text-cyan-300 font-mono">KUNNR</code> or <code className="text-cyan-300 font-mono">MATNR</code>).</p>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-start gap-3">
                      <span className="px-2 py-0.5 text-[10px] font-mono bg-purple-500/20 text-purple-400 rounded shrink-0 font-bold">CASE 3</span>
                      <div>
                        <strong className="text-white block font-mono">Overlay-Assisted Match</strong>
                        <p className="text-slate-400 text-[11px]">Match achieved after adding an overlay alias that bridges a specific domain gap without database revision.</p>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-start gap-3">
                      <span className="px-2 py-0.5 text-[10px] font-mono bg-amber-500/20 text-amber-400 rounded shrink-0 font-bold">CASE 4</span>
                      <div>
                        <strong className="text-white block font-mono">No Canonical Trace (Canonical Gap)</strong>
                        <p className="text-slate-400 text-[11px]">Flagged as <code className="text-amber-300 font-mono">needs_review</code>, triggering a suggestion to register a new concept or alias in the catalog.</p>
                      </div>
                    </div>

                    <div className="p-3 bg-slate-950 border border-slate-800 rounded-lg flex items-start gap-3">
                      <span className="px-2 py-0.5 text-[10px] font-mono bg-rose-500/20 text-rose-400 rounded shrink-0 font-bold">CASE 5</span>
                      <div>
                        <strong className="text-white block font-mono">Close Competing Candidates (Arbitration)</strong>
                        <p className="text-slate-400 text-[11px]">Requires analyst decision. Bounded LLM arbitration or manual review prevents risky auto-accept.</p>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Lifecycle & Promotion Workflow */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2 text-emerald-400">
                    <GitPullRequest className="w-4 h-4 text-emerald-400" />
                    Knowledge Lifecycle & Stewardship Promotion Flow
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-2 text-center font-mono text-[11px]">
                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                      <span className="text-purple-400 font-bold block mb-0.5">1. Active Overlay</span>
                      <span className="text-[10px] text-slate-400">New alias/signal enters as a rapid local patch</span>
                    </div>
                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                      <span className="text-amber-400 font-bold block mb-0.5">2. Stewardship</span>
                      <span className="text-[10px] text-slate-400">Analyst validates and reviews (approve / reject)</span>
                    </div>
                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                      <span className="text-emerald-400 font-bold block mb-0.5">3. Catalog Promotion</span>
                      <span className="text-[10px] text-slate-400">Durable promotion into Canonical / Knowledge</span>
                    </div>
                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                      <span className="text-indigo-400 font-bold block mb-0.5">4. Runtime Refresh</span>
                      <span className="text-[10px] text-slate-400">New signal immediately influences subsequent workspaces</span>
                    </div>
                  </div>
                </div>

                {/* Quick Decision Playbook */}
                <div className="p-4 bg-emerald-950/20 border border-emerald-900/40 rounded-xl space-y-2">
                  <h4 className="font-bold text-emerald-300 text-xs font-mono uppercase tracking-wider flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Quick Decision Playbook for Users & Analysts
                  </h4>
                  <ul className="space-y-1.5 text-[11px] text-slate-300">
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold font-mono shrink-0">•</span>
                      <span>If the issue affects a single specific system or client rollout: use an <strong>Active Overlay</strong>.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold font-mono shrink-0">•</span>
                      <span>If the term is enterprise-wide, universal, and permanent: register it in the <strong>Canonical Glossary</strong>.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold font-mono shrink-0">•</span>
                      <span>If it is a vendor-specific mapping, technical field name, or legacy synonym: use <strong>Knowledge Concepts</strong>.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <span className="text-emerald-400 font-bold font-mono shrink-0">•</span>
                      <span>If a UI recommendation appears counter-intuitive: <strong>first inspect the Runtime / Active Overlay</strong> before tuning scoring profile weights.</span>
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {/* SECTION 3: OVERVIEW */}
            {activeSection === 'overview' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <BookOpen className="w-5 h-5 text-emerald-400" />
                      1. Semantra v2.0 Overview &amp; Quick Start
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded">
                      server/createApp.ts • api/mcp.ts
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">Authoritative guide to Semantra v2.0 — shared Express backend for AI Studio and Vercel, with role-based access and Governed MCP.</p>
                </div>

                <div className="p-4 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
                  <h4 className="text-xs font-bold text-emerald-300 uppercase font-mono tracking-wider">Left Sidebar Navigation (12 Screens)</h4>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    <strong>Core Workbench (6):</strong> <code className="font-mono text-emerald-300">Workspace</code>, <code className="font-mono text-emerald-300">Catalog</code>, <code className="font-mono text-emerald-300">Benchmarks</code>, <code className="font-mono text-emerald-300">Governance</code>, <code className="font-mono text-emerald-300">MCP Gateway</code>, <code className="font-mono text-emerald-300">AI &amp; System Settings</code>.<br />
                    <strong>Architecture Studios (6):</strong> <code className="font-mono text-indigo-300">HITL Execution Console</code>, <code className="font-mono text-indigo-300">Schema Drift Studio</code>, <code className="font-mono text-indigo-300">Type Coercion Studio</code>, <code className="font-mono text-indigo-300">Entity Resolution</code>, <code className="font-mono text-indigo-300">Transactional Outbox</code>, <code className="font-mono text-indigo-300">Multi-Protocol Studio</code>.
                  </p>
                </div>

                {/* Core Architecture Principles */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h5 className="font-bold text-slate-100 text-xs flex items-center gap-2 font-mono">
                      <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                      Deterministic-First Design
                    </h5>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Exact field names, token overlap, catalog rules, and metadata type compatibility always take priority over probabilistic predictions. Statistical models enhance accuracy without overriding verified rules.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h5 className="font-bold text-slate-100 text-xs flex items-center gap-2 font-mono">
                      <Sparkles className="w-4 h-4 text-indigo-400" />
                      Bounded &amp; Inspectable AI
                    </h5>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Gemini 4 Hydrogen and Anthropic Claude operate strictly through server-side proxies with PII masking, circuit-breaker fallback, and closed candidate prompts.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h5 className="font-bold text-slate-100 text-xs flex items-center gap-2 font-mono">
                      <ShieldCheck className="w-4 h-4 text-cyan-400" />
                      Server-Enforced RBAC &amp; MCP
                    </h5>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      App login (<code className="text-cyan-300 font-mono text-[10px]">X-Semantra-Auth</code>) and MCP sessions (<code className="text-cyan-300 font-mono text-[10px]">Authorization: Bearer</code>) are enforced in <code className="text-cyan-300 font-mono text-[10px]">server/createApp.ts</code>, <code className="text-cyan-300 font-mono text-[10px]">server/auth.ts</code>, and <code className="text-cyan-300 font-mono text-[10px]">server/mcpGateway.ts</code>.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h5 className="font-bold text-slate-100 text-xs flex items-center gap-2 font-mono">
                      <GitBranch className="w-4 h-4 text-purple-400" />
                      Overlay-First Governance
                    </h5>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Analyst corrections enter as non-destructive overlays before undergoing stewardship review and promotion to the canonical baseline.
                    </p>
                  </div>
                </div>

                {/* Key Express Backend & React UI Modules */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Terminal className="w-4 h-4 text-emerald-400" />
                    Active Backend &amp; Deployment Modules (AI Studio + Vercel)
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-2 text-xs font-mono">
                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                      <span className="text-emerald-400 font-bold block">server/createApp.ts</span>
                      <span className="text-[10px] text-slate-400 font-sans">Shared Express API (auth, AI proxy, PII masking, circuit breaker, knowledge mirror, MCP routes, /api/health).</span>
                    </div>

                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                      <span className="text-cyan-400 font-bold block">server.ts &amp; api/mcp.ts</span>
                      <span className="text-[10px] text-slate-400 font-sans">Thin entry points for AI Studio/local Vite server and Vercel serverless deployment via vercel.json rewrites.</span>
                    </div>

                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                      <span className="text-indigo-400 font-bold block">server/auth.ts &amp; server/mcpGateway.ts</span>
                      <span className="text-[10px] text-slate-400 font-sans">scrypt auth, HMAC session tokens, 4 app roles, role visibility matrix, and Streamable HTTP JSON-RPC 2.0 /mcp gateway.</span>
                    </div>

                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg">
                      <span className="text-purple-400 font-bold block">localStorage + In-Memory Server</span>
                      <span className="text-[10px] text-slate-400 font-sans">Workspace state persists in localStorage; runtime users/audit live in server memory (use env vars or hosted DB for persistence on Vercel).</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* NEW SECTION 2: AUTHENTICATION, ROLES & ACCESS CONTROL */}
            {activeSection === 'auth_rbac' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Lock className="w-5 h-5 text-emerald-400" />
                      2. Authentication, Roles &amp; Access Control (RBAC)
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded">
                      server/auth.ts • Governance → Users &amp; Roles
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    Server-enforced username/password sign-in, 4 application roles, customizable screen visibility, and role-bound MCP personas.
                  </p>
                </div>

                <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/60">
                  <table className="w-full text-left border-collapse text-[11px]">
                    <thead>
                      <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 font-mono text-[10px] uppercase">
                        <th className="p-2.5">App Role</th>
                        <th className="p-2.5">Default Visible Screens</th>
                        <th className="p-2.5">Allowed MCP Personas</th>
                        <th className="p-2.5">Special Rights</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-800/60">
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-emerald-400">admin</td>
                        <td className="p-2.5 text-slate-300">All 12 screens (Core + Studios)</td>
                        <td className="p-2.5 font-mono text-emerald-300">finance_manager, analyst, restricted_user</td>
                        <td className="p-2.5 text-slate-300">Users &amp; Roles, Policy Matrix, Role Preview, Circuit Breaker reset/trip</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-cyan-400">steward</td>
                        <td className="p-2.5 text-slate-300">Workspace, Catalog, Benchmarks, Governance, MCP, HITL</td>
                        <td className="p-2.5 font-mono text-cyan-300">finance_manager, analyst, restricted_user</td>
                        <td className="p-2.5 text-slate-300">No Users &amp; Roles tab, no AI &amp; System Settings</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-indigo-400">analyst</td>
                        <td className="p-2.5 text-slate-300">Workspace, Catalog, Benchmarks, MCP, HITL</td>
                        <td className="p-2.5 font-mono text-amber-300">analyst, restricted_user (403 on finance_manager)</td>
                        <td className="p-2.5 text-slate-300">Standard mapping &amp; review actions</td>
                      </tr>
                      <tr>
                        <td className="p-2.5 font-mono font-bold text-slate-400">viewer</td>
                        <td className="p-2.5 text-slate-300">Workspace, Catalog, MCP Gateway</td>
                        <td className="p-2.5 font-mono text-rose-300">restricted_user only (403 on others)</td>
                        <td className="p-2.5 text-slate-300">Read-Only badge in top bar</td>
                      </tr>
                    </tbody>
                  </table>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h4 className="font-mono font-bold text-emerald-300 uppercase text-[11px]">Dual-Header Security Design</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      App authentication uses <code className="font-mono text-emerald-300">X-Semantra-Auth: Bearer &lt;token&gt;</code> stored strictly in React memory (never <code className="font-mono">localStorage</code>). External MCP clients keep using <code className="font-mono text-cyan-300">Authorization: Bearer &lt;smcp-token&gt;</code> with zero collision. Passwords are hashed via <code className="font-mono">scrypt</code> + random salt and checked with <code className="font-mono">timingSafeEqual</code>.
                    </p>
                  </div>
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h4 className="font-mono font-bold text-amber-300 uppercase text-[11px]">Persistent Accounts (Secrets / Env Vars)</h4>
                    <p className="text-[11px] text-slate-400 leading-relaxed">
                      If no env credentials are set, the first visit shows a one-time Admin Setup form that locks once claimed. Users added in <strong>Governance → Users &amp; Roles</strong> live in server memory. For permanent accounts on AI Studio &amp; Vercel, define <code className="font-mono text-amber-300">SEMANTRA_ADMIN_PASSWORD</code> (min 8 chars) and <code className="font-mono text-amber-300">SEMANTRA_DEMO_USERS</code> (JSON array).
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* NEW SECTION 5: GOVERNED MCP GATEWAY */}
            {activeSection === 'mcp_gateway' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Terminal className="w-5 h-5 text-cyan-400" />
                      5. Governed MCP Gateway (/mcp)
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-cyan-500/10 text-cyan-400 border border-cyan-500/30 rounded">
                      Streamable HTTP • JSON-RPC 2.0
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    Exposes only approved Semantra mappings and governed ERP/EPM KPIs to external AI clients with server-verified RBAC and row/column masking.
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h4 className="font-mono font-bold text-cyan-300 text-[11px] uppercase">Supported JSON-RPC Methods</h4>
                    <ul className="space-y-1 text-[11px] text-slate-300 font-mono">
                      <li>• initialize / ping / notifications/initialized</li>
                      <li>• tools/list (filtered by verified MCP persona)</li>
                      <li>• tools/call (ignores spoofed role / raw SQL args)</li>
                      <li>• resources/list &amp; resources/read</li>
                    </ul>
                  </div>
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h4 className="font-mono font-bold text-emerald-300 text-[11px] uppercase">Studio Capabilities</h4>
                    <ul className="space-y-1 text-[11px] text-slate-300">
                      <li>• <strong>Sync Approved Only:</strong> excludes unapproved workspace drafts.</li>
                      <li>• <strong>YAML Export:</strong> download or preview <code className="font-mono text-emerald-300">semantic_catalog.yaml</code>.</li>
                      <li>• <strong>Eval &amp; Red-Team:</strong> deterministic RBAC &amp; prompt-spoof checks.</li>
                      <li>• <strong>Compare Eval:</strong> live Gemini vs. Anthropic tool-routing benchmark.</li>
                    </ul>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 4: PIPELINE */}
            {activeSection === 'pipeline' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Layers className="w-5 h-5 text-emerald-400" />
                      3. Workspace Mapping Pipeline & Integration Modes
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded">
                      End-to-End Workflow
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    Semantra provides two dedicated workspace operating modes for different integration patterns: Tabular/Database Datasets (Mode 1) and Middleware API Contracts (Mode 2).
                  </p>
                </div>

                {/* Workspace Modes Overview Card */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-emerald-400 font-mono uppercase tracking-wider flex items-center gap-1.5">
                        <Layers className="w-4 h-4 text-emerald-400" />
                        Mode 1: Standard Integration
                      </span>
                      <span className="px-1.5 py-0.5 text-[9px] font-mono bg-emerald-500/20 text-emerald-300 rounded">Tabular &amp; DB Schemas</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Designed for tabular datasets, data warehouses, and system database tables (e.g. SAP KNA1, MARC, LFA1, custom CSV/SQL tables). Follows a 5-step structured pipeline for ingestion, interactive candidate review, governance stewardship, executable code generation, and BA specification reporting.
                    </p>
                  </div>

                  <div className="p-4 bg-indigo-950/40 border border-indigo-800/60 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-bold text-indigo-300 font-mono uppercase tracking-wider flex items-center gap-1.5">
                        <Network className="w-4 h-4 text-indigo-400" />
                        Mode 2: Contract Reverse Engineering
                      </span>
                      <span className="px-1.5 py-0.5 text-[9px] font-mono bg-indigo-500/20 text-indigo-300 rounded">API &amp; Middleware Payloads</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Purpose-built for reverse engineering raw middleware payloads (JSON/XML), REST API schemas, and legacy message definitions into canonical integration contracts. Automatically flattens nested structures, matches candidates against canonical glossaries, synthesizes canonical JSON Schema contracts, and generates Python/TypeScript payload transformation code.
                    </p>
                  </div>
                </div>

                {/* Mode 1 ⇄ Mode 2 Bridge Banner */}
                <div className="p-3 bg-gradient-to-r from-emerald-950/40 via-slate-900 to-indigo-950/40 border border-slate-800 rounded-xl flex items-center justify-between gap-3 text-xs">
                  <div className="flex items-center gap-2 text-slate-300">
                    <ArrowLeftRight className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span>
                      <strong className="text-white font-mono">Closed-Loop Integration:</strong> Deconstruct legacy contracts &amp; Talend ETL jobs in Mode 2, then bridge them directly into Mode 1 with 1-click for Trust Review, Golden Master benchmarking, and production dbt/PySpark generation.
                    </span>
                  </div>
                  <span className="shrink-0 px-2 py-0.5 text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded">
                    Unified Cycle
                  </span>
                </div>

                <div className="border-t border-slate-800 pt-4">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono mb-3 text-emerald-400 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-400" />
                    Mode 1: Standard Pipeline (Steps 1–5)
                  </h4>
                </div>

                <div className="space-y-3">
                  {/* STEP 1 */}
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded text-[10px]">STEP 1</span>
                        <span>Ingest Setup & Schema Analysis</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">Source Selection</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Select or upload a raw source dataset (e.g. SAP Customer Sales Area, Material Master, Supplier Master, or custom CSV/JSON files). Semantra parses the metadata schema, samples column value distributions, and triggers the multi-signal heuristic engine across all fields automatically.
                    </p>
                  </div>

                  {/* STEP 2 */}
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-cyan-500/20 text-cyan-400 border border-cyan-500/30 rounded text-[10px]">STEP 2</span>
                        <span>Trust Review & Candidate Inspection</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">Interactive Review</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Inspect generated field candidates filtered by confidence bands: High (<code className="text-emerald-400 font-mono">&gt;= 0.85</code>), Medium (<code className="text-amber-400 font-mono">0.60–0.84</code>), Low (<code className="text-rose-400 font-mono">&lt; 0.60</code>). Drill down into exact signal score breakdowns (Exact, Token, Catalog, LLM, Semantic), invoke bounded LLM enrichment on ambiguous fields, and override candidate choices.
                    </p>
                  </div>

                  {/* STEP 3 */}
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-purple-500/20 text-purple-400 border border-purple-500/30 rounded text-[10px]">STEP 3</span>
                        <span>Active Decisions & Stewardship</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">Governance Gate</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Review human analyst decisions, approve or reject overlay promotion proposals, and register new aliases or canonical concepts for unmapped fields (Canonical Gap management). All accepted stewardship proposals immediately update the runtime active overlay.
                    </p>
                  </div>

                  {/* STEP 4 */}
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-400 border border-indigo-500/30 rounded text-[10px]">STEP 4</span>
                        <span>Code Output & Transformation Engine</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">Artifact Generation</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Export production-grade executable code tailored for enterprise data engineering stacks: PySpark DataFrames, SQL DDL/SELECT transformations, dbt models, or Python Pandas scripts. Code includes embedded type casting, value mapping, data quality assertions, and unit test sets.
                    </p>
                  </div>

                  {/* STEP 5 */}
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 rounded text-[10px]">STEP 5</span>
                        <span>BA Specification & Audit Report</span>
                      </div>
                      <span className="text-[10px] font-mono text-slate-500">Documentation</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Generate comprehensive Business Analyst mapping specification sheets, export searchable data dictionaries, view schema coverage metrics (mapped vs. unmapped percentage), and review full governance audit trails for executive sign-off.
                    </p>
                  </div>
                </div>

                {/* MODE 2 STEPS */}
                <div className="border-t border-slate-800 pt-6 mt-6">
                  <h4 className="text-xs font-bold text-slate-200 uppercase tracking-wider font-mono mb-3 text-indigo-400 flex items-center gap-2">
                    <Network className="w-4 h-4 text-indigo-400" />
                    Mode 2: Contract Reverse Engineering Pipeline (Steps 1–7)
                  </h4>
                </div>

                <div className="space-y-3">
                  {/* MODE 2 - STEP 1 */}
                  <div className="p-4 bg-slate-950 border border-indigo-900/40 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded text-[10px]">STEP 1</span>
                        <span>Contract Ingest &amp; Health Audit</span>
                      </div>
                      <span className="text-[10px] font-mono text-indigo-400">Syntax &amp; Health Score</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Paste or upload raw integration contract JSON/XML for ANY enterprise systems (e.g. SAP S/4HANA &harr; Salesforce CRM, SAP Logistics &harr; ServiceNow ITAM, Workday HR &harr; TimeClock, or Talend tMap XML presets). Automatically executes a multi-point structural health audit checking for missing entity trees, unconfigured OData/WSDL endpoint URLs, disabled sync entities with active URLs, and target attribute collisions, with 1-click automated syntax repairs.
                    </p>
                  </div>

                  {/* MODE 2 - STEP 2 */}
                  <div className="p-4 bg-slate-950 border border-indigo-900/40 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded text-[10px]">STEP 2</span>
                        <span>Payload Deconstruction &amp; Entity Matching</span>
                      </div>
                      <span className="text-[10px] font-mono text-indigo-400">Entity Breakdown &amp; Bridge</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Flattens complex nested API structures into explicit source-to-target entity pairs (e.g. SAP <code className="text-indigo-300 font-mono">customer_master</code> &harr; Salesforce <code className="text-indigo-300 font-mono">Account</code>, SAP <code className="text-indigo-300 font-mono">plant_material</code> &harr; ServiceNow <code className="text-indigo-300 font-mono">alm_hardware</code>, or Workday <code className="text-indigo-300 font-mono">worker</code> &harr; TimeClock <code className="text-indigo-300 font-mono">employee</code>). Enables interactive toggling of entity sync states, field-level inspection, search filtering, and endpoint verification. Features the <strong>&quot;Transfer to Mode 1&quot; bridge</strong> to inject all deconstructed entity pairs directly into the Mode 1 Trust Review pipeline with one click.
                    </p>
                  </div>

                  {/* MODE 2 - STEP 3 */}
                  <div className="p-4 bg-slate-950 border border-indigo-900/40 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded text-[10px]">STEP 3</span>
                        <span>Smart Graph &amp; Referential Integrity Analysis</span>
                      </div>
                      <span className="text-[10px] font-mono text-indigo-400">FK &amp; Cardinality Discovery</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Constructs an interactive topological foreign-key graph connecting source and target entity trees. Automatically deduces relation cardinalities (<code className="text-indigo-300 font-mono">1:1</code>, <code className="text-indigo-300 font-mono">1:N</code>, <code className="text-indigo-300 font-mono">N:1</code>) and delete actions (<code className="text-indigo-300 font-mono">CASCADE</code> vs <code className="text-indigo-300 font-mono">RESTRICT</code>). Allows integration architects to add custom virtual joins and verify parent-child sync ordering.
                    </p>
                  </div>

                  {/* MODE 2 - STEP 4 */}
                  <div className="p-4 bg-slate-950 border border-indigo-900/40 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded text-[10px]">STEP 4</span>
                        <span>Contract Quality Assertions &amp; Invariants Sync</span>
                      </div>
                      <span className="text-[10px] font-mono text-indigo-400">Invariants &amp; Test Suite</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Extracts and enforces critical enterprise constraints (Primary Keys, NOT NULL checks, non-negative amounts, ISO currency sets, and PII masking rules). Synchronizes these rules directly into Semantra's executable Test Sets and Great Expectations / dbt test invariants.
                    </p>
                  </div>

                  {/* MODE 2 - STEP 5 */}
                  <div className="p-4 bg-slate-950 border border-indigo-900/40 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded text-[10px]">STEP 5</span>
                        <span>Canonical Model Synthesis &amp; Catalog Promotion</span>
                      </div>
                      <span className="text-[10px] font-mono text-indigo-400">Domain Models &amp; Stewardship</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Synthesizes vendor-agnostic Canonical Integration Models (e.g., <code className="text-indigo-300 font-mono">Canonical_Worker</code>, <code className="text-indigo-300 font-mono">Canonical_JobProfile</code>, <code className="text-indigo-300 font-mono">Canonical_CustomerMaster</code>) with JSON Schema specifications and high confidence scoring (&gt; 90%). Features direct <strong>&quot;Promote to Catalog&quot;</strong> integration: with one click, proposed models are promoted into the organization's central Canonical Catalog with populated domain attributes and aliases.
                    </p>
                  </div>

                  {/* MODE 2 - STEP 6 */}
                  <div className="p-4 bg-slate-950 border border-indigo-900/40 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded text-[10px]">STEP 6</span>
                        <span>Refined Contract &amp; Multi-Target Code Export</span>
                      </div>
                      <span className="text-[10px] font-mono text-indigo-400">Artifact Generation</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Generates cleaned, auto-repaired integration contract JSON/YAML payloads alongside executable SQL DDL, PySpark, Python, and TypeScript payload transformation code for enterprise ESB/middleware integration (MuleSoft, Boomi, Apache Camel, or custom API gateways).
                    </p>
                  </div>

                  {/* MODE 2 - STEP 7 */}
                  <div className="p-4 bg-slate-950 border border-indigo-900/40 rounded-xl space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2 font-bold text-white text-xs font-mono">
                        <span className="px-2 py-0.5 bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded text-[10px]">STEP 7</span>
                        <span>Visual Architecture &amp; Executive BA Reports</span>
                      </div>
                      <span className="text-[10px] font-mono text-indigo-400">Architecture &amp; Docs</span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      Renders an interactive topological architecture diagram of source endpoints, enterprise middleware, and target systems. Compiles and exports comprehensive Business Analyst (BA) reports in standalone PDF format (with automated print fallback) containing health matrices, entity sync tables, and regulatory compliance readiness.
                    </p>
                  </div>
                </div>

                {/* CLOSED-LOOP SYSTEM ARCHITECTURE CALLOUT */}
                <div className="p-5 bg-gradient-to-br from-indigo-950/60 via-slate-950 to-emerald-950/40 border border-indigo-500/40 rounded-2xl space-y-4 shadow-lg">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div className="flex items-center gap-2">
                      <div className="p-1.5 bg-indigo-500/20 border border-indigo-500/40 rounded-lg text-indigo-300">
                        <RefreshCw className="w-5 h-5" />
                      </div>
                      <div>
                        <h4 className="text-sm font-bold text-white font-mono flex items-center gap-2">
                          <span>Closed-Loop Feedback System: Mode 2 ⇄ Mode 1 ⇄ Catalog</span>
                          <span className="px-2 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded">Unified Cycle</span>
                        </h4>
                        <p className="text-[11px] text-slate-400 font-sans">
                          Mode 1 and Mode 2 are not isolated silos — they form a continuous, bi-directional enterprise feedback loop.
                        </p>
                      </div>
                    </div>
                    <span className="text-xs font-mono text-indigo-300 bg-indigo-900/40 px-2.5 py-1 rounded-md border border-indigo-700/50">
                      Cold-Start Accelerated
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1">
                    {/* Loop Pillar 1 */}
                    <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-indigo-300 font-mono">
                        <span className="w-5 h-5 rounded-full bg-indigo-500/20 text-indigo-300 flex items-center justify-center text-[10px]">1</span>
                        <span>Reverse-Engineered Bridge</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Deconstructed entity mappings from raw contracts or Talend tMap XML flow directly into Mode 1 Trust Review via <strong>&quot;Transfer to Mode 1&quot;</strong>. Analysts bypass weeks of manual field re-entry.
                      </p>
                    </div>

                    {/* Loop Pillar 2 */}
                    <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-emerald-300 font-mono">
                        <span className="w-5 h-5 rounded-full bg-emerald-500/20 text-emerald-300 flex items-center justify-center text-[10px]">2</span>
                        <span>Stewardship Catalog Growth</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Synthesized canonical models from Mode 2 are promoted directly into the organization's <strong>Canonical Catalog</strong> via <strong>&quot;Promote to Catalog&quot;</strong>, enriching the corporate semantic dictionary for all future jobs.
                      </p>
                    </div>

                    {/* Loop Pillar 3 */}
                    <div className="p-3 bg-slate-900/90 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-xs font-bold text-cyan-300 font-mono">
                        <span className="w-5 h-5 rounded-full bg-cyan-500/20 text-cyan-300 flex items-center justify-center text-[10px]">3</span>
                        <span>Persistent Assertion Invariants</span>
                      </div>
                      <p className="text-[11px] text-slate-300 leading-relaxed">
                        Schema constraints and foreign-key invariants extracted in Mode 2 persist in workspace storage and immediately feed Semantra's <strong>Assertions &amp; Test Suite Engine</strong> for continuous verification.
                      </p>
                    </div>
                  </div>

                  <div className="p-3 bg-indigo-950/40 border border-indigo-800/40 rounded-xl flex items-center gap-3 text-xs text-indigo-200">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                    <p className="leading-relaxed">
                      <strong>The Result:</strong> Enterprise teams can ingest a legacy 5-year-old Talend ETL job or MuleSoft API contract, automatically extract its data entities, bridge them to Mode 1, verify them against Golden Master benchmarks, and generate modern, production-ready dbt / PySpark code in minutes.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 5: BOUNDED AI GATE */}
            {activeSection === 'bounded_ai' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-indigo-400" />
                      9. Bounded AI Gate, Surfaces & Execution Use Cases
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-indigo-500/10 text-indigo-400 border border-indigo-500/30 rounded">
                      server.ts (/api/ai/*)
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">Comprehensive breakdown of all Bounded AI surfaces, execution gates, guardrail rules, and arbitration logic across Semantra.</p>
                </div>

                {/* Core Philosophy Banner */}
                <div className="p-4 bg-indigo-950/40 border border-indigo-800/60 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-indigo-300 font-bold text-xs uppercase font-mono tracking-wider">
                    <ShieldCheck className="w-4 h-4 text-indigo-400" />
                    Semantra Bounded AI Architecture Principle
                  </div>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    Semantra uses <strong>Bounded AI</strong> strictly in closed, inspectable, workflow-local surfaces. Large Language Models (Gemini, OpenAI, Ollama, LM Studio) never run autonomously, never alter ground-truth databases silently, and never invent target schema fields. Every AI invocation uses closed candidate prompts, temperature 0.0, and JSON schema guardrails.
                  </p>
                </div>

                {/* Quick Reference Summary Matrix */}
                <div className="space-y-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                      <Terminal className="w-4 h-4 text-cyan-400" />
                      Executive AI Matrix: Where &amp; How AI Operates in Semantra
                    </h4>
                    <span className="text-[10px] font-mono text-emerald-400 bg-emerald-500/10 border border-emerald-500/20 px-2 py-0.5 rounded">
                      Zero Autonomous Decisions
                    </span>
                  </div>
                  <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/80">
                    <table className="w-full text-left border-collapse text-[11px] font-sans">
                      <thead>
                        <tr className="bg-slate-900/90 text-slate-400 font-mono text-[10px] uppercase border-b border-slate-800">
                          <th className="p-2.5">Workflow Surface / Feature</th>
                          <th className="p-2.5">UI Location</th>
                          <th className="p-2.5">Trigger Modality</th>
                          <th className="p-2.5">LLM Function &amp; Guardrail</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-300">
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-emerald-400 font-mono">1. Companion Spec Extraction</td>
                          <td className="p-2.5 font-mono text-slate-400">Workspace &gt; Step 1 Setup</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded font-mono text-[10px]">Auto / On Upload</span></td>
                          <td className="p-2.5 text-slate-300">Extracts field business descriptions &amp; data types from unstructured PDF/CSV/Excel docs.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-indigo-300 font-mono">2. Ambiguity Validation Gate</td>
                          <td className="p-2.5 font-mono text-slate-400">Workspace &gt; Step 1 Setup</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded font-mono text-[10px]">Conditional Gate</span></td>
                          <td className="p-2.5 text-slate-300">Fires only when heuristic score is ambiguous (0.30–0.75) or tie-break margin &le; 0.05. Closed candidates only.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-cyan-400 font-mono">3. Per-Row &amp; Batch LLM Refine</td>
                          <td className="p-2.5 font-mono text-slate-400">Workspace &gt; Step 2 Review</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 rounded font-mono text-[10px]">On-Demand Button</span></td>
                          <td className="p-2.5 text-slate-300">Analyst provides custom domain guidance/negative prompt to refine difficult ambiguous rows.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-purple-400 font-mono">4. LLM Proposals Panel</td>
                          <td className="p-2.5 font-mono text-slate-400">Workspace &gt; Step 2 Review &amp; Decisions</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-purple-500/20 text-purple-300 rounded font-mono text-[10px]">On-Demand / Batch</span></td>
                          <td className="p-2.5 text-slate-300">Generates inspectable candidate proposals with reasoning text; requires explicit human accept/reject.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-rose-400 font-mono">5. Mapping Narrative Summary</td>
                          <td className="p-2.5 font-mono text-slate-400">Workspace &gt; Step 2 Review</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-rose-500/20 text-rose-300 rounded font-mono text-[10px]">On-Demand Button</span></td>
                          <td className="p-2.5 text-slate-300">Synthesizes executive health overview, signal distribution, and transformation readiness narrative.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-blue-400 font-mono">6. Code Synthesis (PySpark/dbt)</td>
                          <td className="p-2.5 font-mono text-slate-400">Workspace &gt; Step 4 Output</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-blue-500/20 text-blue-300 rounded font-mono text-[10px]">Governed Generation</span></td>
                          <td className="p-2.5 text-slate-300">Synthesizes executable PySpark, SQL DDL, or dbt code with embedded casts and assertions.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-emerald-400 font-mono">7. Natural Language Code Refinement</td>
                          <td className="p-2.5 font-mono text-slate-400">Workspace &gt; Step 4 Output</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded font-mono text-[10px]">Interactive Prompt</span></td>
                          <td className="p-2.5 text-slate-300">Accepts plain English requests (e.g. &quot;add null-check on tax_id&quot;) &amp; renders diff with accept/discard.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-teal-400 font-mono">8. Unit Test Set &amp; Invariants</td>
                          <td className="p-2.5 font-mono text-slate-400">Workspace &gt; Step 4 Output</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-teal-500/20 text-teal-300 rounded font-mono text-[10px]">On-Demand</span></td>
                          <td className="p-2.5 text-slate-300">Synthesizes Great Expectations &amp; PyTest assertions to verify transformation logic repeatability.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-indigo-400 font-mono">9. Workspace Copilot</td>
                          <td className="p-2.5 font-mono text-slate-400">Sidebar &amp; Header Assistant</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded font-mono text-[10px]">Chat / Q&amp;A</span></td>
                          <td className="p-2.5 text-slate-300">Context-aware assistant for workspace blocker troubleshooting, confidence analytics, and audit guidance.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-amber-400 font-mono">10. Benchmark Explanation Engine</td>
                          <td className="p-2.5 font-mono text-slate-400">Navigation &gt; Benchmarks</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 rounded font-mono text-[10px]">Run Analysis</span></td>
                          <td className="p-2.5 text-slate-300">Explains benchmark metrics, scoring profile regressions, and human correction learning curve impact.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-emerald-400 font-mono">11. Governance Gap Suggestions</td>
                          <td className="p-2.5 font-mono text-slate-400">Governance &gt; Canonical Console</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded font-mono text-[10px]">Stewardship Review</span></td>
                          <td className="p-2.5 text-slate-300">Suggests new canonical concepts or synonyms from recurring unmapped field patterns across jobs.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-cyan-400 font-mono">12. Catalog Reuse Fit Reasoner</td>
                          <td className="p-2.5 font-mono text-slate-400">Navigation &gt; Catalog</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-cyan-500/20 text-cyan-300 rounded font-mono text-[10px]">Comparison</span></td>
                          <td className="p-2.5 text-slate-300">Evaluates compatibility and field overlap between saved catalog versions and active datasets.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-indigo-300 font-mono">13. Contract Reverse Engineering (Mode 2)</td>
                          <td className="p-2.5 font-mono text-slate-400">Workspace &gt; Mode 2 Selector</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 rounded font-mono text-[10px]">Multi-Step Engine</span></td>
                          <td className="p-2.5 text-slate-300">Extracts FK graphs, detects schema constraints (PK/NOT_NULL/CHECK), and generates BA architecture reports.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-emerald-300 font-mono">14. PII Masking &amp; Circuit Breaker</td>
                          <td className="p-2.5 font-mono text-slate-400">Pre-Flight &amp; Network Gateways</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 rounded font-mono text-[10px]">Automated Shield</span></td>
                          <td className="p-2.5 text-slate-300">Pre-flight regex tokenization (emails/IBAN/PIB/JMBG) + 3-state circuit breaker with fallback to heuristics.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-purple-400 font-mono">15. Ingestion &amp; AI Enrichment Studio</td>
                          <td className="p-2.5 font-mono text-slate-400">Governance &gt; Import &amp; AI Studio</td>
                          <td className="p-2.5"><span className="px-1.5 py-0.5 bg-purple-500/20 text-purple-300 rounded font-mono text-[10px]">Staged Grid / Batch</span></td>
                          <td className="p-2.5 text-slate-300">Granular gap enrichment: definitions, ERP aliases, domain tagging, canonical linking &amp; PII discovery with color-coded diff grid, row revert, and cryptographic audit commit.</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* 4 Primary Bounded AI Use Cases Grid */}
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-200 text-xs uppercase font-mono tracking-wider text-emerald-400 flex items-center gap-2">
                    <Zap className="w-4 h-4 text-emerald-400" />
                    Complete Inventory of Active Bounded AI Surfaces & Integration Points (15 Active Surfaces)
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {/* Point 1 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-400 font-mono text-xs flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-emerald-400" />
                          1. Companion Metadata Spec Analysis
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-300 rounded font-mono">/api/ai/analyze-companion</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Deep semantic extraction from uploaded SAP spec sheets, DDLs, CSVs, or JSON data dictionaries. Automatically extracts descriptions, business rules, and semantic categories.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-emerald-300 font-semibold">Location:</span> Workspace &gt; Setup (Source & Target Companion Metadata cards)<br/>
                        <span className="text-emerald-300 font-semibold">Outcome:</span> Enriches fields with domain context &amp; business logic
                      </div>
                    </div>

                    {/* Point 2 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-400 font-mono text-xs flex items-center gap-1.5">
                          <Zap className="w-4 h-4 text-indigo-400" />
                          2. AI-Enhanced Mapping Engine
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-indigo-500/20 text-indigo-300 rounded font-mono">/api/ai/enhance-mappings</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Evaluates source fields against candidate target fields using active companion specification metadata, field descriptions, and sample data values.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-indigo-300 font-semibold">Location:</span> Workspace &gt; Setup (Trigger Mapping)<br/>
                        <span className="text-indigo-300 font-semibold">Outcome:</span> Explainable semantic mappings, confidence scores &amp; conflict alerts
                      </div>
                    </div>

                    {/* Point 3 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-cyan-400 font-mono text-xs flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-cyan-400" />
                          3. Bounded LLM Ambiguity Validation
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-cyan-500/20 text-cyan-300 rounded font-mono">LLM Gate</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Evaluates ambiguous mapping candidates falling within the uncertainty score band (0.30 - 0.75) without overriding deterministic heuristic scores.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-cyan-300 font-semibold">Location:</span> Workspace &gt; Setup (Use LLM validation toggle)<br/>
                        <span className="text-cyan-300 font-semibold">Outcome:</span> Rationale notes &amp; candidate arbitration in Review
                      </div>
                    </div>

                    {/* Point 4 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-amber-400 font-mono text-xs flex items-center gap-1.5">
                          <Sliders className="w-4 h-4 text-amber-400" />
                          4. Per-Row & Batch LLM Mapping Refinement
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-amber-500/20 text-amber-300 rounded font-mono">LLM Refine</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Allows analysts to provide custom field context, negative instructions, or targeted guidance for low-confidence rows.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-amber-300 font-semibold">Location:</span> Workspace &gt; Review (LLM refine button per row)<br/>
                        <span className="text-amber-300 font-semibold">Outcome:</span> Refined candidate proposals with accept/revert controls
                      </div>
                    </div>

                    {/* Point 5 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-purple-400 font-mono text-xs flex items-center gap-1.5">
                          <Layers className="w-4 h-4 text-purple-400" />
                          5. LLM Decision Proposals Panel
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-purple-500/20 text-purple-300 rounded font-mono">Proposals</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Materializes proposal candidates for needs_review rows from cached trace logs or triggers live bounded LLM fill.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-purple-300 font-semibold">Location:</span> Workspace &gt; Review &amp; Workspace &gt; Decisions<br/>
                        <span className="text-purple-300 font-semibold">Outcome:</span> Single or safe-batch proposal application workflows
                      </div>
                    </div>

                    {/* Point 6 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-rose-400 font-mono text-xs flex items-center gap-1.5">
                          <Info className="w-4 h-4 text-rose-400" />
                          6. Mapping Analysis Overview &amp; Narrative Summary
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-rose-500/20 text-rose-300 rounded font-mono">Narrative</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Generates a comprehensive summary of mapping health, signal distribution, potential risks, and transformation readiness.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-rose-300 font-semibold">Location:</span> Workspace &gt; Review<br/>
                        <span className="text-rose-300 font-semibold">Outcome:</span> Structured analysis text &amp; narrative rationale
                      </div>
                    </div>

                    {/* Point 7 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-blue-400 font-mono text-xs flex items-center gap-1.5">
                          <Code className="w-4 h-4 text-blue-400" />
                          7. Transformation Code Synthesis
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-blue-500/20 text-blue-300 rounded font-mono">Codegen</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Synthesizes production-ready transformation code for Pandas, PySpark, or dbt based on accepted decisions and target grain.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-blue-300 font-semibold">Location:</span> Workspace &gt; Output<br/>
                        <span className="text-blue-300 font-semibold">Outcome:</span> Governed, executable transformation code
                      </div>
                    </div>

                    {/* Point 8 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-400 font-mono text-xs flex items-center gap-1.5">
                          <RefreshCw className="w-4 h-4 text-emerald-400" />
                          8. Artifact Refinement with LLM
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-300 rounded font-mono">Refine LLM</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Refines generated code or specification artifacts based on custom analyst instructions or compliance requirements.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-emerald-300 font-semibold">Location:</span> Workspace &gt; Output (Refine with LLM)<br/>
                        <span className="text-emerald-300 font-semibold">Outcome:</span> Side-by-side comparison with explicit accept/discard
                      </div>
                    </div>

                    {/* Point 9 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-teal-400 font-mono text-xs flex items-center gap-1.5">
                          <CheckCircle2 className="w-4 h-4 text-teal-400" />
                          9. Test Set & Assertion Synthesis
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-teal-500/20 text-teal-300 rounded font-mono">Test Sets</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Generates automated unit test assertions and test sets for verified mapping decisions.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-teal-300 font-semibold">Location:</span> Workspace &gt; Output<br/>
                        <span className="text-teal-300 font-semibold">Outcome:</span> Repeatable unit test sets for output data regression
                      </div>
                    </div>

                    {/* Point 10 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-400 font-mono text-xs flex items-center gap-1.5">
                          <Terminal className="w-4 h-4 text-indigo-400" />
                          10. Workspace Copilot
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-indigo-500/20 text-indigo-300 rounded font-mono">WS Copilot</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Context-aware Q&amp;A companion providing guidance on workspace status, blocker identification, and review risk summaries.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-indigo-300 font-semibold">Location:</span> Left Sidebar &amp; Main Panel headers<br/>
                        <span className="text-indigo-300 font-semibold">Outcome:</span> Live workflow assistance &amp; risk advice
                      </div>
                    </div>

                    {/* Point 11 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-amber-400 font-mono text-xs flex items-center gap-1.5">
                          <TrendingUp className="w-4 h-4 text-amber-400" />
                          11. Benchmark Explanation Engine
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-amber-500/20 text-amber-300 rounded font-mono">Benchmarks</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Analyzes benchmark run evidence, confidence bucket distributions, scoring profile deltas, and correction impact metrics.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-amber-300 font-semibold">Location:</span> Benchmarks tab<br/>
                        <span className="text-amber-300 font-semibold">Outcome:</span> Technical explanations &amp; benchmark performance summaries
                      </div>
                    </div>

                    {/* Point 12 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-400 font-mono text-xs flex items-center gap-1.5">
                          <GitBranch className="w-4 h-4 text-emerald-400" />
                          12. Canonical & Knowledge Gap Suggestions
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-300 rounded font-mono">Governance</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Recommends canonical concept additions or overlay promotions for unmapped field patterns across workspace sessions.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-emerald-300 font-semibold">Location:</span> Governance &gt; Canonical Console<br/>
                        <span className="text-emerald-300 font-semibold">Outcome:</span> Stewardship concept proposals &amp; vocabulary growth
                      </div>
                    </div>

                    {/* Point 13 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-cyan-400 font-mono text-xs flex items-center gap-1.5">
                          <BookOpen className="w-4 h-4 text-cyan-400" />
                          13. Catalog Workspace Reuse Fit & Explanation
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-cyan-500/20 text-cyan-300 rounded font-mono">Catalog Reuse</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Analyzes fit and field-level overlap between saved catalog integration versions and active workspace datasets.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-cyan-300 font-semibold">Location:</span> Catalog tab<br/>
                        <span className="text-cyan-300 font-semibold">Outcome:</span> Compatibility readouts &amp; reuse recommendation reasoning
                      </div>
                    </div>

                    {/* Point 14 */}
                    <div className="p-3.5 bg-slate-950 border border-indigo-800/60 rounded-xl space-y-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-400 font-mono text-xs flex items-center gap-1.5">
                          <Network className="w-4 h-4 text-indigo-400" />
                          14. Integration Contract Reverse Engineering (7-Step Engine)
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-indigo-500/20 text-indigo-300 rounded font-mono">Mode 2 Engine</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Reverse-engineers raw middleware JSON/XML payloads, SAP/Salesforce contracts, and legacy schemas. Automatically extracts cross-entity Foreign Keys (cardinality, CASCADE/RESTRICT rules), discovers schema constraints (<code className="text-indigo-300 font-mono">PRIMARY_KEY</code>, <code className="text-indigo-300 font-mono">NOT_NULL</code>, <code className="text-indigo-300 font-mono">CHECK</code>, <code className="text-indigo-300 font-mono">PII_MASKED</code>), synchronizes 1-click test invariants directly into the Semantra Assertions Test Suite, synthesizes canonical JSON Schema contracts, and generates executable Python/TS/SQL code with Business Analyst executive architecture reports.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-indigo-300 font-semibold">Location:</span> Workspace &gt; Mode Selector (Mode 2: Contract Reverse Engineering)<br/>
                        <span className="text-indigo-300 font-semibold">Outcome:</span> Smart Graph FK Explorer, Assertions Synchronization, Canonical JSON Schemas, and Executive Architecture Reports
                      </div>
                    </div>

                    {/* Point 15 */}
                    <div className="p-3.5 bg-slate-950 border border-purple-800/60 rounded-xl space-y-2 md:col-span-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-purple-400 font-mono text-xs flex items-center gap-1.5">
                          <Sparkles className="w-4 h-4 text-purple-400" />
                          15. Bulk Ingestion &amp; AI Enrichment Studio (Interactive Review Grid &amp; Pre-flight)
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-purple-500/20 text-purple-300 rounded font-mono font-bold">Governance AI Studio</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Onboards messy enterprise glossaries and knowledge rule tables into Semantra&apos;s active branch via a 4-phase staged workflow. Deterministically diagnoses structural gaps (missing definitions, unclassified business domains, absent ERP synonyms, unlinked canonical tags, PII indicators). Executes targeted, bounded AI modules with temperature 0.0 to synthesize formal descriptions, extract SAP/Salesforce aliases, and classify domains. All proposals render in an interactive staging grid with color-coded diff badges and granular cell/row revert controls before an audited, cryptographically hashed commit.
                      </p>
                      <div className="bg-slate-900 p-2 rounded border border-slate-800 text-[10px] font-mono text-slate-400">
                        <span className="text-purple-300 font-semibold">Location:</span> Governance &gt; Import &amp; AI Studio (or &quot;AI Ingestion Studio&quot; button in Canonical/Knowledge views)<br/>
                        <span className="text-purple-300 font-semibold">Guarantees:</span> Zero silent catalog commits, pre-flight PII masking with circuit breaker, row-level revert, and cryptographic audit ledger trail.
                      </div>
                    </div>
                  </div>
                </div>

                {/* Trigger Conditions */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="font-bold text-slate-200 text-xs uppercase font-mono tracking-wider text-indigo-400 flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    LLM Execution Gate Trigger Conditions (When AI Fires)
                  </h4>

                  <div className="space-y-2.5 text-xs">
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-emerald-400 block font-mono">Case 1. Standard Ambiguity Confidence Band</span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        The LLM validator is executed <em>only</em> when the top heuristic score falls inside the ambiguity window: <code className="text-emerald-300 font-mono">0.30 &lt; top_score &lt; 0.75</code>. Clear deterministic matches bypass LLM costs, while extremely low scores are protected from hallucinated guesses.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-cyan-400 block font-mono">Case 2. Close Competitor Tie-Breaking</span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        If two or more candidates sit within a narrow confidence margin (<code className="text-cyan-300 font-mono">score_gap &lt;= 0.05</code>), the LLM gate triggers closed-choice arbitration to evaluate contextual business descriptions and disambiguate the winner.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-purple-400 block font-mono">Case 3. Canonical Semantic Rescue Path</span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Triggered when heuristic score is low (<code className="text-purple-300 font-mono">0.20–0.30</code>), the target candidate is a registered canonical concept, and semantic similarity is high (<code className="text-purple-300 font-mono">semantic &gt;= 0.45</code>), but system knowledge rules are absent.
                      </p>
                    </div>
                  </div>
                </div>

                {/* PHASE 2: PII MASKING & CIRCUIT BREAKER RESILIENCE */}
                <div className="p-4 bg-emerald-950/30 border border-emerald-800/60 rounded-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-emerald-900/50 pb-2.5">
                    <h4 className="font-bold text-emerald-300 text-xs uppercase font-mono tracking-wider flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Phase 2 Architecture: PII Sanitization &amp; Circuit Breaker Fault-Tolerance
                    </h4>
                    <span className="px-2 py-0.5 text-[9px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded font-bold">
                      Enterprise Privacy &amp; Reliability
                    </span>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    {/* PII Sanitization Engine */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                      <span className="font-bold text-emerald-400 font-mono text-xs flex items-center gap-1.5">
                        🛡️ 1. Pre-Flight PII Masking &amp; Tokenization
                      </span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Before any prompt, payload, or companion file content is transmitted to Gemini or external LLMs, Semantra scans and intercepts sensitive PII entities:
                      </p>
                      <ul className="list-disc list-inside text-slate-400 text-[10px] space-y-1 font-mono">
                        <li><strong>Emails:</strong> <code className="text-emerald-300">user@corp.com</code> &rarr; <code className="text-emerald-400">[MASKED_EMAIL_1]</code></li>
                        <li><strong>IBAN / Bank Accounts:</strong> <code className="text-emerald-300">RS35...</code> &rarr; <code className="text-emerald-400">[MASKED_IBAN_1]</code></li>
                        <li><strong>Tax IDs &amp; PIB:</strong> <code className="text-emerald-300">104582910</code> &rarr; <code className="text-emerald-400">[MASKED_TAX_ID_1]</code></li>
                        <li><strong>National IDs / JMBG:</strong> 13-digit IDs &rarr; <code className="text-emerald-400">[MASKED_NATIONAL_ID_1]</code></li>
                        <li><strong>Credit Cards &amp; Phones:</strong> Intercepted and tokenized with safe dictionary map.</li>
                      </ul>
                      <p className="text-slate-400 text-[10px] pt-1">
                        Token dictionaries remain securely in memory. Authorized views can perform reverse rehydration without ever leaking raw data over the network.
                      </p>
                    </div>

                    {/* Circuit Breaker Machine */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-lg space-y-2">
                      <span className="font-bold text-amber-400 font-mono text-xs flex items-center gap-1.5">
                        ⚡ 2. Circuit Breaker &amp; Deterministic Fallback
                      </span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Protects UI responsiveness and guarantees zero mapping pipeline blockage during API outages or quota limits:
                      </p>
                      <div className="space-y-1.5 text-[10px] font-mono">
                        <div className="p-1.5 bg-slate-900 rounded border border-slate-800 flex justify-between">
                          <span className="text-emerald-400 font-bold">CLOSED:</span>
                          <span className="text-slate-300">Normal execution. Latency &lt; 8,000ms.</span>
                        </div>
                        <div className="p-1.5 bg-slate-900 rounded border border-slate-800 flex justify-between">
                          <span className="text-rose-400 font-bold">OPEN:</span>
                          <span className="text-slate-300">Trips on 3 consecutive failures. Fast fallback.</span>
                        </div>
                        <div className="p-1.5 bg-slate-900 rounded border border-slate-800 flex justify-between">
                          <span className="text-amber-400 font-bold">HALF_OPEN:</span>
                          <span className="text-slate-300">Probes service recovery after 15s cooldown.</span>
                        </div>
                      </div>
                      <p className="text-slate-400 text-[10px] pt-1">
                        When OPEN, endpoints immediately engage multi-signal heuristic rules (Levenshtein, Taxonomy, Canonical) with 100% fidelity.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Closed Choice & Global Assignment */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-4 bg-indigo-950/20 border border-indigo-900/40 rounded-xl space-y-2">
                    <h4 className="font-bold text-indigo-300 text-xs flex items-center gap-1.5 font-mono">
                      <ShieldCheck className="w-4 h-4 text-indigo-400" />
                      Closed Choice Prompt Constraint
                    </h4>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      The LLM prompt strictly receives a pre-filtered list of candidate target fields plus an explicit <code className="text-indigo-300 font-mono">no_match</code> option. The model is forbidden from suggesting target names outside the provided list.
                    </p>
                  </div>

                  <div className="p-4 bg-indigo-950/20 border border-indigo-900/40 rounded-xl space-y-2">
                    <h4 className="font-bold text-indigo-300 text-xs flex items-center gap-1.5 font-mono">
                      <GitBranch className="w-4 h-4 text-indigo-400" />
                      Global Bipartite Target Assignment
                    </h4>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      After individual candidate scores are computed, Semantra runs a global 1-to-1 bipartite optimal assignment algorithm (Hungarian method) across the workspace to guarantee that no target field is mapped twice unintentionally.
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 6: GOVERNANCE & CANONICAL CATALOG CONSOLE */}
            {activeSection === 'governance' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <ShieldCheck className="w-5 h-5 text-emerald-400" />
                      6. Governance, Canonical Glossary, Knowledge &amp; Users/Roles
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded">
                      src/components/AdminView.tsx • server.ts
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    Authoritative guide to canonical concepts, metadata knowledge runtime, overlay lifecycle, gap triage, and stewardship promotion pathways.
                  </p>
                </div>

                {/* Core Canonical & Knowledge Operating Model */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="font-bold text-emerald-300 text-xs font-mono uppercase tracking-wider flex items-center gap-2">
                    <BookOpen className="w-4 h-4 text-emerald-400" />
                    Canonical & Knowledge Runtime Model (<code className="text-emerald-400 font-mono text-[10px]">KnowledgeRuntimeStatus</code>)
                  </h4>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    The Governance surface provides enterprise data stewards and architects with full control over Semantra's canonical glossary and overlay layers (currently persisted client-side in <code className="text-emerald-300 font-mono text-[10px]">localStorage</code> with an in-memory server mirror via <code className="text-emerald-300 font-mono text-[10px]">/api/knowledge/*</code>; durable database persistence is planned for a future iteration). The runtime dynamically fuses the base master canonical glossary with active overlay layers to serve heuristic and semantic mapping queries in real time.
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs pt-1">
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-emerald-400 font-mono text-xs">base_only Mode</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Durable Baseline</span>
                      </div>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Only the persisted master canonical glossary and system knowledge rules are active. Scoring operates strictly against audited ground-truth definitions.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-cyan-400 font-mono text-xs">overlay_active Mode</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-cyan-500/20 text-cyan-300 rounded font-mono">Merged Overlay</span>
                      </div>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        One validated knowledge overlay version is merged on top of the base glossary, extending alias coverage dynamically without corrupting base definitions.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Concept Classification & Alias Hygiene */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="font-bold text-slate-200 text-xs font-mono uppercase tracking-wider text-cyan-400 flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-cyan-400" />
                    Canonical Concept Registry & Source Classification
                  </h4>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    In the Canonical Console, every business concept is classified by its source origin and sanitized via alias hygiene rules (removing numeric noise and token artifacts):
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-2.5 text-xs">
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-emerald-400 font-mono block text-[11px]">source: base</span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Concept exists in the base canonical glossary and currently has no active overlay aliases attached to it.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-cyan-400 font-mono block text-[11px]">source: base_plus_active_overlay</span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Master concept exists in the base glossary and is actively extended with new aliases by the active overlay layer.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-purple-400 font-mono block text-[11px]">source: overlay_only</span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Concept currently surfaces strictly through the active overlay and has not yet undergone glossary promotion.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Stitched Detail & Knowledge Overlay Lifecycle */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h5 className="font-bold text-slate-100 text-xs font-mono flex items-center gap-2 text-indigo-400">
                      <Layers className="w-4 h-4 text-indigo-400" />
                      Stitched Concept Governance View
                    </h5>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      Opening a canonical concept detail stitches together base terms, field contexts (technical patterns, declared data types), active overlay entries, catalog integration usage counts, and historical audit entries into a unified view.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <h5 className="font-bold text-slate-100 text-xs font-mono flex items-center gap-2 text-amber-400">
                      <Zap className="w-4 h-4 text-amber-400" />
                      Overlay Lifecycle & Validation Gates
                    </h5>
                    <p className="text-slate-300 text-[11px] leading-relaxed">
                      Overlays follow a strict state progression: <code className="text-amber-300 font-mono">draft</code> &rarr; <code className="text-amber-300 font-mono">validated</code> &rarr; <code className="text-amber-300 font-mono">active</code> &rarr; <code className="text-amber-300 font-mono">archived</code>. Uploads pass validation checking for row conflicts before saving. Supports single-click <code className="text-amber-300 font-mono">Activate</code>, <code className="text-amber-300 font-mono">Deactivate</code>, and <code className="text-amber-300 font-mono">Rollback</code>.
                    </p>
                  </div>
                </div>

                {/* Canonical Gap Triage & LLM Proposal Boundary */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="font-bold text-slate-200 text-xs font-mono uppercase tracking-wider text-purple-400 flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    Canonical Gap Governance & LLM Proposal Boundary
                  </h4>
                  <p className="text-slate-300 text-xs leading-relaxed">
                    When mapping sessions discover unmapped source fields, Semantra extracts them as Canonical Gap candidates for stewardship triage:
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-purple-300 font-mono block">Proposal Triage Pipeline</span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Gap items progress through <code className="text-purple-300 font-mono">new</code> &rarr; <code className="text-purple-300 font-mono">needs_review</code> &rarr; <code className="text-purple-300 font-mono">ready_for_approval</code>. Backend API gates explicitly block approval until the state reaches <code className="text-purple-300 font-mono">ready_for_approval</code>.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-rose-300 font-mono block">Strict LLM Proposal Boundary</span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Workspace LLM proposals (<code className="text-rose-300 font-mono">llm_proposal</code>) are row-level mapping suggestions and <em>never</em> alter canonical definitions. Only Canonical Gap approval or Stewardship promotion writes to canonical runtime state.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Stewardship Ledger & Promotion */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-emerald-300 text-xs font-mono uppercase tracking-wider flex items-center gap-2">
                      <ShieldCheck className="w-4 h-4 text-emerald-400" />
                      Stewardship Console Ledger &amp; Glossary Promotion
                    </h4>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded">
                      2-Step Governed Promotion
                    </span>
                  </div>

                  <p className="text-slate-300 text-xs leading-relaxed">
                    The Stewardship table serves as the durable governance ledger storing item types (<code className="text-emerald-300 font-mono">canonical_gap</code>, <code className="text-emerald-300 font-mono">overlay_promotion</code>), owner assignments, review notes, and snapshot payloads.
                  </p>

                  <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1.5 text-xs">
                    <span className="font-bold text-white font-mono block">Promote to Glossary Execution (<code className="text-emerald-400 font-mono">POST /knowledge/stewardship-items/.../promote-to-glossary</code>)</span>
                    <p className="text-slate-400 text-[11px] leading-relaxed">
                      Executing <code className="text-emerald-300 font-mono">Promote to Glossary</code> is a deliberate second-step governance action that extracts overlay alias entries, writes them permanently into the master canonical glossary, updates item status to <code className="text-emerald-300 font-mono">promoted</code>, and appends timestamped audit logs with reviewer details.
                    </p>
                  </div>
                </div>

                {/* Git-Like Branching & 3-Way Merge Conflict Resolution Wizard */}
                <div className="p-4 bg-gradient-to-r from-slate-950 to-indigo-950/40 border border-indigo-500/30 rounded-xl space-y-4">
                  <div className="flex items-center justify-between border-b border-indigo-900/50 pb-2.5">
                    <h4 className="font-bold text-indigo-300 text-xs uppercase font-mono tracking-wider flex items-center gap-2">
                      <GitBranch className="w-4 h-4 text-indigo-400" />
                      Git-Like Branching &amp; 3-Way Merge Conflict Resolution Wizard
                    </h4>
                    <span className="px-2 py-0.5 text-[9px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded font-bold">
                      Advanced Stewardship Engine
                    </span>
                  </div>

                  <p className="text-slate-300 text-xs leading-relaxed">
                    Semantra implements a robust Git-like version control paradigm for enterprise canonical vocabularies, enabling data architects to collaborate across branch sandboxes without breaking production mappings:
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1.5">
                      <span className="font-bold text-emerald-400 font-mono block flex items-center gap-1.5">
                        <GitBranch className="w-3.5 h-3.5" />
                        1. Branch Isolation &amp; Sandboxes
                      </span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Create feature or rollout branches (e.g. <code className="text-emerald-300 font-mono">main</code>, <code className="text-emerald-300 font-mono">draft-salesforce-q3</code>, <code className="text-emerald-300 font-mono">feature-tax-harmonization</code>). Draft modifications remain completely isolated until explicit merge.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1.5">
                      <span className="font-bold text-cyan-400 font-mono block flex items-center gap-1.5">
                        <Scale className="w-3.5 h-3.5" />
                        2. 3-Way Merge Conflict Wizard
                      </span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        When merging draft overlays into <code className="text-cyan-300 font-mono">main</code>, the wizard detects schema collisions and allows attribute-by-attribute resolution: <strong>Use Draft</strong>, <strong>Keep Main</strong>, or <strong>Custom Override</strong>.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1.5">
                      <span className="font-bold text-purple-400 font-mono block flex items-center gap-1.5">
                        <ShieldCheck className="w-3.5 h-3.5" />
                        3. Stewardship Audit Trail
                      </span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Every merge execution generates a cryptographic commit hash (<code className="text-purple-300 font-mono">c7f92a1...</code>) and idempotency transaction key, appended to an immutable JSON-exportable audit ledger.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1.5 md:col-span-3">
                      <span className="font-bold text-indigo-400 font-mono block flex items-center gap-1.5">
                        <Sparkles className="w-3.5 h-3.5 text-purple-400" />
                        4. Bulk Ingestion &amp; AI Enrichment Studio (Interactive Grid &amp; Pre-flight Commit)
                      </span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        High-throughput onboarding workbench for external enterprise glossaries and knowledge rules. Supports CSV/JSON uploads, raw text ingestion, and instant enterprise test templates with deliberate gaps. Automatically scans for missing definitions, ERP aliases, and domain classifications, executes targeted AI enrichment with individual cell/row rollbacks in an interactive preview grid, and commits verified records to the active branch with automatic audit logging.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 7: BENCHMARKS & EVALUATION CURVES */}
            {activeSection === 'benchmarks' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <TrendingUp className="w-5 h-5 text-emerald-400" />
                      8. Benchmarks, Ground-Truth Backtesting &amp; Golden Master Audit
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded font-bold">
                      Automated Evaluation Suite
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1 leading-relaxed">
                    Measuring deterministic mapping accuracy, mathematical Precision/Recall/F1 metrics, Golden Master deviation audits with 1-Click Auto-Healing, and analyst learning curves across enterprise datasets.
                  </p>
                </div>

                {/* Core Architecture Cards */}
                <div className="space-y-4">
                  {/* 1. Automated Regression & Backtesting */}
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-emerald-300 text-xs uppercase font-mono tracking-wider flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                        1. Ground-Truth Backtesting &amp; Dataset Evaluation
                      </h4>
                      <span className="text-[10px] font-mono bg-slate-900 text-slate-300 px-2 py-0.5 rounded border border-slate-800">
                        SAP, Workday, QuickBooks &amp; Custom Datasets
                      </span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      The Benchmarks engine executes deterministic mapping algorithms against verified ground-truth test datasets (e.g. <code className="text-emerald-300 font-mono">SAP DEBMAS/KNA1 Customer Master</code>, <code className="text-emerald-300 font-mono">Workday Worker XML</code>, <code className="text-emerald-300 font-mono">QuickBooks Invoices</code>). It isolates match accuracy without relying on live production schemas, allowing integration teams to validate scoring rules before deployment.
                    </p>
                    
                    {/* Metrics Math Box */}
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-1 text-xs">
                      <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-emerald-400 font-mono text-xs">Precision (P)</span>
                          <span className="text-[10px] font-mono text-slate-400">TP / (TP + FP)</span>
                        </div>
                        <p className="text-slate-400 text-[11px] leading-relaxed">
                          Measures the proportion of mapped fields that are genuinely correct. High precision eliminates catastrophic incorrect data loads.
                        </p>
                      </div>

                      <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-cyan-400 font-mono text-xs">Recall (R)</span>
                          <span className="text-[10px] font-mono text-slate-400">TP / (TP + FN)</span>
                        </div>
                        <p className="text-slate-400 text-[11px] leading-relaxed">
                          Measures how many expected ground-truth fields the engine successfully discovered and mapped automatically.
                        </p>
                      </div>

                      <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                        <div className="flex justify-between items-center">
                          <span className="font-bold text-purple-400 font-mono text-xs">F1-Score (Harmonic Mean)</span>
                          <span className="text-[10px] font-mono text-slate-400">2 * (P * R) / (P + R)</span>
                        </div>
                        <p className="text-slate-400 text-[11px] leading-relaxed">
                          The unified balance between precision and coverage, ensuring that auto-mapping algorithms do not sacrifice quality for volume.
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* 2. Golden Master Alignment Audit & 1-Click Auto-Healing */}
                  <div className="p-4 bg-slate-950 border border-indigo-900/50 rounded-xl space-y-3">
                    <div className="flex items-center justify-between">
                      <h4 className="font-bold text-indigo-300 text-xs uppercase font-mono tracking-wider flex items-center gap-2">
                        <ShieldCheck className="w-4 h-4 text-indigo-400" />
                        2. Golden Master Alignment Audit &amp; 1-Click Auto-Healing
                      </h4>
                      <span className="text-[10px] font-mono bg-indigo-500/20 text-indigo-300 px-2 py-0.5 rounded border border-indigo-500/30 font-bold">
                        Enterprise Quality Assurance
                      </span>
                    </div>
                    <p className="text-slate-300 text-xs leading-relaxed">
                      A <strong>Golden Master</strong> represents the formally approved reference specification for a schema integration (including exact canonical field targets, SQL expressions, and PySpark transformation rules). The Benchmarks audit tool inspects active workspace decisions against the Golden Master specification to detect governance drift:
                    </p>

                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 text-xs font-sans">
                      <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                        <span className="font-mono font-bold text-emerald-400 text-[11px] flex items-center gap-1">
                          <Check className="w-3 h-3" /> Exact Match (100%)
                        </span>
                        <p className="text-[10px] text-slate-400">
                          Target canonical field, transformation type, and expression match the Golden Master specification perfectly.
                        </p>
                      </div>

                      <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                        <span className="font-mono font-bold text-cyan-400 text-[11px] flex items-center gap-1">
                          <Scale className="w-3 h-3" /> Functional Variation
                        </span>
                        <p className="text-[10px] text-slate-400">
                          Target is correct but uses an alternate dialect or equivalent SQL syntax (e.g. <code className="text-cyan-300 text-[9px]">UPPER()</code> vs <code className="text-cyan-300 text-[9px]">TRIM()</code>).
                        </p>
                      </div>

                      <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                        <span className="font-mono font-bold text-amber-400 text-[11px] flex items-center gap-1">
                          <AlertTriangle className="w-3 h-3" /> Target Discrepancy
                        </span>
                        <p className="text-[10px] text-slate-400">
                          The mapped target differs from the reference master (e.g. mapped to <code className="text-amber-300 text-[9px]">postal_code</code> instead of <code className="text-amber-300 text-[9px]">zip_code</code>).
                        </p>
                      </div>

                      <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                        <span className="font-mono font-bold text-rose-400 text-[11px] flex items-center gap-1">
                          <X className="w-3 h-3" /> Missing Mapping
                        </span>
                        <p className="text-[10px] text-slate-400">
                          Field required by Golden Master is currently unmapped in the workspace.
                        </p>
                      </div>
                    </div>

                    <div className="p-3 bg-indigo-950/40 border border-indigo-800/60 rounded-lg text-xs space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-200 font-mono flex items-center gap-1.5">
                          <Zap className="w-3.5 h-3.5 text-indigo-400" />
                          1-Click "Auto-Align with Golden Master" Engine
                        </span>
                        <span className="text-[10px] font-mono text-indigo-300">Deterministic Re-alignment</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Clicking <strong>"Auto-Align with Golden Master"</strong> instantly updates and aligns all workspace decisions to the reference master, resetting transformations to verified canonical rules, eliminating syntax drift, and generating timestamped audit entries.
                      </p>
                    </div>
                  </div>

                  {/* 3. Correction Impact, Learning Curves & ROI */}
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5">
                      <span className="font-bold text-emerald-400 block font-mono text-xs flex items-center gap-1.5">
                        <TrendingUp className="w-3.5 h-3.5" />
                        Analyst Learning Curve
                      </span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Quantifies how each analyst confirmation or override feeds back into knowledge overlays. As the catalog learns enterprise terminology, manual review queue volume drops exponentially across subsequent ERP and vendor ingests.
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5">
                      <span className="font-bold text-cyan-400 block font-mono text-xs flex items-center gap-1.5">
                        <Sliders className="w-3.5 h-3.5" />
                        Signal Sensitivity Analysis
                      </span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Enables engineers to simulate weight distributions across <strong>Exact Name</strong>, <strong>Token Similarity</strong>, <strong>Catalog Reuse</strong>, and <strong>Semantic Embeddings</strong> to discover optimal scoring thresholds for specific industries.
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-1.5">
                      <span className="font-bold text-purple-400 block font-mono text-xs flex items-center gap-1.5">
                        <FileCheck className="w-3.5 h-3.5" />
                        Pilot Regression Smoke Tests
                      </span>
                      <p className="text-slate-400 text-[11px] leading-relaxed">
                        Executes targeted pilot validation subsets (<code className="text-purple-300 font-mono">PILOT_REGRESSION_SUBSET.md</code>) before production releases to certify that zero mapping regressions occur in existing deployed customer pipelines.
                      </p>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* SECTION 8: STANDALONE WEB VS CLI */}
            {activeSection === 'standalone_web' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Server className="w-5 h-5 text-emerald-400" />
                      16. Deployment (AI Studio &amp; Vercel) &amp; v1 Archive
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded">
                      Unified Backend
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">Single Express 5 backend shared between AI Studio (server.ts) and Vercel serverless (api/mcp.ts + vercel.json).</p>
                </div>

                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="font-bold text-emerald-300 text-xs uppercase tracking-wider font-mono">AI Studio &amp; Vercel Parity</h4>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                    <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                      <span className="font-bold text-white text-xs block font-mono">AI Studio / Local (server.ts)</span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Calls <code className="text-emerald-300 font-mono">createApiApp()</code> from <code className="text-emerald-300 font-mono">server/createApp.ts</code> and mounts Vite dev middleware on port 3000.
                      </p>
                    </div>
                    <div className="p-3.5 bg-slate-900 rounded-xl border border-slate-800 space-y-2">
                      <span className="font-bold text-white text-xs block font-mono">Vercel Serverless (api/mcp.ts)</span>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Reuses the exact same <code className="text-cyan-300 font-mono">createApiApp()</code> with zero Vite dependency. <code className="text-cyan-300 font-mono">vercel.json</code> rewrites <code className="font-mono">/mcp</code>, <code className="font-mono">/api/auth/*</code>, <code className="font-mono">/api/mcp/*</code>, <code className="font-mono">/api/ai/*</code>, <code className="font-mono">/api/knowledge/*</code>, and <code className="font-mono">/api/health</code>.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Live Server Endpoints Catalog */}
                <div className="p-4 bg-slate-950 border border-cyan-900/40 rounded-xl space-y-3 text-xs">
                  <div className="flex items-center justify-between">
                    <h4 className="font-bold text-cyan-300 uppercase tracking-wider font-mono text-xs flex items-center gap-1.5">
                      <Terminal className="w-4 h-4 text-cyan-400" />
                      Live Express API Endpoints (server/createApp.ts)
                    </h4>
                    <span className="text-[10px] font-mono bg-cyan-500/20 text-cyan-300 px-2 py-0.5 rounded border border-cyan-500/30">
                      Gemini 4 Hydrogen &amp; Anthropic Claude
                    </span>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono">
                    <div className="p-2 bg-slate-900 border border-slate-800 rounded">
                      <span className="text-emerald-400 font-bold block">/api/auth/*</span>
                      <span className="text-slate-400 text-[10px] font-sans">status, setup, login, logout (public); me, policy (auth); users, policy PUT, preview-role (admin-only).</span>
                    </div>
                    <div className="p-2 bg-slate-900 border border-slate-800 rounded">
                      <span className="text-cyan-400 font-bold block">/mcp &amp; /api/mcp/*</span>
                      <span className="text-slate-400 text-[10px] font-sans">JSON-RPC 2.0 /mcp (Bearer smcp), session (RBAC-checked), overview, sync, audit, export/yaml, eval/run|nl-probe|compare.</span>
                    </div>
                    <div className="p-2 bg-slate-900 border border-slate-800 rounded">
                      <span className="text-indigo-400 font-bold block">/api/ai/*</span>
                      <span className="text-slate-400 text-[10px] font-sans">analyze-companion, enhance-mappings, enrich-metadata, copilot, pii-mask, test-connection, circuit-breaker/*.</span>
                    </div>
                    <div className="p-2 bg-slate-900 border border-slate-800 rounded">
                      <span className="text-purple-400 font-bold block">/api/health &amp; /api/knowledge/*</span>
                      <span className="text-slate-400 text-[10px] font-sans">Health/provider availability booleans (public) and in-memory canonical/knowledge mirror (auth required).</span>
                    </div>
                  </div>
                </div>

                <div className="p-4 bg-amber-950/30 border border-amber-900/60 rounded-xl space-y-1.5 text-[11px] text-amber-200">
                  <strong className="font-mono uppercase text-[10px] text-amber-300 block">Persistence &amp; Legacy v1 Archive</strong>
                  <p className="leading-relaxed">
                    Local SQLite files do <strong>not</strong> persist across Vercel serverless cold starts. Use <code className="font-mono">SEMANTRA_ADMIN_PASSWORD</code> / <code className="font-mono">SEMANTRA_DEMO_USERS</code> for permanent demo logins, or attach <strong>Turso (libSQL)</strong>, <strong>PostgreSQL</strong>, or <strong>Firebase Firestore</strong> for DB-backed persistence. Legacy Python/FastAPI/Streamlit docs are archived in <code className="font-mono">project_docs/archive_v1/</code> and <code className="font-mono">docs/archive_v1/</code>.
                  </p>
                </div>
              </div>
            )}

            {/* SECTION 9: SUPPORTED WORKFLOWS & NAVIGATION */}
            {activeSection === 'workflows' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <GitPullRequest className="w-5 h-5 text-emerald-400" />
                      15. Semantra Workflows Index (WF-01 – WF-15)
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded">
                      Supported Operations
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">Authoritative guide describing how Semantra is operated across actual UI surfaces and governance paths today.</p>
                </div>

                {/* Application Architecture & Surface Layout */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="font-bold text-emerald-300 text-xs uppercase font-mono tracking-wider flex items-center gap-2">
                    <Layers className="w-4 h-4 text-emerald-400" />
                    Top-Level Application Areas Today
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-5 gap-2 text-xs">
                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-emerald-400 block font-mono">Workspace</span>
                      <p className="text-slate-400 text-[10px]">Active mapping, setup, review, decisions, preview, codegen, and BA reporting.</p>
                    </div>

                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-cyan-400 block font-mono">Catalog</span>
                      <p className="text-slate-400 text-[10px]">Approved integration search, field-scoped reuse, and similarity scoring.</p>
                    </div>

                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-purple-400 block font-mono">Benchmarks</span>
                      <p className="text-slate-400 text-[10px]">Regression testing, evaluation runs, and analyst correction impact curves.</p>
                    </div>

                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-amber-400 block font-mono">System</span>
                      <p className="text-slate-400 text-[10px]">Operational runtime state, decision logs, and environment diagnostics.</p>
                    </div>

                    <div className="p-2.5 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="font-bold text-indigo-400 block font-mono">Governance</span>
                      <p className="text-slate-400 text-[10px]">Canonical Console, term glossary, gap queue, and overlay stewardship.</p>
                    </div>
                  </div>

                  <p className="text-[11px] text-slate-400 leading-relaxed pt-1">
                    <strong className="text-slate-200">Key Surface Note:</strong> The <em>Canonical Console</em> is a key stewardship area housed directly inside <strong>Governance</strong>, while <strong>System</strong> serves as the operational administrative view (formerly Admin/Debug).
                  </p>
                </div>

                {/* WF-01 to WF-12 Workflow Cards */}
                <div className="space-y-3">
                  <h4 className="font-bold text-slate-200 text-xs uppercase font-mono tracking-wider text-emerald-400">
                    Comprehensive Workflow Specifications (WF-01 to WF-12)
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">

                    {/* WF-01 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-emerald-400 font-mono">WF-01 • Standard Source-to-Target Setup</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Workspace &gt; Setup</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Upload source and target datasets (CSVs, JSON, row data). Add companion metadata, configure LLM validation flags, run multi-signal heuristic profiling, and launch mapping generation.
                      </p>
                    </div>

                    {/* WF-02 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-emerald-400 font-mono">WF-02 • Schema-Spec & SQL Snapshot Variant</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Schema-Only</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Map column-per-row schema specifications or multi-table SQL DDL snapshots without needing raw row data samples, enriched via companion metadata definitions.
                      </p>
                    </div>

                    {/* WF-03 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-cyan-400 font-mono">WF-03 • Canonical-First Mapping</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Canonical Mode</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Normalize raw source structures directly into enterprise canonical business concepts when no concrete target dataset exists, skipping row preview while retaining codegen and artifact refinement.
                      </p>
                    </div>

                    {/* WF-04 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-cyan-400 font-mono">WF-04 • Review Guidance & Trust Analysis</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Workspace &gt; Review</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Inspect candidate score breakdowns, apply manual canonical overrides, invoke per-row or batch LLM refinement, and generate Mapping Analysis Overviews or Review Queue Plans.
                      </p>
                    </div>

                    {/* WF-05 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-purple-400 font-mono">WF-05 • Active Decisions & Auditable Changes</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Workspace &gt; Decisions</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Manage active decision states, execute conservative batch application (<code className="text-purple-300 font-mono">Apply Safe</code>), and preserve decision-origin metadata through JSON export/import cycles.
                      </p>
                    </div>

                    {/* WF-06 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-purple-400 font-mono">WF-06 • Output, Codegen & Artifact Refinement</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Workspace &gt; Output</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Generate advisory transformation previews, export PySpark/Pandas code, run LLM artifact refinement with side-by-side diff comparison, and execute transformation test assertions.
                      </p>
                    </div>

                    {/* WF-07 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-indigo-400 font-mono">WF-07 • Mapping-Set Save, Review & Approve</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Governed Artifacts</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Save versioned mapping sets with metadata (owner, assignee, review notes), transition through draft/review/approved states, inspect version diffs, and apply approved versions.
                      </p>
                    </div>

                    {/* WF-08 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-indigo-400 font-mono">WF-08 • Governance & Stewardship Console</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Governance Surface</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Manage master canonical concepts, inspect alias usage contexts, evaluate stewardship proposals in the gap queue, and execute durable promotion to the canonical glossary.
                      </p>
                    </div>

                    {/* WF-09 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-amber-400 font-mono">WF-09 • Catalog Search & Reuse Fit</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Catalog Surface</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Search approved integrations, perform field-scoped overlap discovery, calculate Workspace Reuse Shortlists and Fit scores, and load approved mappings back into Workspace.
                      </p>
                    </div>

                    {/* WF-10 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-amber-400 font-mono">WF-10 • Benchmarks & Correction Impact</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Benchmarks Surface</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Capture accepted mappings into test suites, run precision/recall benchmark evaluations, compare scoring profile parameters, and measure correction-impact gain curves.
                      </p>
                    </div>

                    {/* WF-11 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-rose-400 font-mono">WF-11 • Corrections & Reusable Learning</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">Learning Engine</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Persist analyst feedback from closed review outcomes into durable memory, promote recurring mapping patterns to catalog rules, and track scoring impact across runs.
                      </p>
                    </div>

                    {/* WF-12 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800/80 pb-2">
                        <span className="font-bold text-rose-400 font-mono">WF-12 • System & Runtime Operations</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-slate-800 text-slate-300 rounded font-mono">System Operations</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Inspect active runtime configurations, decision logs, knowledge runtime states, and operational health signals for administrative diagnostics.
                      </p>
                    </div>

                    {/* WF-13 */}
                    <div className="p-3.5 bg-slate-950 border border-indigo-800/60 rounded-xl space-y-2 md:col-span-2">
                      <div className="flex items-center justify-between border-b border-indigo-800/80 pb-2">
                        <span className="font-bold text-indigo-400 font-mono">WF-13 • Integration Contract Reverse Engineering (7-Step Pipeline)</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-indigo-500/20 text-indigo-300 rounded font-mono">Workspace &gt; Mode 2</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Paste or upload raw integration payloads (JSON/XML) or API schemas. Follows a deterministic 7-step reverse engineering pipeline:
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 font-mono text-[10px] text-slate-300">
                        <div className="p-2 bg-slate-900 rounded border border-slate-800">
                          <span className="text-emerald-400 font-bold block">1. Ingest &amp; Health Audit</span>
                          Parse payloads, compute health scores &amp; payload quality metrics.
                        </div>
                        <div className="p-2 bg-slate-900 rounded border border-slate-800">
                          <span className="text-cyan-400 font-bold block">2. Deconstruction</span>
                          Flatten nested paths, detect leaf types &amp; candidate matches.
                        </div>
                        <div className="p-2 bg-slate-900 rounded border border-slate-800">
                          <span className="text-indigo-400 font-bold block">3. Smart Graph &amp; FKs</span>
                          Discover cross-entity Foreign Keys, cardinality &amp; CASCADE actions.
                        </div>
                        <div className="p-2 bg-slate-900 rounded border border-slate-800">
                          <span className="text-emerald-400 font-bold block">4. Assertions Sync</span>
                          1-Click sync of invariants &amp; constraints into Semantra Test Suite.
                        </div>
                        <div className="p-2 bg-slate-900 rounded border border-slate-800">
                          <span className="text-purple-400 font-bold block">5. Canonical Synthesis</span>
                          Synthesize unified JSON Schema models &amp; domain entities.
                        </div>
                        <div className="p-2 bg-slate-900 rounded border border-slate-800">
                          <span className="text-amber-400 font-bold block">6. Refine &amp; Export</span>
                          Generate Python, TypeScript, SQL DDL &amp; JSON Schema.
                        </div>
                        <div className="p-2 bg-slate-900 rounded border border-slate-800 md:col-span-2">
                          <span className="text-pink-400 font-bold block">7. Visual Architecture &amp; BA Report</span>
                          Interactive diagram visualization &amp; Business Analyst Executive Report with risk analysis.
                        </div>
                      </div>
                    </div>

                    {/* WF-14 */}
                    <div className="p-4 bg-slate-950 border border-purple-900/60 rounded-xl space-y-3">
                      <div className="flex items-center justify-between border-b border-purple-800/80 pb-2">
                        <span className="font-bold text-purple-400 font-mono">WF-14 • Bulk Ingestion &amp; AI Enrichment Studio (Staged Review Grid)</span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-purple-500/20 text-purple-300 rounded font-mono">Governance &gt; Import &amp; AI Studio</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Purpose:</strong> Rapidly onboard raw enterprise glossaries, SAP/Salesforce dictionaries, and knowledge tables into Semantra&apos;s active branch with automated gap detection, granular AI enrichment, and full steward review controls.
                      </p>
                      <div className="grid grid-cols-1 md:grid-cols-4 gap-2 font-mono text-[10px] text-slate-300">
                        <div className="p-2 bg-slate-900 rounded border border-slate-800">
                          <span className="text-purple-400 font-bold block">1. Ingest &amp; Staging</span>
                          Upload CSV/JSON, paste raw text, or load demo enterprise datasets.
                        </div>
                        <div className="p-2 bg-slate-900 rounded border border-slate-800">
                          <span className="text-cyan-400 font-bold block">2. Gap Diagnostics</span>
                          Deterministic KPI check: schema validity, missing descriptions &amp; ERP aliases.
                        </div>
                        <div className="p-2 bg-slate-900 rounded border border-slate-800">
                          <span className="text-emerald-400 font-bold block">3. AI Review Grid</span>
                          Granular AI modules with color-coded diff badges, row editing &amp; individual revert.
                        </div>
                        <div className="p-2 bg-slate-900 rounded border border-slate-800">
                          <span className="text-amber-400 font-bold block">4. Audit Commit</span>
                          Pre-flight collision handling (upsert/skip), SHA-256 integrity hash &amp; audit logging.
                        </div>
                      </div>
                    </div>

                  </div>
                </div>

                {/* Recommended Execution Sequence */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3 font-mono text-xs">
                  <h4 className="font-bold text-slate-200 text-xs uppercase font-sans font-semibold flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    Recommended Operational Execution Order
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 font-sans">
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1.5">
                      <span className="font-bold text-emerald-400 font-mono text-xs block">Standard Integration Path</span>
                      <p className="text-slate-300 text-[11px] font-mono leading-relaxed">
                        WF-01/02 &rarr; WF-04 &rarr; WF-05 &rarr; WF-06 &rarr; WF-07 &rarr; (WF-09 / WF-10 / WF-11)
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1.5">
                      <span className="font-bold text-cyan-400 font-mono text-xs block">Canonical Normalization Path</span>
                      <p className="text-slate-300 text-[11px] font-mono leading-relaxed">
                        WF-14 (AI Ingestion) &rarr; WF-03 &rarr; WF-04 &rarr; WF-05 &rarr; WF-06 &rarr; (WF-08 / WF-10 / WF-11)
                      </p>
                    </div>
                  </div>
                </div>

                {/* Product Boundaries */}
                <div className="p-4 bg-slate-900/80 border border-slate-800 rounded-xl space-y-2 text-xs">
                  <h4 className="font-bold text-amber-300 font-mono uppercase text-[11px] tracking-wider flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 text-amber-400" />
                    Current Product Capabilities & Explicit Boundaries
                  </h4>
                  <p className="text-slate-300 text-[11px] leading-relaxed">
                    Semantra is built as a pilot-ready <strong>semantic mapping, review, governance, and reuse workbench</strong> powered by bounded AI guidance. It is <em>not</em> an autonomous production ETL engine, scheduled job orchestrator, connector platform, or graph metadata server.
                  </p>
                </div>
              </div>
            )}

            {/* SECTION 10: ZERO-TRUST SECURITY TRIAD (mTLS + ABAC + HSM) */}
            {activeSection === 'mtls_hsm_security' && (
              <div className="p-6 space-y-6 animate-in fade-in duration-150">
                <div className="border-b border-slate-800 pb-4">
                  <div className="flex items-center gap-2 text-xs font-mono text-indigo-400 uppercase tracking-wider font-semibold">
                    <Fingerprint className="w-4 h-4" />
                    High-Assurance Enterprise B2B Governance
                  </div>
                  <h3 className="text-lg font-bold text-white font-sans mt-1">
                    13. Zero-Trust Security Blueprint: mTLS ➔ ABAC ➔ HSM (Reference)
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    How Semantra eliminates API key leakage, prevents API endpoint proliferation through attribute-based field masking, and guarantees cryptographic non-repudiation for banking, automotive, and ERP integrations.
                  </p>
                </div>

                {/* 3-Step Defense Pipeline Visual Diagram */}
                <div className="p-4 bg-slate-950 border border-indigo-900/60 rounded-xl space-y-3">
                  <span className="text-[10px] font-mono uppercase text-indigo-400 font-bold tracking-wider block">
                    Three-Stage Deterministic Defense Architecture:
                  </span>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-sans">
                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="px-1.5 py-0.5 bg-indigo-500/20 text-indigo-300 font-mono text-[9px] rounded font-bold">
                        LAYER 1: TRANSPORT
                      </span>
                      <h5 className="font-bold text-slate-200 text-xs">Mutual TLS (mTLS)</h5>
                      <p className="text-[11px] text-slate-400">
                        x509 bi-directional handshake against PKI whitelist. Unauthenticated callers terminated at Layer 4/7 with 403 Forbidden.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="px-1.5 py-0.5 bg-amber-500/20 text-amber-300 font-mono text-[9px] rounded font-bold">
                        LAYER 2: APPLICATION
                      </span>
                      <h5 className="font-bold text-slate-200 text-xs">ABAC Field-Level Masking</h5>
                      <p className="text-[11px] text-slate-400">
                        Dynamic Policy Decision Point (PDP) evaluates Role, Region &amp; Limits. Secrets masked (<code className="text-amber-300 text-[10px]">[REDACTED]</code>) without extra endpoints.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-900 border border-slate-800 rounded-lg space-y-1">
                      <span className="px-1.5 py-0.5 bg-emerald-500/20 text-emerald-300 font-mono text-[9px] rounded font-bold">
                        LAYER 3: HARDWARE
                      </span>
                      <h5 className="font-bold text-slate-200 text-xs">HSM Cryptographic Seal</h5>
                      <p className="text-[11px] text-slate-400">
                        SHA-256 digest of cleansed payload is sealed inside tamper-proof hardware for legal non-repudiation and PSD2 compliance.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Core Pillars Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-indigo-500/20 text-indigo-400 flex items-center justify-center font-bold text-xs font-mono">
                        1
                      </div>
                      <h4 className="text-xs font-bold text-slate-200 font-sans">
                        Bi-Directional x509 Mutual TLS (mTLS)
                      </h4>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Instead of relying on static <code className="text-indigo-300">X-API-Key</code> headers or bearer tokens that can be leaked, the API Gateway requires the client to present a client certificate signed by a trusted Enterprise PKI. Connections from unwhitelisted certificate fingerprints are terminated immediately.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-amber-500/20 text-amber-400 flex items-center justify-center font-bold text-xs font-mono">
                        2
                      </div>
                      <h4 className="text-xs font-bold text-slate-200 font-sans">
                        Attribute-Based Access Control (ABAC &amp; Masking)
                      </h4>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Solves the "API Endpoint Proliferation" problem. A single Golden Record endpoint serves Analysts, Operations, and Auditors. If a user lacks permission for sensitive fields (e.g., <code className="text-amber-300">margin_percentage</code>, <code className="text-amber-300">supplier_bank_account</code>), Semantra dynamically redacts those fields with <code className="text-amber-300">[REDACTED_BY_ABAC_POLICY]</code>.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-emerald-500/20 text-emerald-400 flex items-center justify-center font-bold text-xs font-mono">
                        3
                      </div>
                      <h4 className="text-xs font-bold text-slate-200 font-sans">
                        Hardware Security Module (HSM) Signing
                      </h4>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Every filtered payload is normalized, SHA-256 hashed, and cryptographically signed inside an HSM slot (<code className="text-emerald-300">HSM_KEY_SERBIA_PROD_2026</code>). The private signing key never leaves tamper-proof hardware, providing a verifiable legal seal.
                    </p>
                  </div>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                    <div className="flex items-center gap-2">
                      <div className="w-6 h-6 rounded-lg bg-purple-500/20 text-purple-400 flex items-center justify-center font-bold text-xs font-mono">
                        4
                      </div>
                      <h4 className="text-xs font-bold text-slate-200 font-sans">
                        Guaranteed Non-Repudiation (Audit Trail)
                      </h4>
                    </div>
                    <p className="text-slate-400 text-xs leading-relaxed">
                      Prevents transaction denial. If a client transmits a €500,000 disbursement, the cryptographic signature + certificate thumbprint recorded in the <strong>Immutable Audit Trail</strong> provides undeniable legal and technical proof of origin and exact redacted content.
                    </p>
                  </div>
                </div>

                {/* Where to Access in Semantra */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="font-bold text-slate-200 text-xs font-sans flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    How to Test &amp; Use in Semantra
                  </h4>
                  <ul className="space-y-2 text-xs text-slate-300 font-sans">
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span><strong>Interactive Multi-Stage Sandbox:</strong> Open <em>System Config &rarr; 3. Zero-Trust Security (mTLS + ABAC + HSM)</em> to test live client certificates, switch subject roles (Finance Analyst CEE vs Super Auditor), and observe instant field masking and HSM signature generation.</span>
                    </li>
                    <li className="flex items-start gap-2">
                      <Check className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
                      <span><strong>Production Python Pipeline:</strong> In <em>System Config</em>, copy the complete <code className="text-indigo-300">semantra_zero_trust_pipeline.py</code> module with <code className="text-indigo-300">HardwareSecurityModule</code>, <code className="text-indigo-300">ABACPolicyEngine</code>, and <code className="text-indigo-300">mTLSAuthenticationInterceptor</code>.</span>
                    </li>
                  </ul>
                </div>
              </div>
            )}

            {/* SECTION 11: ARCHITECTURE STUDIOS (P0–P2 ENTERPRISE LABS) */}
            {activeSection === 'architecture_studios' && (
              <div className="space-y-6">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-lg font-bold text-white flex items-center gap-2">
                      <Sparkles className="w-5 h-5 text-indigo-400" />
                      12. Enterprise Architecture Studios (P0–P2 Labs)
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/40 rounded font-bold">
                      Enterprise Readiness Labs
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    Dedicated interactive simulation environments designed to validate, harden, and demonstrate five critical enterprise data integration patterns.
                  </p>
                </div>

                {/* Executive Purpose & Architectural Boundary */}
                <div className="p-4 bg-indigo-950/30 border border-indigo-800/50 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-sm font-bold text-indigo-200 flex items-center gap-2 font-mono">
                      <Info className="w-4 h-4 text-indigo-400" />
                      Architectural Demarcation: Control Plane &amp; Compiler vs. Execution Plane
                    </h4>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 rounded font-semibold">
                      Zero Vendor Lock-In
                    </span>
                  </div>
                  
                  <p className="text-slate-300 text-xs leading-relaxed">
                    <strong>Crucial Enterprise Principle:</strong> Semantra is a <strong>Semantic Control Plane and Code-Generation Compiler</strong> — it is <strong>NOT an Execution Engine / Data Plane</strong>. Semantra does not replace or compete with your existing compute engines (<strong>Databricks</strong>, <strong>Snowflake</strong>, <strong>Apache Kafka</strong>, <strong>dbt</strong>, or <strong>Spark</strong>). Instead, Semantra serves as the intelligent design workbench that bridges business semantics and generates tested, production-grade scripts that run natively on the infrastructure you already own.
                  </p>

                  {/* Control Plane vs Execution Plane Comparison Table */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 pt-2 text-[11px] font-mono">
                    <div className="p-3 bg-slate-900/90 border border-indigo-500/30 rounded-lg space-y-1.5">
                      <div className="text-indigo-300 font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-indigo-400" />
                        <span>Semantra (Design &amp; Control Plane)</span>
                      </div>
                      <ul className="text-slate-300 space-y-1 font-sans text-[11px]">
                        <li>• <strong>Where decisions are made:</strong> Canonical glossary, schema mapping, signal scoring, and data stewardship.</li>
                        <li>• <strong>Edge-case simulation:</strong> Interactive sandbox testing on sample payloads (Schema Drift, Coercion, Protobuf).</li>
                        <li>• <strong>Multi-target compiler:</strong> Automatically compiles mapping rules into <code>dbt SQL</code>, <code>PySpark</code>, <code>Pydantic V2</code>, and <code>.proto</code> contracts.</li>
                        <li>• <strong>Zero data storage:</strong> Customer big data never leaves your secure VPC; Semantra operates purely on schemas and sample invariants.</li>
                      </ul>
                    </div>

                    <div className="p-3 bg-slate-900/90 border border-slate-700 rounded-lg space-y-1.5">
                      <div className="text-emerald-400 font-bold uppercase tracking-wider flex items-center gap-1.5">
                        <Server className="w-3.5 h-3.5 text-emerald-400" />
                        <span>Execution Stack (Databricks, Snowflake, Kafka)</span>
                      </div>
                      <ul className="text-slate-300 space-y-1 font-sans text-[11px]">
                        <li>• <strong>Where compute is spent:</strong> Databricks and Spark clusters execute heavy transformations over petabytes of data.</li>
                        <li>• <strong>Analytics warehousing:</strong> Snowflake, BigQuery, and Redshift run the compiled <code>dbt</code> models.</li>
                        <li>• <strong>Distributed streaming:</strong> Apache Kafka &amp; Debezium CDC handle message bus relay with At-Least-Once delivery.</li>
                        <li>• <strong>High-throughput runtime:</strong> API Gateways (Envoy, FastAPI) execute compiled Protobuf &amp; FieldMask adapters at 0.3ms latency.</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* 5 Studios Breakdown Grid */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Layers className="w-4 h-4 text-indigo-400" />
                    Overview of the 5 Architecture Studios &amp; Problem-Solution Matrix
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    {/* Studio 1 */}
                    <div className="p-4 bg-slate-950 border border-slate-800 hover:border-indigo-500/40 rounded-xl space-y-2.5 transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-300 text-xs font-mono flex items-center gap-2">
                          <GitBranch className="w-4 h-4 text-indigo-400" />
                          1. Schema Drift Studio
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] font-mono bg-rose-500/20 text-rose-300 rounded border border-rose-500/30 font-bold">P0 Risk</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Problem:</strong> An upstream partner or provider suddenly sends an unexpected field (e.g., <code className="text-indigo-300 font-mono">tax_exemption_code</code>) or omits a required invariant, breaking downstream pipelines.
                      </p>
                      <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 text-[10px] space-y-1 font-mono text-slate-400">
                        <div><strong className="text-emerald-400">Solution:</strong> Pydantic V2 <code className="text-slate-200">ConfigDict(extra='allow')</code> + Dynamic JSONB Buffer (<code className="text-slate-200">_unmapped_dynamic_attributes</code>).</div>
                        <div><strong className="text-rose-400">Breaking Drift:</strong> Automated Dead Letter Queue (DLQ) quarantine with zero pipeline disruption.</div>
                      </div>
                    </div>

                    {/* Studio 2 */}
                    <div className="p-4 bg-slate-950 border border-slate-800 hover:border-indigo-500/40 rounded-xl space-y-2.5 transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-300 text-xs font-mono flex items-center gap-2">
                          <Code className="w-4 h-4 text-indigo-400" />
                          2. Type Coercion Studio
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] font-mono bg-amber-500/20 text-amber-300 rounded border border-amber-500/30 font-bold">P1 Risk</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Problem:</strong> Heterogeneous and unformatted types from legacy sources (string amounts <code className="text-indigo-300 font-mono">"$14,500.75"</code>, regional European dates <code className="text-indigo-300 font-mono">"31.08.2026"</code>, boolean flags <code className="text-indigo-300 font-mono">"Y"</code>).
                      </p>
                      <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 text-[10px] space-y-1 font-mono text-slate-400">
                        <div><strong className="text-emerald-400">Solution:</strong> Pydantic V2 <code className="text-slate-200">@field_validator(mode='before')</code> + dbt SQL &amp; PySpark transformation layers.</div>
                        <div><strong className="text-cyan-400">Guarantee:</strong> 100% type-safe data normalized to strict types before ERP / Canonical persistence.</div>
                      </div>
                    </div>

                    {/* Studio 3 */}
                    <div className="p-4 bg-slate-950 border border-slate-800 hover:border-indigo-500/40 rounded-xl space-y-2.5 transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-300 text-xs font-mono flex items-center gap-2">
                          <Network className="w-4 h-4 text-indigo-400" />
                          3. Entity Resolution Studio
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] font-mono bg-indigo-500/20 text-indigo-300 rounded border border-indigo-500/30 font-bold">P1 MDM</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Problem:</strong> Duplicate partner and vendor records ingested under naming variations (e.g., <em>"Bosch d.o.o."</em> vs <em>"Robert Bosch Inc."</em>).
                      </p>
                      <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 text-[10px] space-y-1 font-mono text-slate-400">
                        <div><strong className="text-emerald-400">Solution:</strong> Deterministic Tax ID (VAT/PIB) matching + Jaro-Winkler / Levenshtein fuzzy matching.</div>
                        <div><strong className="text-indigo-300">Golden Records:</strong> Automated merge at &ge;90% similarity or Data Steward escalation at 75–89%.</div>
                      </div>
                    </div>

                    {/* Studio 4 */}
                    <div className="p-4 bg-slate-950 border border-slate-800 hover:border-indigo-500/40 rounded-xl space-y-2.5 transition-colors">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-300 text-xs font-mono flex items-center gap-2">
                          <Zap className="w-4 h-4 text-indigo-400" />
                          4. Transactional Outbox Studio
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] font-mono bg-purple-500/20 text-purple-300 rounded border border-purple-500/30 font-bold">P2 Architecture</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Problem:</strong> Dual-Write anomalies in microservices where a database commit succeeds, but event emission to Kafka fails due to network partitions.
                      </p>
                      <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 text-[10px] space-y-1 font-mono text-slate-400">
                        <div><strong className="text-emerald-400">Solution:</strong> Atomic local ACID transaction (outbox table commit) + Debezium CDC log tailing relay.</div>
                        <div><strong className="text-purple-300">Guarantee:</strong> <em>At-Least-Once</em> delivery with zero event loss across distributed systems.</div>
                      </div>
                    </div>

                    {/* Studio 5 */}
                    <div className="p-4 bg-slate-950 border border-slate-800 hover:border-indigo-500/40 rounded-xl space-y-2.5 transition-colors md:col-span-2">
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-indigo-300 text-xs font-mono flex items-center gap-2">
                          <ArrowLeftRight className="w-4 h-4 text-indigo-400" />
                          5. Multi-Protocol Translation Studio
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] font-mono bg-cyan-500/20 text-cyan-300 rounded border border-cyan-500/30 font-bold">P2 Performance</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        <strong>Problem:</strong> Client applications and web dashboards prefer GraphQL for query flexibility (fetching only needed fields), whereas internal microservices and high-throughput systems communicate via binary gRPC/Protobuf. Hand-crafted translation layers create duplication, N+1 query storms, and database over-fetching.
                      </p>
                      <div className="p-2.5 bg-slate-900/90 rounded-lg border border-slate-800 text-[10px] space-y-1 font-mono text-slate-400">
                        <div><strong className="text-emerald-400">Solution:</strong> GraphQL AST parser &rarr; Semantra Canonical Glossary Resolver &rarr; <code className="text-slate-200">google.protobuf.FieldMask</code> dynamic compilation &amp; binary Protobuf dispatch.</div>
                        <div><strong className="text-cyan-400">Guarantee:</strong> 10&times; faster gateway throughput, ~80% network payload reduction, and zero database over-fetching.</div>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Production Code Artifacts Available */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2 text-indigo-400">
                    <Code className="w-4 h-4 text-indigo-400" />
                    Available Production Code Artifacts
                  </h4>
                  <p className="text-slate-400 text-xs leading-relaxed">
                    Each studio includes a dedicated <strong>Production Code &amp; Pipelines</strong> tab with one-click exportable implementations:
                  </p>
                  <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] font-mono text-slate-300">
                    <li className="p-2 bg-slate-900 rounded border border-slate-800 flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Pydantic V2 Model &amp; Validator Modules</span>
                    </li>
                    <li className="p-2 bg-slate-900 rounded border border-slate-800 flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>Protobuf .proto &amp; GraphQL Schema SDL</span>
                    </li>
                    <li className="p-2 bg-slate-900 rounded border border-slate-800 flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>dbt Schema Invariants &amp; SQL Models</span>
                    </li>
                    <li className="p-2 bg-slate-900 rounded border border-slate-800 flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>PySpark DataFrame Streaming Transformations</span>
                    </li>
                    <li className="p-2 bg-slate-900 rounded border border-slate-800 flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>PostgreSQL &amp; SQLite ACID Outbox DDL</span>
                    </li>
                    <li className="p-2 bg-slate-900 rounded border border-slate-800 flex items-center gap-2">
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>FastAPI BFF &amp; FieldMask Gateway Transcoder</span>
                    </li>
                  </ul>
                </div>

                {/* Where to Access */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <h4 className="font-bold text-slate-200 text-xs font-sans flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    How to Access in Semantra
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    In the left navigation sidebar, expand the <strong>Architecture Studios (P0–P2)</strong> accordion menu. Click on any studio to launch its live interactive simulation environment.
                  </p>
                </div>
              </div>
            )}

            {/* SECTION 12: DATA CONTRACTS & GITOPS CI/CD */}
            {activeSection === 'data_contracts_gitops' && (
              <div className="space-y-6">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-xs font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded font-semibold">
                      Enterprise Data Mesh &amp; GitOps Architecture
                    </span>
                    <span className="px-2 py-0.5 text-xs font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded font-semibold">
                      OpenDataContract v2.2.0 Spec
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white mt-1 font-sans">
                    14. Data Contracts (ODC) &amp; CI/CD GitOps Integration
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    How Semantra bridges the gap between semantic design and enterprise deployment pipelines without executing transformation workloads or mutating cloud state directly.
                  </p>
                </div>

                {/* Core Architectural Distinction */}
                <div className="p-4 bg-gradient-to-r from-slate-950 via-indigo-950/40 to-slate-950 border border-indigo-900/60 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2 text-indigo-300">
                    <Shield className="w-4 h-4 text-emerald-400" />
                    The Philosophy: Semantic Control Plane &amp; Contract Hub
                  </h4>
                  <p className="text-slate-300 text-xs leading-relaxed font-sans">
                    In modern Data Mesh ecosystems, <strong>Data Contracts</strong> establish legally binding, machine-readable specifications between domain data producers (e.g., Billing, CRM) and downstream data consumers (e.g., Analytics, Risk AI).
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-[11px] font-sans">
                    <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-800 space-y-1">
                      <strong className="text-emerald-400 font-mono block">What Semantra Does (Design &amp; Governance):</strong>
                      <span className="text-slate-300">
                        Acts as the central semantic compiler. Designs field mappings, defines SLA freshness guarantees, enforces evolution policies (strict/additive), and compiles verified <code>datacontract.yaml</code> and <code>dbt</code> models.
                      </span>
                    </div>
                    <div className="p-3 bg-slate-900/90 rounded-lg border border-slate-800 space-y-1">
                      <strong className="text-indigo-300 font-mono block">What Customer Infrastructure Does (Execution Plane):</strong>
                      <span className="text-slate-300">
                        Customer GitHub/GitLab runners execute CI validation via <code>datacontract-cli</code>, and cloud warehouses (Databricks, Snowflake) run the compiled dbt models over production databases.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Feature 1: OpenDataContract Spec */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 text-indigo-400" />
                    1. OpenDataContract Specification (ODC v2.2.0)
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    Available in <strong>Workspace Step 4 (Durable Output Code Generation)</strong> under the <strong>Data Contract (ODC)</strong> tab:
                  </p>

                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 font-mono text-emerald-400 font-bold">
                        <Clock className="w-4 h-4" />
                        <span>SLA Freshness Policy</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Configurable latency metrics ranging from <em>15m Streaming/Microbatch</em> to <em>Daily batch by 06:00 UTC</em>. Injected directly into the contract SLA block.
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 font-mono text-indigo-300 font-bold">
                        <Sliders className="w-4 h-4" />
                        <span>Schema Evolution Policy</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Enforces breaking change prevention: <strong>strict</strong> (zero breaking changes allowed, DLQ quarantine for drift), <strong>additive_only</strong>, or <strong>compatible</strong>.
                      </p>
                    </div>

                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 font-mono text-cyan-400 font-bold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>Quality Invariants</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Binds Semantra's Great Expectations and dbt test rules (e.g. <code>net_amount &gt;= 0</code>, <code>id unique</code>) into machine-verifiable assertions.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Feature 2: GitOps CI/CD Automation */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <GitPullRequest className="w-4 h-4 text-emerald-400" />
                    2. GitOps &amp; CI/CD Pipeline Automation (One-Click Pull Request)
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    Rather than requiring data engineers to manually copy code or download ZIP files, Semantra integrates directly into the GitOps delivery lifecycle via the <strong>GitOps / CI/CD (PR)</strong> action:
                  </p>

                  <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-mono text-slate-200 font-bold flex items-center gap-2">
                        <FolderGit2 className="w-4 h-4 text-indigo-400" />
                        Automated GitHub Actions CI Workflow: <code>.github/workflows/data_contract_ci.yml</code>
                      </span>
                      <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/20 text-emerald-300 rounded border border-emerald-500/30">
                        Zero-Execution Safe
                      </span>
                    </div>

                    <pre className="p-3 bg-slate-900 border border-slate-800 rounded-lg text-[11px] font-mono text-emerald-400 overflow-x-auto whitespace-pre">
{`jobs:
  verify-data-contract:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
      - name: 1. Validate OpenDataContract v2.2.0 Syntax & Linter
        run: datacontract lint contracts/datacontract.yaml
      - name: 2. Test Contract against Target Schema (Breaking Change Gate)
        run: datacontract test --schema contracts/datacontract.yaml
      - name: 3. Compile dbt Models (Databricks / Snowflake)
        run: dbt compile --project-dir dbt_project/
      - name: 4. Execute Semantra Invariant Assertion Suite
        run: pytest tests/test_transformation_invariants.py`}
                    </pre>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-2 pt-1 text-[11px] text-slate-300 font-sans">
                      <div className="p-2.5 bg-slate-900/80 rounded border border-slate-800">
                        <strong className="text-white block font-mono">1. Multi-Provider:</strong>
                        <span>Supports GitHub, GitLab, and Azure DevOps repository targets.</span>
                      </div>
                      <div className="p-2.5 bg-slate-900/80 rounded border border-slate-800">
                        <strong className="text-white block font-mono">2. Automated PR:</strong>
                        <span>Bundles YAML contracts, dbt models, and schema tests into a clean branch PR.</span>
                      </div>
                      <div className="p-2.5 bg-slate-900/80 rounded border border-slate-800">
                        <strong className="text-white block font-mono">3. Pre-flight Verification:</strong>
                        <span>Demonstrates 3/3 passing CI checks (linter, compiler, and steward signoff).</span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Where to Access */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <h4 className="font-bold text-slate-200 text-xs font-sans flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    How to Access in Semantra
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    Navigate to <strong>Workspace &rarr; Step 4 (Code Output)</strong>. Click on the <strong>Data Contract (ODC)</strong> tab to view and configure SLA/Evolution policies, or click <strong>GitOps / CI/CD (PR)</strong> in the top-right toolbar to open the pipeline generator and create an automated Pull Request.
                  </p>
                </div>
              </div>
            )}

            {/* SECTION 13: BULK INGESTION & AI ENRICHMENT STUDIO */}
            {activeSection === 'import_enrichment_studio' && (
              <div className="space-y-6 animate-in fade-in duration-150">
                <div className="border-b border-slate-800 pb-3">
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 text-xs font-mono bg-purple-500/20 text-purple-300 border border-purple-500/30 rounded font-semibold">
                      Governance Onboarding Hub
                    </span>
                    <span className="px-2 py-0.5 text-xs font-mono bg-emerald-500/20 text-emerald-300 border border-emerald-500/30 rounded font-semibold">
                      Human-in-the-Loop AI Grid
                    </span>
                    <span className="px-2 py-0.5 text-xs font-mono bg-indigo-500/20 text-indigo-300 border border-indigo-500/30 rounded font-semibold">
                      Zero Silent Commits
                    </span>
                  </div>
                  <h3 className="text-lg font-bold text-white mt-1 font-sans flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-purple-400" />
                    7. Bulk Ingestion &amp; AI Enrichment Studio
                  </h3>
                  <p className="text-xs text-slate-400 mt-1 leading-relaxed">
                    Authoritative guide to the high-throughput enterprise catalog onboarding workspace, automated structural gap diagnostics, granular AI enrichment modules, and the interactive pre-commit review grid.
                  </p>
                </div>

                {/* Framing & Purpose */}
                <div className="p-4 bg-gradient-to-r from-slate-950 via-purple-950/30 to-slate-950 border border-purple-900/60 rounded-xl space-y-3">
                  <h4 className="text-xs font-bold text-purple-300 uppercase tracking-wider font-mono flex items-center gap-2">
                    <ShieldCheck className="w-4 h-4 text-emerald-400" />
                    The Onboarding Problem: Why We Built the AI Ingestion Studio
                  </h4>
                  <p className="text-slate-300 text-xs leading-relaxed font-sans">
                    Enterprise organizations adopting Semantra rarely possess complete, pristine data dictionaries. Legacy databases (SAP ECC/S4, Salesforce, Oracle Financials, mainframe flat files) typically have cryptic field names (<code className="text-purple-300 font-mono">KUNNR</code>, <code className="text-purple-300 font-mono">VBELN</code>, <code className="text-purple-300 font-mono">DMBTR</code>), missing or single-word descriptions, and zero domain classification.
                  </p>
                  <p className="text-slate-300 text-xs leading-relaxed font-sans">
                    The <strong>Ingestion &amp; AI Enrichment Studio</strong> bridges this gap: instead of forcing data stewards to manually curate thousands of terms or trusting unverified black-box AI bulk imports, it provides a <strong>deterministic-first, staged 4-phase pipeline</strong> with an interactive review grid where every AI suggestion is inspected, filterable, and reversible prior to durable catalog commit.
                  </p>
                </div>

                {/* 4-Phase Pipeline */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Layers className="w-4 h-4 text-purple-400" />
                    The 4-Phase Staged Ingestion Lifecycle
                  </h4>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
                    {/* Phase 1 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <span className="font-bold text-purple-400 font-mono text-xs flex items-center gap-1.5">
                          <UploadCloud className="w-4 h-4" />
                          Phase 1: Ingest &amp; Staging
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-purple-500/20 text-purple-300 rounded font-mono">Multi-Format Input</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Ingests data from multiple sources without altering the active canonical catalog:
                      </p>
                      <ul className="list-disc list-inside text-slate-400 text-[10px] space-y-1 font-mono">
                        <li><strong>CSV Upload / Paste:</strong> Auto-detects delimiters (comma, tab, semicolon) and column headers.</li>
                        <li><strong>JSON Array:</strong> Parses standard JSON arrays of concept objects.</li>
                        <li><strong>Demo Enterprise Presets:</strong> 1-Click loaders with intentional gaps (SAP ERP Logistics, Salesforce CRM, Healthcare FHIR) for instant evaluation.</li>
                        <li><strong>Target Registry:</strong> Selects target: <em>Canonical Glossary</em> or <em>System Knowledge Rules</em>.</li>
                      </ul>
                    </div>

                    {/* Phase 2 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <span className="font-bold text-cyan-400 font-mono text-xs flex items-center gap-1.5">
                          <Calculator className="w-4 h-4" />
                          Phase 2: Structural Gap Diagnostics
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-cyan-500/20 text-cyan-300 rounded font-mono">Deterministic Health</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Executes deterministic heuristic checks across the staged payload to quantify data quality:
                      </p>
                      <ul className="list-disc list-inside text-slate-400 text-[10px] space-y-1 font-mono">
                        <li><strong>Schema Validation:</strong> Checks required fields (concept name, entity type, data type).</li>
                        <li><strong>Missing Definitions:</strong> Flags empty or placeholder descriptions (&lt; 15 chars).</li>
                        <li><strong>ERP Synonym Absence:</strong> Detects terms lacking standard enterprise aliases.</li>
                        <li><strong>Domain Gaps:</strong> Identifies unclassified or generic &quot;General&quot; business domains.</li>
                        <li><strong>PII Indicators:</strong> Flags potential privacy attributes (email, tax ID, phone, SSN).</li>
                      </ul>
                    </div>

                    {/* Phase 3 */}
                    <div className="p-3.5 bg-slate-950 border border-purple-900/60 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-purple-800/60 pb-2">
                        <span className="font-bold text-emerald-400 font-mono text-xs flex items-center gap-1.5">
                          <Table className="w-4 h-4" />
                          Phase 3: AI Enrichment &amp; Review Grid
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-emerald-500/20 text-emerald-300 rounded font-mono">Interactive Human Gate</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        The central interactive workbench. Allows granular triggering of bounded AI enrichment modules:
                      </p>
                      <ul className="list-disc list-inside text-slate-400 text-[10px] space-y-1 font-mono">
                        <li><strong>Granular AI Controls:</strong> Run all modules or targeted actions (Definitions, Aliases, Domains).</li>
                        <li><strong>Visual AI Diff Badges:</strong> Every enriched field displays a prominent purple <span className="px-1 py-0.2 bg-purple-900 text-purple-300 rounded text-[9px]">AI</span> indicator.</li>
                        <li><strong>Grid Filters:</strong> Instant slicing: <em>All</em>, <em>Gaps Only</em>, <em>AI Enriched Only</em>, <em>Invalid</em>.</li>
                        <li><strong>Row &amp; Bulk Rollback:</strong> Revert any single row or all AI changes with 1-click undo.</li>
                      </ul>
                    </div>

                    {/* Phase 4 */}
                    <div className="p-3.5 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center justify-between border-b border-slate-800 pb-2">
                        <span className="font-bold text-amber-400 font-mono text-xs flex items-center gap-1.5">
                          <ShieldCheck className="w-4 h-4" />
                          Phase 4: Pre-flight &amp; Audit Commit
                        </span>
                        <span className="px-1.5 py-0.5 text-[9px] bg-amber-500/20 text-amber-300 rounded font-mono">Cryptographic Ledger</span>
                      </div>
                      <p className="text-slate-300 text-[11px] leading-relaxed">
                        Final gate before persisting records to the active catalog branch:
                      </p>
                      <ul className="list-disc list-inside text-slate-400 text-[10px] space-y-1 font-mono">
                        <li><strong>Collision Handling:</strong> Select <em>Upsert / Merge</em> (enrich existing), <em>Skip</em>, or <em>Abort</em>.</li>
                        <li><strong>Dry-Run Pre-flight:</strong> Validates target branch compatibility and collision count.</li>
                        <li><strong>Cryptographic SHA-256 Hash:</strong> Generates tamper-evident batch digest (<code className="text-amber-300">sha256:7b92f...</code>).</li>
                        <li><strong>Immutable Audit Log:</strong> Automatically registers batch metadata, row counts, and steward identity.</li>
                      </ul>
                    </div>
                  </div>
                </div>

                {/* Granular AI Modules Matrix */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-purple-400" />
                    Granular AI Enrichment Modules (Bounded Prompt Specification)
                  </h4>
                  <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/80">
                    <table className="w-full text-left border-collapse text-[11px] font-sans">
                      <thead>
                        <tr className="bg-slate-900/90 text-slate-400 font-mono text-[10px] uppercase border-b border-slate-800">
                          <th className="p-2.5">AI Module</th>
                          <th className="p-2.5">Input Context</th>
                          <th className="p-2.5">Output Synthesis</th>
                          <th className="p-2.5">Guardrail &amp; Scope Boundary</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 text-slate-300">
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-purple-400 font-mono">Auto-Enrich All Gaps</td>
                          <td className="p-2.5 text-slate-400">All concept attributes with detected gaps</td>
                          <td className="p-2.5 text-slate-300">Executes all sub-modules sequentially on unfilled fields only.</td>
                          <td className="p-2.5 font-mono text-emerald-400 text-[10px]">Never overwrites existing non-empty steward descriptions.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-indigo-300 font-mono">Generate Definitions</td>
                          <td className="p-2.5 text-slate-400">Concept name, entity type, data type, domain</td>
                          <td className="p-2.5 text-slate-300">Produces clear 1–2 sentence formal enterprise business descriptions.</td>
                          <td className="p-2.5 font-mono text-indigo-300 text-[10px]">Bounded length (30–250 chars). Free of marketing fluff.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-cyan-400 font-mono">Synthesize ERP Aliases</td>
                          <td className="p-2.5 text-slate-400">Standard business concept name</td>
                          <td className="p-2.5 text-slate-300">Discovers SAP table fields (e.g. KUNNR), Salesforce API names (e.g. AccountNumber), and EDI codes.</td>
                          <td className="p-2.5 font-mono text-cyan-400 text-[10px]">Strictly normalized snake_case / uppercase acronym tags.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-emerald-400 font-mono">Align Business Domains</td>
                          <td className="p-2.5 text-slate-400">Concept context and existing catalog taxonomies</td>
                          <td className="p-2.5 text-slate-300">Classifies into standard enterprise taxonomy (Customer, Billing, Logistics, HR, Finance).</td>
                          <td className="p-2.5 font-mono text-emerald-400 text-[10px]">Closed taxonomy matching; prevents taxonomy sprawl.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-blue-400 font-mono">Link Canonical Concepts</td>
                          <td className="p-2.5 text-slate-400">Knowledge rule source/target terms</td>
                          <td className="p-2.5 text-slate-300">Identifies and links related master canonical glossary concepts.</td>
                          <td className="p-2.5 font-mono text-blue-400 text-[10px]">Restricted to registered concepts in the active branch.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-rose-400 font-mono">Detect &amp; Tag PII</td>
                          <td className="p-2.5 text-slate-400">Concept semantics and sample data patterns</td>
                          <td className="p-2.5 text-slate-300">Attaches GDPR / HIPAA privacy compliance tags (PII:EMAIL, PII:FINANCIAL, PII:IDENTIFIER).</td>
                          <td className="p-2.5 font-mono text-rose-400 text-[10px]">Deterministic regex verification + high-sensitivity classifier.</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Zero Data Leakage & Circuit Breaker Architecture */}
                <div className="p-4 bg-slate-950 border border-emerald-900/50 rounded-xl space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-emerald-300 uppercase tracking-wider font-mono flex items-center gap-2">
                      <Shield className="w-4 h-4 text-emerald-400" />
                      Zero Data Leakage &amp; Reliability Safeguards
                    </h4>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/20 text-emerald-300 rounded border border-emerald-500/30">
                      Zero-Trust Privacy
                    </span>
                  </div>
                  <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs font-sans">
                    <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1">
                      <strong className="text-emerald-400 font-mono block">1. Pre-Flight PII Masking:</strong>
                      <span className="text-slate-300 text-[11px] leading-relaxed">
                        Before prompt payloads reach Gemini, regular expression tokenizers sanitize sample customer values, bank IBANs, and national IDs to guarantee zero raw enterprise data leakage.
                      </span>
                    </div>
                    <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1">
                      <strong className="text-amber-400 font-mono block">2. Fault-Tolerant Circuit Breaker:</strong>
                      <span className="text-slate-300 text-[11px] leading-relaxed">
                        If LLM API calls experience latency spikes (&gt;8s) or rate limits, the 3-state circuit breaker trips and falls back to deterministic heuristic synonym dictionaries instantly without crashing the UI.
                      </span>
                    </div>
                    <div className="p-3 bg-slate-900 rounded-lg border border-slate-800 space-y-1">
                      <strong className="text-purple-400 font-mono block">3. Branch Isolation:</strong>
                      <span className="text-slate-300 text-[11px] leading-relaxed">
                        Imports are applied strictly to the selected active branch (<code className="text-purple-300 font-mono">main</code> or sandbox feature branches). Production mappings remain untouched until explicit steward approval.
                      </span>
                    </div>
                  </div>
                </div>

                {/* Where to Access */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <h4 className="font-bold text-slate-200 text-xs font-sans flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-indigo-400" />
                    How to Access in Semantra
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    1. In the main navigation bar, click <strong>Governance &amp; Catalog</strong>.<br />
                    2. In the Governance radio selector, select <strong>Import &amp; AI Studio</strong>.<br />
                    3. Alternatively, in the <strong>Canonical</strong> or <strong>Knowledge</strong> tabs, click the purple <strong>AI Ingestion Studio</strong> quick-action button in the table toolbar to launch the studio directly.
                  </p>
                </div>
              </div>
            )}

            {/* SECTION 14: HITL Execution Console & Safety Gate (WF-15) */}
            {activeSection === 'hitl_execution_console' && (
              <div className="space-y-6">
                <div>
                  <div className="flex items-center gap-2">
                    <h3 className="text-lg font-bold text-white font-sans">
                      4. Human-in-the-Loop (HITL) Execution Console &amp; Destination Preview (WF-15)
                    </h3>
                    <span className="px-2 py-0.5 text-[10px] font-mono bg-emerald-500/10 text-emerald-400 border border-emerald-500/30 rounded font-bold">
                      Zero Unintended Mutations
                    </span>
                  </div>
                  <p className="text-slate-400 text-xs mt-1">
                    Deterministic verification air-gap with live Destination Preview (transformed target values, cell-level error/warning highlights, Clean filter, active mapping legend, and row Inspect breakdown).
                  </p>
                </div>

                {/* Destination Preview Highlight */}
                <div className="p-4 bg-indigo-950/30 border border-indigo-800/50 rounded-xl space-y-1.5 text-[11px] text-indigo-100">
                  <strong className="font-mono uppercase text-[10px] text-indigo-300 block">Destination Preview (v2.0)</strong>
                  <p className="leading-relaxed text-slate-300">
                    Toggle between <strong>Destination</strong>, <strong>Source → Dest</strong>, and <strong>Source</strong> views to verify how real uploaded rows will land after active mappings and transformations (prefixes, tiering, casing, ISO date cast, trim). Swapped columns (e.g. <code className="font-mono text-amber-300">col_4 ← col_5</code>) appear in the legend strip, errors/warnings highlight at the exact cell, and <strong>Inspect</strong> expands a field-by-field breakdown.
                  </p>
                </div>

                {/* 4-Stage Workflow Cards */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <GitBranch className="w-4 h-4 text-emerald-400" />
                    Architectural Workflow (HITL Execution Flow)
                  </h4>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3">
                    <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-indigo-400 font-mono text-xs font-bold">
                        <Zap className="w-4 h-4" />
                        <span>1. Ingest &amp; Dry-Run</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Simulates batch mapping in an isolated memory space. <strong>Zero mutations</strong> occur in customer production databases.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-amber-400 font-mono text-xs font-bold">
                        <AlertTriangle className="w-4 h-4" />
                        <span>2. Exception Engine</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Auto-approves safe records (&ge; 90% match). Automatically isolates low-confidence aliases and schema type violations.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-blue-400 font-mono text-xs font-bold">
                        <Sliders className="w-4 h-4" />
                        <span>3. Human Review</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Data Steward triages only flagged exceptions. Apply to All Similar propagates single decisions across the entire batch.
                      </p>
                    </div>

                    <div className="p-3 bg-slate-950/80 border border-slate-800 rounded-xl space-y-2">
                      <div className="flex items-center gap-2 text-emerald-400 font-mono text-xs font-bold">
                        <ShieldCheck className="w-4 h-4" />
                        <span>4. Verified Commit</span>
                      </div>
                      <p className="text-[11px] text-slate-400 leading-relaxed">
                        Atomic database commit with SHA-256 batch cryptographic seal, digital sign-off, and exportable SOC2/ISO 27001 audit logs.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Key Enterprise Capabilities Table */}
                <div className="space-y-3">
                  <h4 className="text-xs font-bold text-slate-100 uppercase tracking-wider font-mono flex items-center gap-2">
                    <Table className="w-4 h-4 text-emerald-400" />
                    Key Enterprise Incident Resolution Strategies
                  </h4>
                  <div className="overflow-x-auto border border-slate-800 rounded-xl bg-slate-950/60">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead>
                        <tr className="bg-slate-900 border-b border-slate-800 text-slate-400 font-mono text-[10px] uppercase">
                          <th className="p-2.5">Scenario / Challenge</th>
                          <th className="p-2.5">Automated Engine State</th>
                          <th className="p-2.5 text-emerald-400">HITL Resolution Action</th>
                          <th className="p-2.5">Long-Term Impact</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-slate-800/60 font-sans text-slate-300">
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-slate-200 font-mono">Repeated Unknown Alias</td>
                          <td className="p-2.5 text-slate-400">Flagged as &quot;Needs Review&quot; across 350 customer invoices.</td>
                          <td className="p-2.5 text-emerald-300 font-medium">Steward maps alias once and clicks <strong>&quot;Apply to All Similar&quot;</strong>.</td>
                          <td className="p-2.5 text-slate-400 font-mono text-[10px]">Decision cached in Semantic Cache; future batches auto-map.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-slate-200 font-mono">Malformed Payload / Bad Date</td>
                          <td className="p-2.5 text-amber-400">Flagged as &quot;Blocked Exception&quot; (e.g. 2026/13/45).</td>
                          <td className="p-2.5 text-blue-300 font-medium">Inline edit to correct date directly in the grid, or send to <strong>Dead-Letter Queue (DLQ)</strong>.</td>
                          <td className="p-2.5 text-slate-400 font-mono text-[10px]">Remaining 1,499 records execute atomically without failing the pipeline.</td>
                        </tr>
                        <tr className="hover:bg-slate-900/40">
                          <td className="p-2.5 font-semibold text-slate-200 font-mono">Regulatory / SOC2 Audit</td>
                          <td className="p-2.5 text-slate-400">Autonomous black-box AI changes are rejected by enterprise auditors.</td>
                          <td className="p-2.5 text-purple-300 font-medium">Steward enters Digital Sign-Off (Name, Role, Rationale) with SHA-256 seal.</td>
                          <td className="p-2.5 text-slate-400 font-mono text-[10px]">Produces 100% compliant JSON audit report (EU AI Act Art. 14).</td>
                        </tr>
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Where to Access */}
                <div className="p-4 bg-slate-950 border border-slate-800 rounded-xl space-y-2">
                  <h4 className="font-bold text-slate-200 text-xs font-sans flex items-center gap-2">
                    <Sliders className="w-4 h-4 text-emerald-400" />
                    How to Access HITL Console in Semantra
                  </h4>
                  <p className="text-xs text-slate-400 leading-relaxed font-sans">
                    1. <strong>Workspace Pipeline Step 6</strong>: Complete Step 4 (Code Output) or Step 5 (BA Report), then click <strong>6. HITL Execution</strong> in the sub-step toolbar.<br />
                    2. <strong>Code Output Quick Launch</strong>: In Step 4 (Code Output), click the blue <strong>[ ⚡ HITL Batch Execution (Step 6) ]</strong> button in the top action bar.<br />
                    3. <strong>Architecture Studios Sidebar</strong>: Click <strong>HITL Execution Console</strong> directly under the Architecture Studios section in the left sidebar navigation.
                  </p>
                </div>
              </div>
            )}

          </div>

        </div>

        {/* Footer */}
        <div className="px-6 py-3 bg-slate-950 border-t border-slate-800 flex items-center justify-between text-[11px] text-slate-500 font-mono shrink-0">
          <span>Semantra v2.0 Enterprise Workbench • Auth/RBAC, HITL Destination Preview &amp; Governed MCP</span>
          <button 
            onClick={onClose}
            className="px-4 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-lg font-sans font-semibold text-xs transition-colors cursor-pointer"
          >
            Close Help Guide
          </button>
        </div>

      </div>
    </div>
  );
};

