import React, { useState } from 'react';
import { ShieldCheck, Lock, UserPlus, LogIn, AlertCircle, KeyRound } from 'lucide-react';
import { EffectiveAuthProfile, parseAuthJson } from '../utils/authClient';

interface LoginScreenProps {
  setupRequired: boolean;
  envConfigured: boolean;
  onAuthenticated: (token: string, profile: EffectiveAuthProfile) => void;
  sessionNotice?: string | null;
}

export const LoginScreen: React.FC<LoginScreenProps> = ({
  setupRequired,
  envConfigured,
  onAuthenticated,
  sessionNotice,
}) => {
  const [username, setUsername] = useState(setupRequired ? 'admin' : '');
  const [displayName, setDisplayName] = useState(setupRequired ? 'Administrator' : '');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedUser = username.trim().toLowerCase();
    if (!trimmedUser) {
      setError('Please enter a username.');
      return;
    }
    if (password.length < (setupRequired ? 8 : 1)) {
      setError(setupRequired ? 'Password must be at least 8 characters long.' : 'Please enter your password.');
      return;
    }
    if (setupRequired && password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setIsSubmitting(true);
    try {
      const endpoint = setupRequired ? '/api/auth/setup' : '/api/auth/login';
      const payload = setupRequired
        ? { username: trimmedUser, password, displayName: displayName.trim() || 'Administrator' }
        : { username: trimmedUser, password };

      const res = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
      const data = await parseAuthJson<{ token: string; profile: EffectiveAuthProfile }>(
        res,
        setupRequired ? 'Initial setup failed' : 'Sign-in failed'
      );
      setPassword('');
      setConfirmPassword('');
      onAuthenticated(data.token, data.profile);
    } catch (err: any) {
      setError(err?.message || 'Unable to authenticate. Please try again.');
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen soft-slate-canvas flex items-center justify-center p-6 font-sans text-slate-800">
      <div className="w-full max-w-md space-y-6">
        {/* Brand Header */}
        <div className="text-center space-y-2">
          <div className="inline-flex items-center justify-center w-12 h-12 rounded-xl bg-slate-900 text-emerald-400 font-bold text-xl shadow-md border border-slate-700">
            S
          </div>
          <div>
            <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Semantra</h1>
            <p className="text-xs font-mono uppercase tracking-widest text-slate-500 mt-0.5">
              v2.0 Governed Workbench
            </p>
          </div>
        </div>

        {/* Auth Card */}
        <div className="bg-white border border-slate-200 rounded-2xl shadow-sm p-7 space-y-5">
          <div className="space-y-1">
            <div className="inline-flex items-center gap-1.5 text-[11px] font-mono uppercase font-semibold text-indigo-700">
              {setupRequired ? (
                <>
                  <KeyRound className="w-3.5 h-3.5" />
                  <span>First-Run Setup</span>
                </>
              ) : (
                <>
                  <Lock className="w-3.5 h-3.5" />
                  <span>Role-Based Access</span>
                </>
              )}
            </div>
            <h2 className="text-lg font-bold text-slate-900">
              {setupRequired ? 'Create Administrator Account' : 'Sign in to Semantra'}
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              {setupRequired
                ? 'Set the initial admin username and password. Once claimed, this setup screen locks automatically and you can create Steward, Analyst, and Viewer demo accounts inside Governance → Users & Roles.'
                : 'Enter your assigned username and password. Your visible screens and permitted MCP access levels are enforced by the server.'}
            </p>
          </div>

          {sessionNotice && (
            <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
              <span>{sessionNotice}</span>
            </div>
          )}

          {error && (
            <div className="p-3 rounded-lg bg-rose-50 border border-rose-200 text-xs text-rose-800 flex items-start gap-2">
              <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="semantra-username" className="block text-xs font-semibold text-slate-700">
                Username
              </label>
              <input
                id="semantra-username"
                type="text"
                autoComplete="username"
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="e.g. admin"
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-slate-900"
                required
              />
            </div>

            {setupRequired && (
              <div className="space-y-1.5">
                <label htmlFor="semantra-displayname" className="block text-xs font-semibold text-slate-700">
                  Display Name
                </label>
                <input
                  id="semantra-displayname"
                  type="text"
                  value={displayName}
                  onChange={(e) => setDisplayName(e.target.value)}
                  placeholder="Administrator"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-slate-900"
                />
              </div>
            )}

            <div className="space-y-1.5">
              <label htmlFor="semantra-password" className="block text-xs font-semibold text-slate-700">
                Password
              </label>
              <input
                id="semantra-password"
                type="password"
                autoComplete={setupRequired ? 'new-password' : 'current-password'}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder={setupRequired ? 'Minimum 8 characters' : 'Enter your password'}
                className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-slate-900"
                required
              />
            </div>

            {setupRequired && (
              <div className="space-y-1.5">
                <label htmlFor="semantra-confirm-password" className="block text-xs font-semibold text-slate-700">
                  Confirm Password
                </label>
                <input
                  id="semantra-confirm-password"
                  type="password"
                  autoComplete="new-password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  placeholder="Re-enter password"
                  className="w-full px-3.5 py-2.5 text-sm bg-slate-50 border border-slate-200 rounded-lg focus:outline-none focus:ring-2 focus:ring-indigo-500/30 focus:border-indigo-500 text-slate-900"
                  required
                />
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="w-full py-2.5 px-4 bg-slate-900 hover:bg-slate-800 disabled:opacity-50 text-white text-sm font-semibold rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              {setupRequired ? (
                <>
                  <UserPlus className="w-4 h-4 text-emerald-400" />
                  <span>{isSubmitting ? 'Creating Admin...' : 'Initialize Admin & Enter'}</span>
                </>
              ) : (
                <>
                  <LogIn className="w-4 h-4 text-emerald-400" />
                  <span>{isSubmitting ? 'Signing In...' : 'Sign In'}</span>
                </>
              )}
            </button>
          </form>

          <div className="pt-3 border-t border-slate-100 flex items-start gap-2 text-[11px] text-slate-500 leading-relaxed">
            <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
            <span>
              {envConfigured
                ? 'Accounts are managed via server environment variables. Session tokens remain in memory only.'
                : 'Demo mode uses hashed credentials in server memory. For persistent accounts across Vercel cold starts, set SEMANTRA_ADMIN_PASSWORD or SEMANTRA_DEMO_USERS.'}
            </span>
          </div>
        </div>

        {/* Role Reference Footer */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-center">
          {[
            { role: 'Admin', desc: 'All screens + MCP' },
            { role: 'Steward', desc: 'Governance + MCP' },
            { role: 'Analyst', desc: 'Analyst MCP only' },
            { role: 'Viewer', desc: 'Read-only + Restricted' },
          ].map((item) => (
            <div key={item.role} className="bg-white/70 border border-slate-200 rounded-lg px-2 py-2">
              <div className="text-[11px] font-bold text-slate-800">{item.role}</div>
              <div className="text-[10px] text-slate-500 mt-0.5">{item.desc}</div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};
