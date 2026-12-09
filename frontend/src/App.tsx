import { Navigate, Route, Routes } from 'react-router-dom';
import ProtectedRoute from './routes/ProtectedRoute';
import RequireCompanyProfile from './routes/RequireCompanyProfile';
import AppLayout from './layouts/AppLayout';
import CompanyLayout from './layouts/CompanyLayout';
import AuditorLayout from './layouts/AuditorLayout';
import PublicLayout from './layouts/PublicLayout';
import BuyerLayout from './layouts/BuyerLayout';
import AdminLayout from './layouts/AdminLayout';
import LoginPage from './pages/auth/LoginPage';
import RegisterPage from './pages/auth/RegisterPage';
import DashboardHome from './pages/shared/DashboardHome';
import ProfilePage from './pages/shared/ProfilePage';
import NotificationsPage from './pages/shared/NotificationPage';
import CompanyOverviewPage from './pages/company/CompanyOverviewPage';
import CompanyProfilePage from './pages/company/CompanyProfilePage';
import ChallengesPage from './pages/company/ChallengesPage';
import ChallengeDetailPage from './pages/company/ChallengeDetailPage';
import MyChallengesPage from './pages/company/MyChallengesPage';
import AssignmentWorkspacePage from './pages/company/AssignmentWorkspacePage';
import MyCreditsPage from './pages/company/MyCreditsPage';
import AuditorOverviewPage from './pages/auditor/AuditorOverviewPage';
import AuditorProfilePage from './pages/auditor/AuditorProfilePage';
import AssignedProjectsPage from './pages/auditor/AssignedProjectsPage';
import ReviewPage from './pages/auditor/ReviewPage';
import MarketplacePage from './pages/public/MarketplacePage';
import ListingDetailPage from './pages/public/ListingDetailPage';
import SavedProjectsPage from './pages/buyer/SavedProjectsPage';
import TransactionsPage from './pages/buyer/TransactionsPage';
import BuyerProfilePage from './pages/buyer/BuyerProfilePage';
import AdminOverviewPage from './pages/admin/AdminOverviewPage';
import AdminCompaniesPage from './pages/admin/AdminCompaniesPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminChallengesPage from './pages/admin/AdminChallengePage';
import ChallengeFormPage from './pages/admin/ChallengeFormPage';
import AdminAssignmentsPage from './pages/admin/AdminAssignmentsPage';
import AdminSubmissionsPage from './pages/admin/AdminSubmissionPage';
import AdminCreditsPage from './pages/admin/AdminCreditsPage';
import AdminListingsPage from './pages/admin/AdminListingsPage';
import AdminTransactionsPage from './pages/admin/AdminTransactionsPage';
import AdminAuditPage from './pages/admin/AdminAuditPage';
import AdminSettingsPage from './pages/admin/AdminSettingsPage';
import AcceptInvitePage from './pages/auth/AcceptInvitePage';
import AdminAuditorAccessPage from './pages/admin/AdminAuditorAccessPage';

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<LoginPage />} />
      <Route path="/register" element={<RegisterPage />} />
      <Route path="/auditor/accept-invite" element={<AcceptInvitePage />} />

      <Route path="/marketplace" element={<PublicLayout />}>
        <Route index element={<MarketplacePage basePath="/marketplace" />} />
        <Route path=":id" element={<ListingDetailPage basePath="/marketplace" />} />
      </Route>

      <Route element={<ProtectedRoute roles={['COMPANY']} />}>
        <Route path="/company" element={<CompanyLayout />}>
          <Route path="profile" element={<CompanyProfilePage />} />
          <Route path="notifications" element={<NotificationsPage />} />

          <Route element={<RequireCompanyProfile />}>
            <Route index element={<CompanyOverviewPage />} />
            <Route path="recommended" element={<ChallengesPage key="recommended" mode="recommended" />} />
            <Route path="explore" element={<ChallengesPage key="explore" mode="explore" />} />
            <Route path="challenges/:id" element={<ChallengeDetailPage />} />
            <Route path="my-challenges" element={<MyChallengesPage />} />
            <Route path="my-challenges/:assignmentId" element={<AssignmentWorkspacePage />} />
            <Route path="credits" element={<MyCreditsPage />} />
          </Route>
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['AUDITOR']} />}>
        <Route path="/auditor" element={<AuditorLayout />}>
          <Route index element={<AuditorOverviewPage />} />
          <Route path="profile" element={<AuditorProfilePage />} />
          <Route path="assignments" element={<AssignedProjectsPage />} />
          <Route path="reviews/:submissionId" element={<ReviewPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['BUYER']} />}>
        <Route path="/buyer" element={<BuyerLayout />}>
          <Route index element={<MarketplacePage basePath="/buyer/listings" />} />
          <Route path="listings/:id" element={<ListingDetailPage basePath="/buyer/listings" />} />
          <Route path="saved" element={<SavedProjectsPage />} />
          <Route path="transactions" element={<TransactionsPage />} />
          <Route path="profile" element={<BuyerProfilePage />} />
          <Route path="notifications" element={<NotificationsPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute roles={['ADMIN']} />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<AdminOverviewPage />} />
          <Route path="companies" element={<AdminCompaniesPage />} />
          <Route path="buyers" element={<AdminUsersPage role="BUYER" />} />
          <Route path="auditors" element={<AdminUsersPage role="AUDITOR" />} />
          <Route path="challenges" element={<AdminChallengesPage />} />
          <Route path="challenges/new" element={<ChallengeFormPage />} />
          <Route path="challenges/:id/edit" element={<ChallengeFormPage />} />
          <Route path="assignments" element={<AdminAssignmentsPage />} />
          <Route path="submissions" element={<AdminSubmissionsPage />} />
          <Route path="credits" element={<AdminCreditsPage />} />
          <Route path="listings" element={<AdminListingsPage />} />
          <Route path="transactions" element={<AdminTransactionsPage />} />
          <Route path="audit" element={<AdminAuditPage />} />
          <Route path="settings" element={<AdminSettingsPage />} />
          <Route path="notifications" element={<NotificationsPage />} />
          <Route path="auditor-access" element={<AdminAuditorAccessPage />} />
        </Route>
      </Route>

      <Route element={<ProtectedRoute />}>
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardHome />} />
          <Route path="/profile" element={<ProfilePage />} />
        </Route>
      </Route>

      <Route path="/" element={<Navigate to="/dashboard" replace />} />
      <Route path="*" element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}