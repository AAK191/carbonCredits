import { Leaf, LogOut, User as UserIcon, LayoutDashboard } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/common/Button';

const roleLabels: Record<string, string> = {
  COMPANY: 'Company',
  AUDITOR: 'Auditor',
  BUYER: 'Buyer',
  ADMIN: 'Administrator',
};

const navClass = ({ isActive }: { isActive: boolean }) =>
  `flex items-center gap-2 rounded-lg px-3 py-2 text-sm font-medium transition ${
    isActive ? 'bg-brand-forest/10 text-brand-forest' : 'text-slate-600 hover:bg-slate-100'
  }`;

export default function AppLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="min-h-screen">
      <header className="sticky top-0 z-10 border-b border-slate-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 py-3 sm:px-6">
          <div className="flex items-center gap-6">
            <div className="flex items-center gap-2 font-bold text-brand-forest">
              <Leaf className="h-5 w-5 text-brand-emerald" />
              CarbonBridge India
            </div>
            <nav className="flex items-center gap-1">
              <NavLink to="/dashboard" className={navClass}>
                <LayoutDashboard className="h-4 w-4" /> Dashboard
              </NavLink>
              <NavLink to="/profile" className={navClass}>
                <UserIcon className="h-4 w-4" /> Profile
              </NavLink>
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="hidden text-right sm:block">
              <p className="text-sm font-semibold">{user?.name}</p>
              <p className="text-xs text-slate-500">{user && roleLabels[user.role]}</p>
            </div>
            <Button variant="secondary" onClick={handleLogout}>
              <LogOut className="h-4 w-4" /> Logout
            </Button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}