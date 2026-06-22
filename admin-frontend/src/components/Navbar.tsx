import React from 'react';
import { useNavigate } from 'react-router-dom';
import { LogOut, ShieldAlert, KeyRound, UserCheck, Flame } from 'lucide-react';

interface NavbarProps {
  roleName: 'SUPER_ADMIN' | 'ORG_ADMIN' | 'END_USER' | null;
  userEmail: string | null;
  organizationName?: string | null;
  onLogout: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  roleName,
  userEmail,
  organizationName,
  onLogout,
}) => {
  const navigate = useNavigate();

  const getRoleIcon = () => {
    switch (roleName) {
      case 'SUPER_ADMIN':
        return <ShieldAlert className="w-4 h-4 text-rose-400" />;
      case 'ORG_ADMIN':
        return <KeyRound className="w-4 h-4 text-cyan-400" />;
      default:
        return <UserCheck className="w-4 h-4 text-emerald-400" />;
    }
  };

  const getRoleBadgeColor = () => {
    switch (roleName) {
      case 'SUPER_ADMIN':
        return 'bg-rose-500/10 text-rose-400 border-rose-500/20';
      case 'ORG_ADMIN':
        return 'bg-cyan-500/10 text-cyan-400 border-cyan-500/20';
      default:
        return 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20';
    }
  };

  return (
    <header className="sticky top-0 z-50 w-full glass border-b border-slate-800 px-6 py-4 flex items-center justify-between">
      <div
        className="flex items-center gap-2 cursor-pointer group"
        onClick={() => navigate('/')}
      >
        <div className="p-2 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 shadow-lg shadow-cyan-500/20 group-hover:scale-105 transition-transform duration-300">
          <Flame className="w-5 h-5 text-white" />
        </div>
        <span className="font-extrabold text-xl tracking-tight bg-gradient-to-r from-white via-slate-100 to-slate-400 bg-clip-text text-transparent">
          FlagForge
        </span>
      </div>

      {userEmail && (
        <div className="flex items-center gap-4">
          <div className="flex flex-col items-end hidden md:flex">
            <span className="text-sm font-medium text-slate-300">{userEmail}</span>
            {organizationName && (
              <span className="text-xs text-slate-500">Org: {organizationName}</span>
            )}
          </div>

          <div
            className={`flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border ${getRoleBadgeColor()}`}
          >
            {getRoleIcon()}
            <span>{roleName?.replace('_', ' ')}</span>
          </div>

          <button
            onClick={onLogout}
            className="flex items-center gap-2 px-3 py-1.5 rounded-lg text-sm text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 border border-transparent hover:border-rose-500/20 transition-all duration-300"
          >
            <LogOut className="w-4 h-4" />
            <span className="hidden sm:inline">Logout</span>
          </button>
        </div>
      )}
    </header>
  );
};
export default Navbar;
