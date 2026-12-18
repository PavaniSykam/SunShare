import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import AppNavbar from './components/AppNavbar';
import LoadingSpinner from './components/LoadingSpinner';
import ProtectedRoute from './components/ProtectedRoute';
import RoleRoute from './components/RoleRoute';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './hooks/useAuth';
import CommunityBoardPage from './pages/CommunityBoardPage';
import CommunityInsightsPage from './pages/CommunityInsightsPage';
import CoordinatorDashboardPage from './pages/CoordinatorDashboardPage';
import InstallationDetailPage from './pages/InstallationDetailPage';
import InstallationsPage from './pages/InstallationsPage';
import LoginPage from './pages/LoginPage';
import MemberDashboardPage from './pages/MemberDashboardPage';
import MetersPage from './pages/MetersPage';
import NotificationsPage from './pages/NotificationsPage';
import PendingReviewsPage from './pages/PendingReviewsPage';
import ReadingHistoryPage from './pages/ReadingHistoryPage';
import ReadingSubmitPage from './pages/ReadingSubmitPage';
import RegisterPage from './pages/RegisterPage';
import ReportsPage from './pages/ReportsPage';

function HomeRedirect() {
  const { isAuthenticated, isCoordinator, loading } = useAuth();
  if (loading) return <LoadingSpinner message="Restoring session..." />;
  if (!isAuthenticated) return <Navigate to="/login" replace />;
  return <Navigate to={isCoordinator ? '/coordinator' : '/dashboard'} replace />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-vh-100 bg-light d-flex flex-column">
          <AppNavbar />
          <main className="flex-grow-1">
            <Routes>
              <Route path="/" element={<HomeRedirect />} />
              <Route path="/login" element={<LoginPage />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/insights" element={<CommunityInsightsPage />} />
                <Route path="/community" element={<CommunityBoardPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/installations/:id" element={<InstallationDetailPage />} />

                <Route element={<RoleRoute allowedRoles={['MEMBER']} />}>
                  <Route path="/dashboard" element={<MemberDashboardPage />} />
                  <Route path="/installations" element={<InstallationsPage />} />
                  <Route path="/meters" element={<MetersPage />} />
                  <Route path="/readings/new" element={<ReadingSubmitPage />} />
                  <Route path="/readings" element={<ReadingHistoryPage />} />
                </Route>

                <Route element={<RoleRoute allowedRoles={['COORDINATOR']} />}>
                  <Route path="/coordinator" element={<CoordinatorDashboardPage />} />
                  <Route path="/coordinator/reviews" element={<PendingReviewsPage />} />
                  <Route path="/reports" element={<ReportsPage />} />
                </Route>
              </Route>

              <Route path="*" element={<HomeRedirect />} />
            </Routes>
          </main>
          <footer className="bg-white border-top py-3 text-center text-muted small">
            SunShare – Community Renewable Energy Exchange (Educational Prototype)
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
