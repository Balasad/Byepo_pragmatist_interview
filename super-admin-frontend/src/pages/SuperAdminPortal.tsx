import React, { useState, useEffect } from 'react';
import { apiRequest } from '../utils/api';
import { Navbar } from '../components/Navbar';
import { Plus, ListCollapse, Building2, Calendar, Clipboard, CheckCircle } from 'lucide-react';

interface Organization {
  id: string;
  name: string;
  createdAt: string;
  _count?: {
    users: number;
    featureFlags: number;
  };
}

export const SuperAdminPortal: React.FC = () => {
  const [token, setToken] = useState<string | null>(localStorage.getItem('token'));
  const [email, setEmail] = useState<string | null>(localStorage.getItem('email'));
  const [role, setRole] = useState<'SUPER_ADMIN' | 'ORG_ADMIN' | 'END_USER' | null>(
    localStorage.getItem('role') as any
  );

  // Form states
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [newOrgName, setNewOrgName] = useState('');

  // App data states
  const [organizations, setOrganizations] = useState<Organization[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [copiedId, setCopiedId] = useState<string | null>(null);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setLoading(true);

    const res = await apiRequest<{ token: string; email: string; role: any }>(
      '/api/auth/super-admin/login',
      'POST',
      { email: loginEmail, password: loginPassword }
    );

    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      const { token: jwtToken, email: userEmail, role: userRole } = res.data;
      localStorage.setItem('token', jwtToken);
      localStorage.setItem('email', userEmail);
      localStorage.setItem('role', userRole);

      setToken(jwtToken);
      setEmail(userEmail);
      setRole(userRole);
      setSuccessMsg('Logged in successfully!');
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
    setOrganizations([]);
  };

  const fetchOrganizations = async () => {
    if (!token) return;
    setLoading(true);
    const res = await apiRequest<Organization[]>('/api/super-admin/organizations', 'GET', undefined, token);
    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setOrganizations(res.data);
    }
  };

  const handleCreateOrg = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newOrgName.trim()) return;

    setError(null);
    setSuccessMsg(null);
    setLoading(true);

    const res = await apiRequest<Organization>(
      '/api/super-admin/organizations',
      'POST',
      { name: newOrgName },
      token || undefined
    );

    setLoading(false);

    if (res.error) {
      setError(res.error);
    } else if (res.data) {
      setSuccessMsg(`Organization "${res.data.name}" created!`);
      setNewOrgName('');
      fetchOrganizations();
      setTimeout(() => setSuccessMsg(null), 3000);
    }
  };

  const copyToClipboard = (id: string) => {
    navigator.clipboard.writeText(id);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  useEffect(() => {
    if (token && role === 'SUPER_ADMIN') {
      fetchOrganizations();
    } else if (token && role !== 'SUPER_ADMIN') {
      // Redirect or force logout if wrong role
      handleLogout();
    }
  }, [token, role]);

  // Render Login Form if not logged in
  if (!token || role !== 'SUPER_ADMIN') {
    return (
      <div className="flex flex-col min-h-screen bg-slate-950">
        <Navbar roleName={null} userEmail={null} onLogout={handleLogout} />
        <div className="flex-1 flex justify-center items-center px-6 py-12 relative">
          <div className="absolute top-1/3 left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-80 rounded-full bg-rose-500/10 blur-[100px] pointer-events-none" />

          <div className="z-10 w-full max-w-md glass rounded-2xl border border-slate-800 p-8 shadow-2xl">
            <h2 className="text-2xl font-bold text-center text-white mb-2">Super Admin Access</h2>
            <p className="text-slate-400 text-sm text-center mb-8">
              Access host credentials to register SaaS organizations.
            </p>

            {error && (
              <div className="mb-6 p-4 rounded-lg bg-rose-500/10 border border-rose-500/20 text-rose-400 text-sm">
                {error}
              </div>
            )}

            <form onSubmit={handleLogin} className="space-y-5">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Email Address
                </label>
                <input
                  type="email"
                  required
                  value={loginEmail}
                  onChange={(e) => setLoginEmail(e.target.value)}
                  placeholder="superadmin@byepo.com"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-rose-500/50 rounded-xl px-4 py-3 text-sm text-white focus:outline-none transition-colors duration-300"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Password
                </label>
                <input
                  type="password"
                  required
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-rose-500/50 rounded-xl px-4 py-3 text-sm text-white focus:outline-none transition-colors duration-300"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-gradient-to-r from-rose-500 to-rose-600 hover:from-rose-600 hover:to-rose-700 text-white font-medium py-3 rounded-xl shadow-lg shadow-rose-500/20 transition-all duration-300 disabled:opacity-50 disabled:cursor-not-allowed mt-2"
              >
                {loading ? 'Authenticating...' : 'Sign In'}
              </button>
            </form>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col min-h-screen bg-slate-950">
      <Navbar roleName={role} userEmail={email} onLogout={handleLogout} />

      <main className="flex-1 max-w-6xl w-full mx-auto px-6 py-10 grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left Side: Create Org Form */}
        <div className="lg:col-span-1">
          <div className="glass rounded-2xl border border-slate-800 p-6 sticky top-28 shadow-xl">
            <h2 className="text-xl font-bold text-white mb-1 flex items-center gap-2">
              <Plus className="w-5 h-5 text-rose-400" />
              New Organization
            </h2>
            <p className="text-xs text-slate-400 mb-6">
              Create and bootstrap organizational units.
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

            <form onSubmit={handleCreateOrg} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-400 mb-2">
                  Organization Name
                </label>
                <input
                  type="text"
                  required
                  value={newOrgName}
                  onChange={(e) => setNewOrgName(e.target.value)}
                  placeholder="e.g. Acme Corp"
                  className="w-full bg-slate-900/60 border border-slate-800 focus:border-rose-500/50 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none transition-colors duration-300"
                />
              </div>

              <button
                type="submit"
                disabled={loading}
                className="w-full bg-rose-600 hover:bg-rose-700 text-white font-medium py-2.5 rounded-xl transition-all duration-300 disabled:opacity-50"
              >
                {loading ? 'Creating...' : 'Create Org'}
              </button>
            </form>
          </div>
        </div>

        {/* Right Side: List Organizations */}
        <div className="lg:col-span-2">
          <div className="glass rounded-2xl border border-slate-800 p-6 shadow-xl min-h-[400px]">
            <div className="flex justify-between items-center mb-6">
              <div>
                <h2 className="text-xl font-bold text-white flex items-center gap-2">
                  <ListCollapse className="w-5 h-5 text-rose-400" />
                  Registered Organizations
                </h2>
                <p className="text-xs text-slate-400">
                  Manage active database tenants.
                </p>
              </div>
              <span className="bg-slate-900 border border-slate-800 text-slate-300 text-xs font-semibold px-3 py-1 rounded-full">
                Total: {organizations.length}
              </span>
            </div>

            {loading && organizations.length === 0 ? (
              <div className="flex justify-center items-center py-20 text-slate-500 text-sm">
                Fetching organizations...
              </div>
            ) : organizations.length === 0 ? (
              <div className="flex flex-col items-center justify-center py-20 text-slate-500 border border-dashed border-slate-800 rounded-xl">
                <Building2 className="w-12 h-12 text-slate-700 mb-3" />
                <p className="text-sm">No organizations found.</p>
                <p className="text-xs text-slate-600 mt-1">Create one on the left to start.</p>
              </div>
            ) : (
              <div className="space-y-4">
                {organizations.map((org) => (
                  <div
                    key={org.id}
                    className="p-5 rounded-xl border border-slate-800 bg-slate-900/30 hover:border-slate-700/60 transition-all duration-300"
                  >
                    <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
                      <div>
                        <h3 className="text-base font-bold text-white mb-1">{org.name}</h3>
                        <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3.5 h-3.5" />
                            {new Date(org.createdAt).toLocaleDateString()}
                          </span>
                          <span className="flex items-center gap-1 bg-slate-950 px-2 py-0.5 rounded border border-slate-800/80">
                            ID: <span className="font-mono text-slate-400 select-all">{org.id.substring(0, 8)}...</span>
                            <button
                              onClick={() => copyToClipboard(org.id)}
                              className="text-slate-500 hover:text-cyan-400 ml-1 transition-colors"
                              title="Copy Full ID"
                            >
                              {copiedId === org.id ? (
                                <CheckCircle className="w-3 h-3 text-emerald-400" />
                              ) : (
                                <Clipboard className="w-3 h-3" />
                              )}
                            </button>
                          </span>
                        </div>
                      </div>

                      {/* Stats */}
                      <div className="flex items-center gap-3">
                        <div className="text-center px-3 py-1.5 bg-slate-950 rounded-lg border border-slate-800 min-w-[70px]">
                          <div className="text-sm font-bold text-cyan-400">{org._count?.users || 0}</div>
                          <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Users</div>
                        </div>
                        <div className="text-center px-3 py-1.5 bg-slate-950 rounded-lg border border-slate-800 min-w-[70px]">
                          <div className="text-sm font-bold text-rose-400">{org._count?.featureFlags || 0}</div>
                          <div className="text-[10px] uppercase font-bold tracking-wider text-slate-500">Flags</div>
                        </div>
                      </div>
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
export default SuperAdminPortal;
