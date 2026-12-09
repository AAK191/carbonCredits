import {
  Bell,
  Building2,
  ClipboardList,
  Coins,
  LayoutDashboard,
  Leaf,
  ListChecks,
  LogOut,
  Receipt,
  ScrollText,
  Settings,
  ShieldCheck,
  Store,
  Target,
  Users,
} from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/common/Button';

const navGroups = [
  [
    { to: '/admin', label: 'Overview', icon: LayoutDashboard, end: true },
    { to: '/admin/companies', label: 'Companies', icon: Building2, end: false },
    { to: '/admin/buyers', label: 'Buyers', icon: Users, end: false },
    { to: '/admin/auditors', label: 'Auditors', icon: ShieldCheck, end: false },
    { to: '/admin/auditor-access', label: 'Auditor Access', icon: ShieldCheck, end: false },
  ],
  [
    { to: '/admin/challenges', label: 'Challenge Management', icon: Target, end: false },
    { to: '/admin/assignments', label: 'Challenge Assignments', icon: ListChecks, end: false },
    { to: '/admin/submissions', label: 'Submission Monitoring', icon: ClipboardList, end: false },
  ],
  [
    { to: '/admin/credits', label: 'Credit Management', icon: Coins, end: false },
    { to: '/admin/listings', label: 'Marketplace Listings', icon: Store, end: false },
    { to: '/admin/transactions', label: 'Transactions', icon: Receipt, end: false },
  ],
  [
    { to: '/admin/audit', label: 'Audit Events', icon: ScrollText, end: false },
    { to: '/admin/settings', label: 'Platform Settings', icon: Settings, end: false },
    { to: '/admin/notifications', label: 'Notifications', icon: Bell, end: false },
  ],
];

export default function AdminLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <aside className="border-b border-slate-200 bg-white lg:w-72 lg:shrink-0 lg:border-b-0 lg:border-r">
        <div className="flex items-center gap-2 px-6 py-5 font-bold text-brand-forest">
          <Leaf className="h-5 w-5 text-brand-emerald" />
          CarbonBridge India
        </div>
        <p className="px-6 pb-3 text-xs font-medium uppercase tracking-wide text-slate-500">Administrator</p>

        <nav className="space-y-4 overflow-x-auto px-3 pb-3 lg:pb-0">
          {navGroups.map((group, index) => (
            <div key={index} className="flex gap-1 lg:flex-col">
              {group.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  className={({ isActive }) =>
                    `flex shrink-0 items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition ${
                      isActive ? 'bg-brand-forest/10 text-brand-forest' : 'text-slate-600 hover:bg-slate-100'
                    }`
                  }
                >
                  <Icon className="h-4 w-4" />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="hidden border-t border-slate-200 p-4 lg:mt-4 lg:block">
          <p className="truncate text-sm font-semibold">{user?.name}</p>
          <Button variant="secondary" className="mt-3 w-full" onClick={handleLogout}>
            <LogOut className="h-4 w-4" /> Logout
          </Button>
        </div>
      </aside>

      <main className="flex-1 px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-7xl space-y-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}