import {
  Building2,
  ClipboardList,
  Compass,
  Leaf,
  LayoutDashboard,
  LogOut,
  Sparkles,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/common/Button';
import { Coins, Bell } from 'lucide-react';

const navItems = [
  { to: '/company', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/company/recommended', label: 'Recommended Challenges', icon: Sparkles, end: false },
  { to: '/company/explore', label: 'Explore Challenges', icon: Compass, end: false },
  { to: '/company/my-challenges', label: 'My Challenges', icon: ClipboardList, end: false },
  { to: '/company/credits', label: 'My Credits', icon: Coins, end: false },
  { to: '/company/profile', label: 'Company Profile', icon: Building2, end: false },
  { to: '/company/notifications', label: 'Notifications', icon: Bell, end: false },
];

export default function CompanyLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="border-b border-slate-200 bg-white md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div className="flex items-center gap-2 px-6 py-5 font-bold text-brand-forest">
          <Leaf className="h-5 w-5 text-brand-emerald" />
          CarbonBridge India
        </div>

        <nav className="flex gap-1 overflow-x-auto px-3 pb-3 md:flex-col md:pb-0">
          {navItems.map(({ to, label, icon: Icon, end }) => (
            <NavLink
              key={to}
              to={to}
              end={end}
              className={({ isActive }) =>
                `flex shrink-0 items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition ${
                  isActive
                    ? 'bg-brand-forest/10 text-brand-forest'
                    : 'text-slate-600 hover:bg-slate-100'
                }`
              }
            >
              <Icon className="h-4 w-4" />
              {label}
            </NavLink>
          ))}
        </nav>

        <div className="hidden border-t border-slate-200 p-4 md:block">
          <p className="truncate text-sm font-semibold">{user?.name}</p>
          <Button variant="secondary" className="mt-3 w-full" onClick={handleLogout}>
            <LogOut className="h-4 w-4" /> Logout
          </Button>
        </div>
      </aside>

      <main className="flex-1 px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-6xl">
          <Outlet />
        </div>
      </main>
    </div>
  );
}