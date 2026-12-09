import { Navigate } from 'react-router-dom';
import { useAuth } from '../../hooks/useAuth';

// Each role has its own home. This page only decides where to send the user.
const HOME_BY_ROLE = {
  COMPANY: '/company',
  AUDITOR: '/auditor',
  BUYER: '/buyer',
  ADMIN: '/admin',
} as const;

export default function DashboardHome() {
  const { user } = useAuth();

  if (!user) return null;

  const home = HOME_BY_ROLE[user.role];
  if (home) return <Navigate to={home} replace />;

  return null;
}