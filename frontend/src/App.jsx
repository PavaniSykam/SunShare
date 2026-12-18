import { Col, Container, Row } from 'react-bootstrap';
import { BrowserRouter, Link, Navigate, Route, Routes } from 'react-router-dom';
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
import LandingPage from './pages/LandingPage';
import LoginPortalPage from './pages/LoginPortalPage';
import MemberDashboardPage from './pages/MemberDashboardPage';
import MeterDetailPage from './pages/MeterDetailPage';
import MetersPage from './pages/MetersPage';
import NotificationsPage from './pages/NotificationsPage';
import PendingReviewsPage from './pages/PendingReviewsPage';
import ReadingHistoryPage from './pages/ReadingHistoryPage';
import ReadingSubmitPage from './pages/ReadingSubmitPage';
import RegisterPage from './pages/RegisterPage';
import ReportsPage from './pages/ReportsPage';
import RoleLoginPage from './pages/RoleLoginPage';

function FallbackRedirect() {
  const { isAuthenticated, isCoordinator, loading } = useAuth();
  if (loading) return <LoadingSpinner message="Restoring session..." />;
  if (!isAuthenticated) return <Navigate to="/" replace />;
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
              <Route path="/" element={<LandingPage />} />
              <Route path="/login" element={<LoginPortalPage />} />
              <Route path="/login/member" element={<RoleLoginPage portal="member" />} />
              <Route path="/login/coordinator" element={<RoleLoginPage portal="coordinator" />} />
              <Route path="/register" element={<RegisterPage />} />

              <Route element={<ProtectedRoute />}>
                <Route path="/insights" element={<CommunityInsightsPage />} />
                <Route path="/community" element={<CommunityBoardPage />} />
                <Route path="/notifications" element={<NotificationsPage />} />
                <Route path="/installations/:id" element={<InstallationDetailPage />} />
                <Route path="/meters/:id" element={<MeterDetailPage />} />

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

              <Route path="*" element={<FallbackRedirect />} />
            </Routes>
          </main>
          <footer className="bg-dark text-light py-4 mt-auto border-top border-secondary border-opacity-25">
            <Container>
              <Row className="gy-3 align-items-center small">
                <Col md={6}>
                  <div className="fw-bold text-warning">
                    SunShare – Community Renewable Energy Exchange
                  </div>
                  <div className="text-light opacity-75">
                    Educational prototype for TechForChange 2026 • SDG 7 &amp; SDG 13 visibility platform.
                  </div>
                </Col>
                <Col md={6} className="text-md-end d-flex flex-wrap justify-content-md-end gap-3">
                  <Link to="/" className="text-light text-decoration-none opacity-75">
                    Home
                  </Link>
                  <Link to="/login/member" className="text-light text-decoration-none opacity-75">
                    Member Sign In
                  </Link>
                  <Link to="/login/coordinator" className="text-light text-decoration-none opacity-75">
                    Coordinator Sign In
                  </Link>
                  <Link to="/register" className="text-warning text-decoration-none fw-semibold">
                    Register
                  </Link>
                </Col>
              </Row>
            </Container>
          </footer>
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}
