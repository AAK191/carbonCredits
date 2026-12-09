import { Bell, ClipboardCheck, LayoutDashboard, Leaf, ListChecks, LogOut, UserCog } from 'lucide-react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useEffect, useState } from 'react';
import { useAuth } from '../hooks/useAuth';
import { Button } from '../components/common/Button';
import { auditorService } from '../services/auditorService';
import { AuditorIdentityBadge } from '../components/auditor/AuditorIdentityBadge';
import type { AuditorProfile } from '../types/review';

const navItems = [
  { to: '/auditor', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/auditor/assignments', label: 'Assigned Projects', icon: ListChecks, end: false },
  { to: '/auditor/profile', label: 'Auditor Profile', icon: UserCog, end: false },
  { to: '/company/notifications', label: 'Notifications', icon: Bell, end: false },
];

export default function AuditorLayout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const [profile, setProfile] = useState<AuditorProfile | null>(null);

  const handleLogout = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  useEffect(() => {
    let active = true;
    auditorService
      .getProfile()
      .then((data) => {
        if (active) setProfile(data);
      })
      .catch(() => {
        if (active) setProfile(null);
      });
    return () => {
      active = false;
    };
  }, []);

  return (
    <div className="flex min-h-screen flex-col md:flex-row">
      <aside className="flex flex-col border-b border-slate-200 bg-white md:w-64 md:shrink-0 md:border-b-0 md:border-r">
        <div>
          <div className="flex items-center gap-2 px-6 py-5 font-bold text-brand-forest">
            <Leaf className="h-5 w-5 text-brand-emerald" />
            CarbonBridge India
          </div>
          <p className="px-6 pb-3 text-xs font-medium uppercase tracking-wide text-slate-500">Independent VVB Review Portal</p>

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
        </div>

        <div className="mt-auto hidden border-t border-slate-200 p-4 space-y-3 md:block">
          <AuditorIdentityBadge profile={profile} />
          <p className="truncate text-sm font-semibold">{user?.name}</p>
          <Button variant="secondary" className="w-full" onClick={handleLogout}>
            <LogOut className="h-4 w-4" /> Logout
          </Button>
        </div>
      </aside>

      <main className="flex-1 px-4 py-8 sm:px-8">
        <div className="mx-auto max-w-6xl space-y-6">
          {profile && !profile.isVerified && (
            <div className="flex gap-3 rounded-xl border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
              <ClipboardCheck className="mt-0.5 h-5 w-5 shrink-0" />
              <p>
                Your auditor profile is awaiting verification by the platform administrator before you
                can receive review assignments.
              </p>
            </div>
          )}
          <Outlet />
        </div>
      </main>
    </div>
  );
}