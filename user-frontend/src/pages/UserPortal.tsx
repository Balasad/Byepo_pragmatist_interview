import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import { Navbar } from '../components/Navbar';
import { Search, HelpCircle, CheckCircle2, AlertTriangle, Building2, Flame } from 'lucide-react';

export const UserPortal: React.FC = () => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [email, setEmail] = useState<string | null>(localStorage.getItem('email'));
  const [role, setRole] = useState<'SUPER_ADMIN' | 'ORG_ADMIN' | 'END_USER' | null>(
    localStorage.getItem('role') as any
  );
  const [orgId, setOrgId] = useState<string | null>(localStorage.getItem('orgId'));
  const [orgName, setOrgName] = useState<string | null>(localStorage.getItem('orgName'));

  // View states
  const [isLogin, setIsLogin] = useState(true);

  // Auth Form states
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authOrgId, setAuthOrgId] = useState(''); // Only for signup

  // Check Form states
  const [flagKeyInput, setFlagKeyInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [checkResult, setCheckResult] = useState<{
    key: string;
    enabled: boolean;
    hasChecked: boolean;
  } | null>(null);

  // App data states
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/user/login' : '/api/auth/user/signup';
    const body = isLogin
      ? { email: authEmail, password: authPassword }
      : { email: authEmail, password: authPassword, organizationId: authOrgId };

    const res = await apiRequest<{ token: string; user: { id: string; email: string; role: any; organizationId: string; organizationName?: string } }>(
      endpoint,
      'POST',
      body
    );

    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      if (isLogin) {
        const { token: jwtToken, user } = res.data;
        localStorage.setItem('token', jwtToken);
        localStorage.setItem('email', user.email);
        localStorage.setItem('role', user.role);
        localStorage.setItem('orgId', user.organizationId);
        localStorage.setItem('orgName', user.organizationName || 'My Organization');

        setToken(jwtToken);
        setEmail(user.email);
        setRole(user.role);
        setOrgId(user.organizationId);
        setOrgName(user.organizationName || 'My Organization');
        setSuccessMsg('Logged in successfully!');
        setTimeout(() => setSuccessMsg(null), 3000);
      } else {
        setSuccessMsg('Signed up successfully! Please log in.');
        setIsLogin(true);
        setAuthPassword('');
        setTimeout(() => setSuccessMsg(null), 4000);
      }
    }
  };

  const handleLogout = () => {
    localStorage.removeItem('token');
    localStorage.removeItem('email');
    localStorage.removeItem('role');
    localStorage.removeItem('orgId');
    localStorage.removeItem('orgName');

    setToken(null);
    setEmail(null);
    setRole(null);
    setOrgId(null);
    setOrgName(null);
    setCheckResult(null);
  };

  const handleCheckFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!flagKeyInput.trim() || !token) return;

    setError(null);
    setChecking(true);
    setCheckResult(null);

    const res = await apiRequest<{ key: string; enabled: boolean }>(
      `/api/user/feature-flags/${flagKeyInput.trim()}`,
      'GET',
      undefined,
      token
    );

    setChecking(false);

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setCheckResult({
        key: res.data.key,
        enabled: res.data.enabled,
        hasChecked: true,
      });
    }
  };

  useEffect(() => {
    if (token && role !== 'END_USER' && role !== 'ORG_ADMIN') {
      handleLogout();
    }
  }, [token, role]);

  // Render Login / Signup Form if not logged in
  if (!token || (role !== 'END_USER' && role !== 'ORG_ADMIN')) {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950">
        <Navbar roleName={null} userEmail={null} onLogout={handleLogout} />
        <div className="flex-1 flex justify-center items-center px-6 py-12 relative">
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-emerald-500/10 blur-[100px] pointer-events-none" />

          <div className="z-10 w-full max-w-md glass rounded-2xl border border-slate-800 p-8 shadow-2xl">
            <h2 className="text-2xl font-bold text-center text-white mb-2">
              {isLogin ? 'End User Sign In' : 'End User Signup'}
            </h2>
            <p className="text-slate-400 text-sm text-center mb-8">
              {isLogin
                ? 'Sign in to check feature flag states for your organization.'
                : 'Join your organization feature flag workspace.'}
            </p>

            {error && (
              <div className="mb-6 p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="mb-6 p-4 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-sm">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-5">
              {!isLogin && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Organization ID (UUID)
                  </label>
                  <input
                    type="text"
                    required
                    value={authOrgId}
                    onChange={(e) => setAuthOrgId(e.target.value)}
                    placeholder="Enter Organization ID"
                    className="w-full bg-slate-900/60 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-4 py-3 text-sm text-white focus:outline-none transition-colors duration-300"
                  />
                </div>
              )}

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={authEmail}
                  onChange={(e) => setAuthEmail(e.target.value)}
                  placeholder="user@organization.com"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-4 py-3 text-sm text-white focus:outline-none transition-colors duration-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={authPassword}
                  onChange={(e) => setAuthPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-emerald-500/50 rounded-xl px-4 py-3 text-sm text-white focus:outline-none transition-colors duration-300"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-emerald-500 to-teal-600 hover:from-emerald-600 hover:to-teal-700 text-white font-medium py-3 rounded-xl shadow-lg shadow-emerald-500/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              >
                {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Sign Up'}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-slate-800 text-center text-sm">
              <span className="text-slate-500">
                {isLogin ? 'Don\'t have an account yet?' : 'Already have an account?'}
              </span>{' '}
              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError(null);
                }}
                className="text-emerald-400 hover:text-emerald-300 font-semibold transition-colors"
              >
                {isLogin ? 'Sign Up' : 'Log In'}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-950">
      <Navbar roleName={role} userEmail={email} organizationName={orgName} onLogout={handleLogout} />

      <main className="flex-1 max-w-2xl w-full mx-auto px-6 py-12 flex flex-col justify-center">
        <div className="glass rounded-3xl border border-slate-800 p-8 shadow-2xl relative overflow-hidden">
          <div className="absolute top-0 right-0 p-6 opacity-[0.03] pointer-events-none">
            <Building2 className="w-40 h-40 text-emerald-400" />
          </div>

          <div className="flex items-center gap-3 mb-6">
            <div className="p-2 bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 rounded-xl">
              <Building2 className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">Active Workspace</h2>
              <p className="text-lg font-bold text-white">{orgName}</p>
            </div>
          </div>

          <h1 className="text-2xl font-black text-white mb-2">Check Feature Flag</h1>
          <p className="text-sm text-slate-400 mb-8">
            Query if a specific system capability is active for your account tenant.
          </p>

          {error && (
            <div className="mb-6 p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
              {error}
            </div>
          )}

          {/* Form */}
          <form onSubmit={handleCheckFlag} className="space-y-6">
            <div className="flex flex-col sm:flex-row gap-3">
              <div className="relative flex-1">
                <input
                  type="text"
                  required
                  value={flagKeyInput}
                  onChange={(e) => setFlagKeyInput(e.target.value)}
                  placeholder="Enter feature key (e.g. beta_chat_v2)"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-emerald-500/50 rounded-2xl pl-12 pr-4 py-3 text-sm text-white focus:outline-none transition-colors duration-300"
                />
                <Search className="w-5 h-5 text-slate-500 absolute left-4 top-1/2 -translate-y-1/2" />
              </div>

              <button
                type="submit"
                disabled={checking || !flagKeyInput.trim()}
                className="bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-900 border border-transparent disabled:border-slate-800 disabled:text-slate-650 text-white font-semibold px-6 py-3 rounded-2xl transition-all duration-300 flex items-center justify-center gap-2"
              >
                {checking ? 'Checking...' : 'Check Flag'}
              </button>
            </div>
          </form>

          {/* Result Presentation */}
          {checkResult && checkResult.hasChecked && (
            <div className="mt-8 border-t border-slate-850 pt-8 animate-fade-in">
              <div
                className={`p-6 rounded-2xl border ${
                  checkResult.enabled
                    ? 'bg-emerald-500/5 border-emerald-500/20'
                    : 'bg-rose-500/5 border-rose-500/20'
                } flex items-center gap-4`}
              >
                <div
                  className={`p-3 rounded-xl ${
                    checkResult.enabled ? 'bg-emerald-500/10 text-emerald-400' : 'bg-rose-500/10 text-rose-400'
                  }`}
                >
                  {checkResult.enabled ? (
                    <CheckCircle2 className="w-8 h-8" />
                  ) : (
                    <AlertTriangle className="w-8 h-8" />
                  )}
                </div>
                <div>
                  <div className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-0.5">
                    Query Status for <span className="font-mono text-slate-400">{checkResult.key}</span>
                  </div>
                  <div className={`text-2xl font-black ${checkResult.enabled ? 'text-emerald-400' : 'text-rose-400'}`}>
                    {checkResult.enabled ? 'ENABLED' : 'DISABLED'}
                  </div>
                  <p className="text-xs text-slate-450 mt-1">
                    {checkResult.enabled
                      ? 'This feature is active. Users in your organization can access it.'
                      : 'This feature is currently off or does not exist for your organization.'}
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
};
export default UserPortal;
