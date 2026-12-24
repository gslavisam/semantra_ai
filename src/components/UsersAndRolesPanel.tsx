import React, { useEffect, useState } from 'react';
import {
  Users,
  ShieldCheck,
  UserPlus,
  Trash2,
  Eye,
  Save,
  RefreshCw,
  AlertCircle,
  CheckCircle2,
  Lock,
  Info,
} from 'lucide-react';
import {
  ALL_APP_ROLES,
  ALL_MCP_ROLES,
  APP_ROLE_LABELS,
  APP_TAB_CATALOG,
  AppRole,
  AuthUserPublic,
  MCP_ROLE_LABELS,
  McpRole,
  RolePolicy,
  authFetch,
  parseAuthJson,
} from '../utils/authClient';

interface UsersAndRolesPanelProps {
  currentUsername: string;
  onPreviewRole: (role: AppRole) => Promise<void>;
  onPolicyUpdated: () => Promise<void>;
}

export const UsersAndRolesPanel: React.FC<UsersAndRolesPanelProps> = ({
  currentUsername,
  onPreviewRole,
  onPolicyUpdated,
}) => {
  const [policies, setPolicies] = useState<Record<AppRole, RolePolicy> | null>(null);
  const [users, setUsers] = useState<AuthUserPublic[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSavingPolicy, setIsSavingPolicy] = useState(false);
  const [isSavingUser, setIsSavingUser] = useState(false);
  const [previewingRole, setPreviewingRole] = useState<AppRole | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  // Add / edit user form
  const [newUsername, setNewUsername] = useState('');
  const [newDisplayName, setNewDisplayName] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [newRole, setNewRole] = useState<AppRole>('analyst');
  const [newMcpOverride, setNewMcpOverride] = useState<'policy' | McpRole[]>('policy');

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [polRes, usrRes] = await Promise.all([
        authFetch('/api/auth/policy'),
        authFetch('/api/auth/users'),
      ]);
      const polData = await parseAuthJson<{ policies: Record<AppRole, RolePolicy> }>(
        polRes,
        'Failed to load role policies'
      );
      const usrData = await parseAuthJson<{ users: AuthUserPublic[] }>(
        usrRes,
        'Failed to load users'
      );
      setPolicies(polData.policies);
      setUsers(usrData.users);
    } catch (err: any) {
      setError(err?.message || 'Failed to load access control data.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, []);

  const flashNotice = (msg: string) => {
    setNotice(msg);
    setTimeout(() => setNotice(null), 4000);
  };

  const toggleTabForRole = (role: AppRole, tabId: string) => {
    if (!policies) return;
    if (role === 'admin' && tabId === 'admin') return; // Prevent admin lockout
    setPolicies((prev) => {
      if (!prev) return prev;
      const current = prev[role];
      const hasTab = current.allowedTabs.includes(tabId);
      const nextTabs = hasTab
        ? current.allowedTabs.filter((t) => t !== tabId)
        : [...current.allowedTabs, tabId];
      if (nextTabs.length === 0) return prev;
      return {
        ...prev,
        [role]: { ...current, allowedTabs: nextTabs },
      };
    });
  };

  const toggleMcpRoleForRole = (role: AppRole, mcpRole: McpRole) => {
    if (!policies) return;
    setPolicies((prev) => {
      if (!prev) return prev;
      const current = prev[role];
      const hasRole = current.allowedMcpRoles.includes(mcpRole);
      const nextMcp = hasRole
        ? current.allowedMcpRoles.filter((m) => m !== mcpRole)
        : [...current.allowedMcpRoles, mcpRole];
      if (nextMcp.length === 0) return prev;
      const nextDefault = nextMcp.includes(current.defaultMcpRole)
        ? current.defaultMcpRole
        : nextMcp[0];
      return {
        ...prev,
        [role]: {
          ...current,
          allowedMcpRoles: nextMcp,
          defaultMcpRole: nextDefault,
        },
      };
    });
  };

  const setDefaultMcpForRole = (role: AppRole, mcpRole: McpRole) => {
    setPolicies((prev) => {
      if (!prev) return prev;
      const current = prev[role];
      const nextAllowed = current.allowedMcpRoles.includes(mcpRole)
        ? current.allowedMcpRoles
        : [...current.allowedMcpRoles, mcpRole];
      return {
        ...prev,
        [role]: {
          ...current,
          allowedMcpRoles: nextAllowed,
          defaultMcpRole: mcpRole,
        },
      };
    });
  };

  const toggleCanEditForRole = (role: AppRole) => {
    if (role === 'admin') return;
    setPolicies((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        [role]: { ...prev[role], canEdit: !prev[role].canEdit },
      };
    });
  };

  const handleSavePolicies = async () => {
    if (!policies) return;
    setIsSavingPolicy(true);
    setError(null);
    try {
      const res = await authFetch('/api/auth/policy', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ policies }),
      });
      const data = await parseAuthJson<{ policies: Record<AppRole, RolePolicy> }>(
        res,
        'Failed to save role policies'
      );
      setPolicies(data.policies);
      await onPolicyUpdated();
      flashNotice('Role visibility matrix & MCP permissions updated.');
    } catch (err: any) {
      setError(err?.message || 'Failed to save policies.');
    } finally {
      setIsSavingPolicy(false);
    }
  };

  const handleUpsertUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsSavingUser(true);
    try {
      const payload: Record<string, unknown> = {
        username: newUsername.trim().toLowerCase(),
        displayName: newDisplayName.trim() || newUsername.trim(),
        password: newPassword,
        role: newRole,
      };
      if (Array.isArray(newMcpOverride) && newMcpOverride.length > 0) {
        payload.allowedMcpRoles = newMcpOverride;
        payload.defaultMcpRole = newMcpOverride[0];
      }
      const res = await authFetch('/api/auth/users', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await parseAuthJson<{ user: AuthUserPublic; users: AuthUserPublic[] }>(
        res,
        'Failed to save user'
      );
      setUsers(data.users);
      setNewUsername('');
      setNewDisplayName('');
      setNewPassword('');
      setNewMcpOverride('policy');
      flashNotice(`Account '${data.user.username}' saved with role '${data.user.role}'.`);
    } catch (err: any) {
      setError(err?.message || 'Failed to create or update user.');
    } finally {
      setIsSavingUser(false);
    }
  };

  const handleDeleteUser = async (username: string) => {
    setError(null);
    try {
      const res = await authFetch(`/api/auth/users/${encodeURIComponent(username)}`, {
        method: 'DELETE',
      });
      const data = await parseAuthJson<{ users: AuthUserPublic[] }>(
        res,
        'Failed to delete user'
      );
      setUsers(data.users);
      flashNotice(`Account '${username}' removed.`);
    } catch (err: any) {
      setError(err?.message || 'Failed to remove user.');
    }
  };

  const handlePreview = async (role: AppRole) => {
    setPreviewingRole(role);
    setError(null);
    try {
      await onPreviewRole(role);
    } catch (err: any) {
      setError(err?.message || 'Failed to switch preview role.');
    } finally {
      setPreviewingRole(null);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white border border-slate-200 rounded-xl p-8 flex items-center justify-center gap-2 text-xs text-slate-500">
        <RefreshCw className="w-4 h-4 animate-spin text-indigo-500" />
        <span>Loading users and role access policies...</span>
      </div>
    );
  }

  const coreTabs = APP_TAB_CATALOG.filter((t) => t.group === 'Core Workbench');
  const studioTabs = APP_TAB_CATALOG.filter((t) => t.group === 'Architecture Studios');

  return (
    <div className="space-y-6 pt-2">
      {/* Intro & Quick Preview Strip */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
        <div className="space-y-1 max-w-2xl">
          <div className="flex items-center gap-2">
            <Users className="w-4 h-4 text-indigo-600" />
            <h3 className="text-sm font-bold text-slate-900">Users, Role Visibility &amp; MCP Access Control</h3>
          </div>
          <p className="text-xs text-slate-600 leading-relaxed">
            Configure which screens and MCP Gateway personas each role can access. Enforcement runs on both the Express/Vercel backend (<code className="font-mono text-[11px] bg-slate-100 px-1 rounded">403</code> on unauthorized persona requests) and the navigation shell.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <span className="text-[11px] font-mono text-slate-500 mr-1">Preview as:</span>
          {(['steward', 'analyst', 'viewer'] as AppRole[]).map((role) => (
            <button
              key={role}
              type="button"
              disabled={previewingRole !== null}
              onClick={() => handlePreview(role)}
              className="px-3 py-1.5 bg-slate-100 hover:bg-slate-200 border border-slate-200 text-slate-800 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5 text-indigo-600" />
              <span>{previewingRole === role ? 'Switching...' : APP_ROLE_LABELS[role]}</span>
            </button>
          ))}
        </div>
      </div>

      {/* Deployment Note */}
      <div className="bg-amber-50/70 border border-amber-200 rounded-xl p-3.5 flex items-start gap-2.5 text-xs text-amber-900">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <div className="leading-relaxed">
          <strong>Demo storage mode:</strong> Accounts and matrix edits made here live in server memory and reset on server restart or Vercel cold start. To make accounts permanent on Vercel, define <code className="font-mono text-[11px] bg-amber-100 px-1 rounded">SEMANTRA_ADMIN_PASSWORD</code> or <code className="font-mono text-[11px] bg-amber-100 px-1 rounded">SEMANTRA_DEMO_USERS</code> (JSON array) in Environment Variables.
        </div>
      </div>

      {error && (
        <div className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {notice && (
        <div className="p-3.5 rounded-xl bg-emerald-50 border border-emerald-200 text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {/* Role Visibility Matrix */}
      {policies && (
        <div className="bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex flex-wrap items-center justify-between gap-3">
            <div>
              <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
                <ShieldCheck className="w-4 h-4 text-emerald-600" />
                <span>Role Visibility &amp; MCP Permission Matrix</span>
              </h4>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Check which screens appear in the sidebar and which MCP personas each role may assume.
              </p>
            </div>
            <button
              type="button"
              disabled={isSavingPolicy}
              onClick={handleSavePolicies}
              className="px-4 py-2 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors cursor-pointer"
            >
              <Save className="w-3.5 h-3.5 text-emerald-400" />
              <span>{isSavingPolicy ? 'Saving...' : 'Save Policy'}</span>
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[11px] font-mono uppercase text-slate-500">
                  <th className="py-3 px-4 font-semibold">Screen / Capability</th>
                  {ALL_APP_ROLES.map((role) => (
                    <th key={role} className="py-3 px-4 text-center font-semibold text-slate-700">
                      {APP_ROLE_LABELS[role]}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                <tr className="bg-slate-50/50">
                  <td colSpan={5} className="py-1.5 px-4 text-[10px] font-mono uppercase font-bold text-slate-500 tracking-wider">
                    Core Workbench Tabs
                  </td>
                </tr>
                {coreTabs.map((tab) => (
                  <tr key={tab.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 font-medium text-slate-800">
                      {tab.label}
                      <span className="ml-2 text-[10px] font-mono text-slate-400">{tab.id}</span>
                    </td>
                    {ALL_APP_ROLES.map((role) => {
                      const checked = policies[role].allowedTabs.includes(tab.id);
                      const locked = role === 'admin' && tab.id === 'admin';
                      return (
                        <td key={role} className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            disabled={locked}
                            onChange={() => toggleTabForRole(role, tab.id)}
                            className="w-4 h-4 accent-indigo-600 cursor-pointer disabled:opacity-50"
                            title={locked ? 'Admin must keep Governance access' : `${APP_ROLE_LABELS[role]}: ${tab.label}`}
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}

                <tr className="bg-slate-50/50">
                  <td colSpan={5} className="py-1.5 px-4 text-[10px] font-mono uppercase font-bold text-slate-500 tracking-wider">
                    Architecture Studios
                  </td>
                </tr>
                {studioTabs.map((tab) => (
                  <tr key={tab.id} className="hover:bg-slate-50/60">
                    <td className="py-2.5 px-4 font-medium text-slate-800">
                      {tab.label}
                      <span className="ml-2 text-[10px] font-mono text-slate-400">{tab.id}</span>
                    </td>
                    {ALL_APP_ROLES.map((role) => {
                      const checked = policies[role].allowedTabs.includes(tab.id);
                      return (
                        <td key={role} className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleTabForRole(role, tab.id)}
                            className="w-4 h-4 accent-indigo-600 cursor-pointer"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}

                <tr className="bg-indigo-50/50">
                  <td colSpan={5} className="py-1.5 px-4 text-[10px] font-mono uppercase font-bold text-indigo-700 tracking-wider">
                    MCP Gateway Allowed Personas (Enforced Server-Side)
                  </td>
                </tr>
                {ALL_MCP_ROLES.map((mcpRole) => (
                  <tr key={mcpRole} className="hover:bg-indigo-50/30">
                    <td className="py-2.5 px-4 font-medium text-slate-800">
                      MCP: {MCP_ROLE_LABELS[mcpRole]}
                      <span className="ml-2 text-[10px] font-mono text-slate-400">{mcpRole}</span>
                    </td>
                    {ALL_APP_ROLES.map((role) => {
                      const checked = policies[role].allowedMcpRoles.includes(mcpRole);
                      return (
                        <td key={role} className="py-2.5 px-4 text-center">
                          <input
                            type="checkbox"
                            checked={checked}
                            onChange={() => toggleMcpRoleForRole(role, mcpRole)}
                            className="w-4 h-4 accent-emerald-600 cursor-pointer"
                          />
                        </td>
                      );
                    })}
                  </tr>
                ))}

                <tr className="bg-slate-50/60">
                  <td className="py-2.5 px-4 font-semibold text-slate-800">Default MCP Persona</td>
                  {ALL_APP_ROLES.map((role) => (
                    <td key={role} className="py-2.5 px-3 text-center">
                      <select
                        value={policies[role].defaultMcpRole}
                        onChange={(e) => setDefaultMcpForRole(role, e.target.value as McpRole)}
                        className="px-2 py-1 text-[11px] bg-white border border-slate-200 rounded-md text-slate-700"
                      >
                        {policies[role].allowedMcpRoles.map((m) => (
                          <option key={m} value={m}>
                            {MCP_ROLE_LABELS[m]}
                          </option>
                        ))}
                      </select>
                    </td>
                  ))}
                </tr>

                <tr>
                  <td className="py-2.5 px-4 font-semibold text-slate-800">Allow Edit / Write Actions</td>
                  {ALL_APP_ROLES.map((role) => (
                    <td key={role} className="py-2.5 px-4 text-center">
                      <input
                        type="checkbox"
                        checked={policies[role].canEdit}
                        disabled={role === 'admin'}
                        onChange={() => toggleCanEditForRole(role)}
                        className="w-4 h-4 accent-indigo-600 cursor-pointer disabled:opacity-50"
                      />
                    </td>
                  ))}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Demo Users Management */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Create / Update User Form */}
        <form
          onSubmit={handleUpsertUser}
          className="bg-white border border-slate-200 rounded-xl p-5 space-y-4 h-fit"
        >
          <h4 className="text-sm font-bold text-slate-900 flex items-center gap-2">
            <UserPlus className="w-4 h-4 text-indigo-600" />
            <span>Add or Update Demo User</span>
          </h4>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-700">Username</label>
            <input
              type="text"
              value={newUsername}
              onChange={(e) => setNewUsername(e.target.value)}
              placeholder="e.g. ana.analyst"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
              required
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-700">Display Name</label>
            <input
              type="text"
              value={newDisplayName}
              onChange={(e) => setNewDisplayName(e.target.value)}
              placeholder="e.g. Ana (Data Analyst)"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-700">Password (min 8 chars)</label>
            <input
              type="password"
              value={newPassword}
              onChange={(e) => setNewPassword(e.target.value)}
              placeholder="Required for new user"
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-[11px] font-semibold text-slate-700">Application Role</label>
            <select
              value={newRole}
              onChange={(e) => setNewRole(e.target.value as AppRole)}
              className="w-full px-3 py-2 text-xs bg-slate-50 border border-slate-200 rounded-lg"
            >
              {ALL_APP_ROLES.map((r) => (
                <option key={r} value={r}>
                  {APP_ROLE_LABELS[r]}
                </option>
              ))}
            </select>
          </div>

          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-slate-700">MCP Access Override</label>
            <div className="flex items-center gap-3 text-[11px] text-slate-600">
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="radio"
                  checked={newMcpOverride === 'policy'}
                  onChange={() => setNewMcpOverride('policy')}
                />
                <span>Use Role Default</span>
              </label>
              <label className="flex items-center gap-1 cursor-pointer">
                <input
                  type="radio"
                  checked={Array.isArray(newMcpOverride)}
                  onChange={() => setNewMcpOverride(['restricted_user'])}
                />
                <span>Custom</span>
              </label>
            </div>
            {Array.isArray(newMcpOverride) && (
              <div className="flex flex-wrap gap-2 pt-1">
                {ALL_MCP_ROLES.map((m) => {
                  const active = newMcpOverride.includes(m);
                  return (
                    <button
                      key={m}
                      type="button"
                      onClick={() => {
                        const next = active
                          ? newMcpOverride.filter((x) => x !== m)
                          : [...newMcpOverride, m];
                        if (next.length > 0) setNewMcpOverride(next);
                      }}
                      className={`px-2 py-1 rounded text-[10px] font-mono border cursor-pointer ${
                        active
                          ? 'bg-emerald-50 border-emerald-300 text-emerald-800 font-semibold'
                          : 'bg-slate-50 border-slate-200 text-slate-500'
                      }`}
                    >
                      {m}
                    </button>
                  );
                })}
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={isSavingUser}
            className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 disabled:opacity-50 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
          >
            {isSavingUser ? 'Saving...' : 'Save Account'}
          </button>
        </form>

        {/* Existing Users Table */}
        <div className="lg:col-span-2 bg-white border border-slate-200 rounded-xl overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
            <h4 className="text-sm font-bold text-slate-900">Active Accounts ({users.length})</h4>
            <button
              type="button"
              onClick={loadData}
              className="text-xs text-slate-500 hover:text-slate-800 flex items-center gap-1 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Refresh</span>
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-xs text-left border-collapse">
              <thead>
                <tr className="bg-slate-50 border-b border-slate-200 text-[10px] font-mono uppercase text-slate-500">
                  <th className="py-2.5 px-4">User</th>
                  <th className="py-2.5 px-4">Role</th>
                  <th className="py-2.5 px-4">MCP Access</th>
                  <th className="py-2.5 px-4">Source</th>
                  <th className="py-2.5 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {users.map((u) => {
                  const mcpList = u.allowedMcpRoles || policies?.[u.role]?.allowedMcpRoles || [];
                  const isEnv = u.source === 'env';
                  const isSelf = u.username === currentUsername;
                  return (
                    <tr key={u.username} className="hover:bg-slate-50/50">
                      <td className="py-3 px-4">
                        <div className="font-semibold text-slate-900">{u.displayName}</div>
                        <div className="text-[11px] font-mono text-slate-500">{u.username}</div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="px-2 py-0.5 rounded bg-slate-100 text-slate-800 font-mono text-[11px] font-semibold">
                          {u.role}
                        </span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="flex flex-wrap gap-1">
                          {mcpList.map((m) => (
                            <span
                              key={m}
                              className="px-1.5 py-0.5 rounded bg-emerald-50 border border-emerald-200 text-emerald-800 font-mono text-[10px]"
                            >
                              {m}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="py-3 px-4">
                        <span className="inline-flex items-center gap-1 text-[10px] font-mono text-slate-500">
                          {isEnv && <Lock className="w-3 h-3 text-amber-600" />}
                          {u.source}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        {isEnv || isSelf ? (
                          <span className="text-[10px] text-slate-400 font-mono">
                            {isEnv ? 'env-locked' : 'active'}
                          </span>
                        ) : (
                          <button
                            type="button"
                            onClick={() => handleDeleteUser(u.username)}
                            className="p-1.5 text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                            title={`Delete ${u.username}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
