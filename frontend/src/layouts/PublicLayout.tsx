import { Leaf } from 'lucide-react';
import { Link, Outlet } from 'react-router-dom';

export default function PublicLayout() {
  return (
    <div className="min-h-screen">
      <header className="border-b border-slate-200 bg-white">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-4 sm:px-6">
          <Link to="/marketplace" className="flex items-center gap-2 font-bold text-brand-forest">
            <Leaf className="h-5 w-5 text-brand-emerald" />
            CarbonBridge India
          </Link>
          <nav className="flex items-center gap-4 text-sm font-medium">
            <Link to="/marketplace" className="text-slate-600 hover:text-brand-ink">
              Marketplace
            </Link>
            <Link to="/login" className="text-slate-600 hover:text-brand-ink">
              Login
            </Link>
            <Link
              to="/register"
              className="rounded-xl bg-brand-forest px-4 py-2 text-white shadow-sm hover:bg-brand-forest/90"
            >
              Get Started
            </Link>
          </nav>
        </div>
      </header>
      <main className="mx-auto max-w-6xl space-y-6 px-4 py-8 sm:px-6">
        <Outlet />
      </main>
    </div>
  );
}