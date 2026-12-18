import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, Col, Container, ListGroup, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { Area, AreaChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import DisclaimerBanner from '../components/DisclaimerBanner';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import SolarWindowCard from '../components/SolarWindowCard';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { dashboardService } from '../services/dashboardService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatNumber, formatPeriod } from '../utils/formatters';

export default function MemberDashboardPage() {
  const { user, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboard, setDashboard] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardService.getMemberDashboard();
      setDashboard(res);
      refreshProfile();
    } catch (err) {
      setError(extractApiError(err, 'Failed to load member dashboard').message);
    } finally {
      setLoading(false);
    }
  }, [refreshProfile]);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingSpinner message="Loading member dashboard..." />;

  return (
    <Container className="py-4">
      {/* Header & Quick Actions */}
      <Card className="border-0 shadow-sm mb-4 sunshare-auth-panel-member">
        <Card.Body className="p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <div className="d-flex align-items-center gap-2 mb-1">
                <Badge bg={user?.prosumer ? 'warning' : 'light'} text="dark">
                  {user?.prosumer ? 'PROSUMER (Renewable Owner)' : 'COMMUNITY MEMBER'}
                </Badge>
                {user?.locality && <span className="small opacity-75">{user.locality}</span>}
              </div>
              <h1 className="h3 fw-bold mb-1">Welcome, {user?.fullName}</h1>
              <div className="small opacity-75">
                {user?.prosumer
                  ? 'Manage your renewable installations, submit monthly generation/consumption readings, and monitor approvals.'
                  : 'Register consumption meters or a solar installation, submit monthly readings, and explore community initiatives.'}
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Button as={Link} to="/installations" variant="warning" size="sm" className="fw-semibold">
                + Register Installation
              </Button>
              <Button as={Link} to="/meters" variant="outline-light" size="sm">
                + Register Meter
              </Button>
              <Button as={Link} to="/readings/new" variant="light" size="sm" className="fw-semibold">
                Submit Reading
              </Button>
              <Button as={Link} to="/insights" variant="outline-light" size="sm">
                Community Insights
              </Button>
              <Button as={Link} to="/community" variant="outline-light" size="sm">
                Initiatives
              </Button>
            </div>
          </div>
        </Card.Body>
      </Card>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {!dashboard && error && (
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body className="text-center py-4">
            <p className="text-muted small mb-3">Unable to load your member statistics right now.</p>
            <Button variant="success" size="sm" onClick={loadDashboard}>
              Retry Dashboard Load
            </Button>
          </Card.Body>
        </Card>
      )}
      <DisclaimerBanner />

      {dashboard && (
        <>
          {/* Member & Prosumer KPI Cards */}
          <Row className="g-3 mb-4">
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Installations"
                value={dashboard.totalInstallations}
                subtitle="Active renewable assets"
                accent="success"
              />
            </Col>
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Meters"
                value={dashboard.totalMeters}
                subtitle="Active consumption meters"
                accent="primary"
              />
            </Col>
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Recorded Generation"
                value={`${formatNumber(dashboard.totalRecordedGenerationKwh, 1)} kWh`}
                subtitle="Across your submissions"
                accent="success"
              />
            </Col>
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Recorded Consumption"
                value={`${formatNumber(dashboard.totalRecordedConsumptionKwh, 1)} kWh`}
                subtitle="Across your submissions"
                accent="info"
              />
            </Col>
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Approved Readings"
                value={dashboard.approvedReadingsCount}
                subtitle={`Of ${dashboard.totalReadingsCount} total submitted`}
                accent="success"
              />
            </Col>
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Pending / Rejected"
                value={`${dashboard.pendingReadingsCount} / ${dashboard.rejectedReadingsCount}`}
                subtitle="Pending vs Rejected"
                accent="warning"
              />
            </Col>
          </Row>

          {/* Solar Window Recommendation & Community Energy Trends */}
          <Row className="g-4 mb-4">
            <Col lg={5}>
              <SolarWindowCard />
            </Col>
            <Col lg={7}>
              <Card className="shadow-sm border-0 h-100">
                <Card.Header className="bg-white d-flex justify-content-between align-items-center">
                  <div>
                    <span className="fw-semibold">Community Energy Trends</span>{' '}
                    <Badge bg="success" className="ms-1">
                      APPROVED ONLY
                    </Badge>
                  </div>
                  <Link to="/insights" className="small text-decoration-none">
                    Full insights &rarr;
                  </Link>
                </Card.Header>
                <Card.Body>
                  <div className="d-flex flex-wrap gap-3 small text-muted mb-3">
                    <span>
                      <strong>Community Gen:</strong>{' '}
                      {formatNumber(dashboard.communityInsights?.totalApprovedGenerationKwh)} kWh
                    </span>
                    <span>
                      <strong>Community Cons:</strong>{' '}
                      {formatNumber(dashboard.communityInsights?.totalApprovedConsumptionKwh)} kWh
                    </span>
                    <span>
                      <strong>Est. Avoided CO₂:</strong>{' '}
                      {formatNumber(dashboard.communityInsights?.emissionEstimate?.estimatedAvoidedCo2Kg)} kg
                    </span>
                  </div>
                  {dashboard.communityTrends.length === 0 ? (
                    <div className="text-muted small py-5 text-center">
                      No coordinator-approved community readings recorded yet.
                    </div>
                  ) : (
                    <div style={{ width: '100%', height: 220 }}>
                      <ResponsiveContainer>
                        <AreaChart data={dashboard.communityTrends}>
                          <CartesianGrid strokeDasharray="3 3" />
                          <XAxis dataKey="period" />
                          <YAxis />
                          <Tooltip />
                          <Legend />
                          <Area
                            type="monotone"
                            dataKey="generationKwh"
                            name="Approved Gen (kWh)"
                            stroke="#198754"
                            fill="#19875433"
                          />
                          <Area
                            type="monotone"
                            dataKey="consumptionKwh"
                            name="Approved Cons (kWh)"
                            stroke="#0d6efd"
                            fill="#0d6efd33"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Recent Reading History & Notifications */}
          <Row className="g-4">
            <Col lg={7}>
              <Card className="shadow-sm border-0 h-100">
                <Card.Header className="bg-white d-flex justify-content-between align-items-center">
                  <span className="fw-semibold">Recent Reading History</span>
                  <Link to="/readings" className="small text-decoration-none">
                    View all history &rarr;
                  </Link>
                </Card.Header>
                <Card.Body className="p-0">
                  {dashboard.recentReadings.length === 0 ? (
                    <div className="p-4 text-muted small">
                      No readings submitted yet. Register an installation or meter, then submit your first reading.
                    </div>
                  ) : (
                    <Table responsive hover className="mb-0 align-middle small">
                      <thead className="table-light">
                        <tr>
                          <th>Source</th>
                          <th>Period</th>
                          <th className="text-end">Gen (kWh)</th>
                          <th className="text-end">Cons (kWh)</th>
                          <th>Status</th>
                        </tr>
                      </thead>
                      <tbody>
                        {dashboard.recentReadings.map((r) => (
                          <tr key={r.id}>
                            <td>
                              {r.sourceType === 'INSTALLATION' ? (
                                <Link to={`/installations/${r.sourceId}`} className="text-decoration-none fw-semibold">
                                  {r.sourceName}
                                </Link>
                              ) : (
                                <span className="fw-semibold">{r.sourceName}</span>
                              )}
                            </td>
                            <td>{formatPeriod(r.periodYear, r.periodMonth)}</td>
                            <td className="text-end">{formatNumber(r.generationKwh, 3)}</td>
                            <td className="text-end">{formatNumber(r.consumptionKwh, 3)}</td>
                            <td>
                              <StatusBadge status={r.status} />
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </Table>
                  )}
                </Card.Body>
              </Card>
            </Col>

            <Col lg={5}>
              <Card className="shadow-sm border-0 h-100">
                <Card.Header className="bg-white d-flex justify-content-between align-items-center">
                  <div>
                    <span className="fw-semibold">Notifications</span>{' '}
                    {dashboard.unreadNotificationsCount > 0 && (
                      <Badge bg="warning" text="dark" pill>
                        {dashboard.unreadNotificationsCount} unread
                      </Badge>
                    )}
                  </div>
                  <Link to="/notifications" className="small text-decoration-none">
                    View all &rarr;
                  </Link>
                </Card.Header>
                <ListGroup variant="flush">
                  {dashboard.recentNotifications.length === 0 ? (
                    <ListGroup.Item className="text-muted small py-4">
                      No notifications yet. You will be notified when a coordinator reviews your submissions.
                    </ListGroup.Item>
                  ) : (
                    dashboard.recentNotifications.map((n) => (
                      <ListGroup.Item key={n.id} className={n.read ? 'text-muted' : 'fw-semibold bg-light'}>
                        <div className="d-flex justify-content-between small">
                          <span>{n.title}</span>
                          {!n.read && <StatusBadge status="PENDING" />}
                        </div>
                        <div className="small fw-normal mt-1">{n.message}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {formatDateTime(n.createdAt)}
                        </div>
                      </ListGroup.Item>
                    ))
                  )}
                </ListGroup>
              </Card>
            </Col>
          </Row>
        </>
      )}
    </Container>
  );
}
