import { useEffect, useState } from 'react';
import { Navigate, Outlet } from 'react-router-dom';
import { companyService } from '../services/companyService';
import { FullPageSpinner } from '../components/common/Spinner';

type Status = 'loading' | 'ready' | 'missing' | 'error';

// Company pages need a profile. Without one, the user is sent to the profile form.
export default function RequireCompanyProfile() {
  const [status, setStatus] = useState<Status>('loading');

  useEffect(() => {
    companyService
      .getMine()
      .then((company) => setStatus(company ? 'ready' : 'missing'))
      .catch(() => setStatus('error'));
  }, []);

  if (status === 'loading') return <FullPageSpinner />;
  if (status === 'missing') return <Navigate to="/company/profile" replace />;
  if (status === 'error') {
    return (
      <div className="rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700">
        We could not load your company profile. Refresh the page to try again.
      </div>
    );
  }
  return <Outlet />;
}