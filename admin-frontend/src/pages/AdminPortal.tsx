import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import { Navbar } from '../components/Navbar';
import { Plus, ToggleLeft, ToggleRight, Trash2, Edit2, Check, X, Clipboard, CheckCircle, RefreshCcw, Flame } from 'lucide-react';

interface FeatureFlag {
  id: string;
  key: string;
  enabled: boolean;
  createdAt: string;
  updatedAt: string;
}

export const AdminPortal: React.FC = () => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [email, setEmail] = useState<string | null>(localStorage.getItem('email'));
  const [role, setRole] = useState<'SUPER_ADMIN' | 'ORG_ADMIN' | 'END_USER' | null>(
    localStorage.getItem('role') as any
  );
  const [orgId, setOrgId] = useState<string | null>(localStorage.getItem('orgId'));
  const [orgName, setOrgName] = useState<string | null>(localStorage.getItem('orgName'));

  // View states
  const [isLogin, setIsLogin] = useState(true);

  // Form states
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authOrgName, setAuthOrgName] = useState(''); // Only for signup

  const [newFlagKey, setNewFlagKey] = useState('');
  const [newFlagEnabled, setNewFlagEnabled] = useState(false);

  // Editing states
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingKey, setEditingKey] = useState('');

  // App data states
  const [flags, setFlags] = useState<FeatureFlag[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedOrgId, setCopiedOrgId] = useState(false);

  const handleAuth = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const endpoint = isLogin ? '/api/auth/admin/login' : '/api/auth/admin/signup';
    const body = isLogin
      ? { email: authEmail, password: authPassword }
      : { email: authEmail, password: authPassword, organizationName: authOrgName };

    const res = await apiRequest<{ token: string; user: { id: string; email: string; role: any; organizationId: string; organizationName?: string } }>(
      endpoint,
      'POST',
      body
    );

    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      const { token: jwtToken, user } = res.data;
      localStorage.setItem('token', jwtToken);
      localStorage.setItem('email', user.email);
      localStorage.setItem('role', user.role);
      localStorage.setItem('orgId', user.organizationId);
      localStorage.setItem('orgName', user.organizationName || authOrgName || 'Organization');

      setToken(jwtToken);
      setEmail(user.email);
      setRole(user.role);
      setOrgId(user.organizationId);
      setOrgName(user.organizationName || authOrgName || 'Organization');
      setSuccessMsg(isLogin ? 'Logged in successfully!' : 'Signed up successfully!');
      setTimeout(() => setSuccessMsg(null), 3000);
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
    setFlags([]);
  };

  const fetchFlags = async () => {
    if (!token) return;
    setLoading(true);
    const res = await apiRequest<FeatureFlag[]>('/api/admin/feature-flags', 'GET', undefined, token);
    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setFlags(res.data);
    }
  };

  const handleCreateFlag = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newFlagKey.trim()) return;

    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    const res = await apiRequest<FeatureFlag>(
      '/api/admin/feature-flags',
      'POST',
      { key: newFlagKey, enabled: newFlagEnabled },
      token || undefined
    );

    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setSuccessMsg(`Feature flag "${res.data.key}" created!`);
      setNewFlagKey('');
      setNewFlagEnabled(false);
      fetchFlags();
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const handleToggleFlag = async (flag: FeatureFlag) => {
    setError(null);
    const res = await apiRequest<FeatureFlag>(
      `/api/admin/feature-flags/${flag.id}`,
      'PATCH',
      { enabled: !flag.enabled },
      token || undefined
    );

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      // Local state update
      setFlags(flags.map((f) => (f.id === flag.id ? { ...f, enabled: res.data!.enabled } : f)));
    }
  };

  const startEdit = (flag: FeatureFlag) => {
    setEditingId(flag.id);
    setEditingKey(flag.key);
  };

  const cancelEdit = () => {
    setEditingId(null);
    setEditingKey('');
  };

  const handleSaveKey = async (id: string) => {
    if (!editingKey.trim()) return;
    setError(null);

    const res = await apiRequest<FeatureFlag>(
      `/api/admin/feature-flags/${id}`,
      'PATCH',
      { key: editingKey },
      token || undefined
    );

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setFlags(flags.map((f) => (f.id === id ? { ...f, key: res.data!.key } : f)));
      setEditingId(null);
      setEditingKey('');
    }
  };

  const handleDeleteFlag = async (id: string) => {
    if (!window.confirm('Are you sure you want to delete this feature flag?')) return;
    setError(null);

    const res = await apiRequest<{ message: string }>(
      `/api/admin/feature-flags/${id}`,
      'DELETE',
      undefined,
      token || undefined
    );

    if (res.error) {
      setError(res.error);
    } else {
      setFlags(flags.filter((f) => f.id !== id));
      setSuccessMsg('Feature flag deleted!');
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const copyOrgId = () => {
    if (orgId) {
      navigator.clipboard.writeText(orgId);
      setCopiedOrgId(true);
      setTimeout(() => setCopiedOrgId(false), 2000);
    }
  };

  useEffect(() => {
    if (token && role === 'ORG_ADMIN') {
      fetchFlags();
    } else if (token && role !== 'ORG_ADMIN') {
      handleLogout();
    }
  }, [token, role]);

  // Render Auth UI if not logged in
  if (!token || role !== 'ORG_ADMIN') {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950">
        <Navbar roleName={null} userEmail={null} onLogout={handleLogout} />
        <div className="flex-1 flex justify-center items-center px-6 py-12 relative">
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-cyan-500/10 blur-[100px] pointer-events-none" />

          <div className="z-10 w-full max-w-md glass rounded-2xl border border-slate-800 p-8 shadow-2xl">
            <h2 className="text-2xl font-bold text-center text-white mb-2">
              {isLogin ? 'Admin Sign In' : 'Admin Registration'}
            </h2>
            <p className="text-slate-400 text-sm text-center mb-8">
              {isLogin
                ? 'Sign in to manage your organization\'s feature flags.'
                : 'Create an account and set up a new feature flag workspace.'}
            </p>

            {error && (
              <div className="mb-6 p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleAuth} className="space-y-5">
              {!isLogin && (
                <div>
                  <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                    Organization Name
                  </label>
                  <input
                    type="text"
                    required
                    value={authOrgName}
                    onChange={(e) => setAuthOrgName(e.target.value)}
                    placeholder="Acme Inc."
                    className="w-full bg-slate-900/60 border border-slate-800 focus:border-cyan-500/50 rounded-xl px-4 py-3 text-sm text-white focus:outline-none transition-colors duration-300"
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
                  placeholder="admin@organization.com"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-cyan-500/50 rounded-xl px-4 py-3 text-sm text-white focus:outline-none transition-colors duration-300"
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
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-cyan-500/50 rounded-xl px-4 py-3 text-sm text-white focus:outline-none transition-colors duration-300"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-cyan-500 to-blue-600 hover:from-cyan-600 hover:to-blue-700 text-white font-medium py-3 rounded-xl shadow-lg shadow-cyan-500/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              >
                {loading ? 'Processing...' : isLogin ? 'Sign In' : 'Create Workspace'}
              </button>
            </form>

            <div className="mt-6 pt-6 border-t border-slate-800 text-center text-sm">
              <span className="text-slate-500">
                {isLogin ? 'New workspace needed?' : 'Already have a workspace?'}
              </span>{' '}
              <button
                onClick={() => {
                  setIsLogin(!isLogin);
                  setError(null);
                }}
                className="text-cyan-400 hover:text-cyan-300 font-semibold transition-colors"
              >
                {isLogin ? 'Register Organization' : 'Log In'}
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

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side: Org Meta & Create Flag Form */}
        <div className="lg:col-span-1 space-y-6">
          {/* Organization Details info card */}
          <div className="glass rounded-2xl border border-slate-800 p-6 shadow-xl relative overflow-hidden">
            <div className="absolute top-0 right-0 p-4 opacity-5 pointer-events-none">
              <Flame className="w-24 h-24 text-cyan-400" />
            </div>
            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Active Tenant
            </h3>
            <h2 className="text-2xl font-bold text-white mb-4">{orgName}</h2>

            <div className="p-3 bg-slate-950 rounded-xl border border-slate-850">
              <div className="flex justify-between items-center text-xs text-slate-500 mb-1">
                <span>ORGANIZATION ID</span>
                <span className="text-[10px] bg-slate-900 border border-slate-800 text-cyan-400 font-bold px-1.5 py-0.5 rounded">
                  REQUIRED BY END USERS
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="font-mono text-xs text-slate-300 truncate select-all">{orgId}</span>
                <button
                  onClick={copyOrgId}
                  className="p-1.5 text-slate-400 hover:text-cyan-400 hover:bg-slate-900 rounded-lg transition-all"
                  title="Copy Org ID"
                >
                  {copiedOrgId ? (
                    <CheckCircle className="w-4 h-4 text-emerald-400 animate-scale-up" />
                  ) : (
                    <Clipboard className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          {/* New Feature Flag form card */}
          <div className="glass rounded-2xl border border-slate-800 p-6 shadow-xl">
            <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
              <Plus className="w-5 h-5 text-cyan-400" />
              New Feature Flag
            </h2>
            <p className="text-xs text-slate-450 mb-6">
              Roll out code changes scoped to this tenant.
            </p>

            {error && (
              <div className="mb-4 p-3 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs">
                {error}
              </div>
            )}
            {successMsg && (
              <div className="mb-4 p-3 rounded-lg bg-emerald-500/10 border border-emerald-500/20 text-emerald-400 text-xs">
                {successMsg}
              </div>
            )}

            <form onSubmit={handleCreateFlag} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Feature Key
                </label>
                <input
                  type="text"
                  required
                  value={newFlagKey}
                  onChange={(e) => setNewFlagKey(e.target.value)}
                  placeholder="e.g. beta_feature_active"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-cyan-500/50 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-colors duration-300"
                />
                <span className="text-[10px] text-slate-500 mt-1 block">
                  Only alphanumeric, hyphens, and underscores.
                </span>
              </div>

              <div className="flex items-center justify-between p-3 bg-slate-900/40 border border-slate-850 rounded-xl">
                <span className="text-sm font-medium text-slate-300">Enabled by Default</span>
                <button
                  type="button"
                  onClick={() => setNewFlagEnabled(!newFlagEnabled)}
                  className="text-slate-400 hover:text-white transition-colors"
                >
                  {newFlagEnabled ? (
                    <ToggleRight className="w-10 h-10 text-cyan-400" />
                  ) : (
                    <ToggleLeft className="w-10 h-10 text-slate-600" />
                  )}
                </button>
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-cyan-600 hover:bg-cyan-700 text-white font-medium py-2.5 rounded-xl transition-all duration-300 disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Flag'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Side: List & Manage Feature Flags */}
        <div className="lg:col-span-2">
          <div className="glass rounded-2xl border border-slate-800 p-6 shadow-xl min-h-[400px]">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  Feature Flags
                </h2>
                <p className="text-xs text-slate-400">
                  Control live flag rollouts and updates.
                </p>
              </div>

              <button
                onClick={fetchFlags}
                className="p-2 bg-slate-900 hover:bg-slate-850 border border-slate-800 hover:border-slate-700 rounded-lg text-slate-400 hover:text-cyan-400 transition-all duration-300"
                title="Refresh Flags"
              >
                <RefreshCcw className="w-4 h-4" />
              </button>
            </div>

            {loading && flags.length === 0 ? (
              <div className="flex justify-center items-center py-20 text-slate-500 text-sm">
                Fetching feature flags...
              </div>
            ) : flags.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-500 border border-dashed border-slate-800 rounded-xl">
                <ToggleLeft className="w-12 h-12 text-slate-700 mb-3" />
                <p className="text-sm">No feature flags created yet.</p>
                <p className="text-xs text-slate-600 mt-1">Add your first flag using the panel on the left.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {flags.map((flag) => (
                  <div
                    key={flag.id}
                    className="p-5 rounded-xl border border-slate-800 bg-slate-900/30 hover:border-slate-750 transition-all duration-300 flex flex-col md:flex-row md:items-center justify-between gap-4"
                  >
                    <div className="flex-1">
                      {editingId === flag.id ? (
                        <div className="flex items-center gap-2">
                          <input
                            type="text"
                            value={editingKey}
                            onChange={(e) => setEditingKey(e.target.value)}
                            className="bg-slate-900 border border-slate-750 focus:border-cyan-500 rounded px-2.5 py-1 text-sm text-white focus:outline-none"
                            placeholder="Feature flag key"
                          />
                          <button
                            onClick={() => handleSaveKey(flag.id)}
                            className="p-1 rounded bg-emerald-500/20 border border-emerald-500/30 hover:bg-emerald-500/30 text-emerald-400"
                            title="Save Key"
                          >
                            <Check className="w-4 h-4" />
                          </button>
                          <button
                            onClick={cancelEdit}
                            className="p-1 rounded bg-slate-800 border border-slate-700 hover:bg-slate-700 text-slate-400"
                            title="Cancel"
                          >
                            <X className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <div className="flex items-center gap-2">
                          <span className="font-mono font-bold text-white text-base select-all">{flag.key}</span>
                          <button
                            onClick={() => startEdit(flag)}
                            className="p-1 rounded hover:bg-slate-800 text-slate-500 hover:text-cyan-400 transition-colors"
                            title="Rename Key"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      )}
                      <div className="text-[10px] text-slate-500 mt-1">
                        Updated {new Date(flag.updatedAt).toLocaleTimeString()} on {new Date(flag.updatedAt).toLocaleDateString()}
                      </div>
                    </div>

                    {/* Toggle and Delete Actions */}
                    <div className="flex items-center gap-6">
                      <div className="flex items-center gap-2">
                        <span className={`text-xs font-semibold ${flag.enabled ? 'text-cyan-400' : 'text-slate-500'}`}>
                          {flag.enabled ? 'Enabled' : 'Disabled'}
                        </span>
                        <button
                          onClick={() => handleToggleFlag(flag)}
                          className="focus:outline-none"
                        >
                          {flag.enabled ? (
                            <ToggleRight className="w-10 h-10 text-cyan-400" />
                          ) : (
                            <ToggleLeft className="w-10 h-10 text-slate-650" />
                          )}
                        </button>
                      </div>

                      <button
                        onClick={() => handleDeleteFlag(flag.id)}
                        className="p-2 rounded-lg bg-rose-500/5 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/25 text-slate-500 hover:text-rose-400 transition-all duration-300"
                        title="Delete Flag"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </main>
    </div>
  );
};
export default AdminPortal;
