import { useEffect, useState } from 'react';
import { Button, Card, Col, Container, ListGroup, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import DisclaimerBanner from '../components/DisclaimerBanner';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { insightsService } from '../services/insightsService';
import { installationService } from '../services/installationService';
import { meterService } from '../services/meterService';
import { notificationService } from '../services/notificationService';
import { readingService } from '../services/readingService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatNumber, formatPeriod } from '../utils/formatters';

export default function MemberDashboardPage() {
  const { user, refreshProfile } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [data, setData] = useState({
    installations: { totalElements: 0, content: [] },
    meters: { totalElements: 0, content: [] },
    readings: { totalElements: 0, content: [] },
    notifications: { content: [] },
    community: null
  });

  useEffect(() => {
    let active = true;
    async function loadDashboard() {
      setLoading(true);
      setError('');
      try {
        const [inst, meters, readings, notifs, community] = await Promise.all([
          installationService.list({ page: 0, size: 5 }),
          meterService.list({ page: 0, size: 5 }),
          readingService.list({ page: 0, size: 5 }),
          notificationService.list({ page: 0, size: 5 }),
          insightsService.getCommunity()
        ]);
        if (active) {
          setData({ installations: inst, meters, readings, notifications: notifs, community });
          refreshProfile();
        }
      } catch (err) {
        if (active) setError(extractApiError(err).message);
      } finally {
        if (active) setLoading(false);
      }
    }
    loadDashboard();
  }, [refreshProfile]);

  if (loading) return <LoadingSpinner message="Loading member dashboard..." />;

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-0">Hello, {user?.fullName}</h1>
          <div className="text-muted small">
            Status: {user?.prosumer ? 'Prosumer (Renewable Owner)' : 'Member (Consumer)'}
            {user?.locality ? ` • ${user.locality}` : ''}
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to="/installations" variant="outline-success" size="sm">
            + Register Installation
          </Button>
          <Button as={Link} to="/meters" variant="outline-primary" size="sm">
            + Register Meter
          </Button>
          <Button as={Link} to="/readings/new" variant="success" size="sm">
            Submit Monthly Reading
          </Button>
        </div>
      </div>

      <ErrorAlert message={error} />
      <DisclaimerBanner />

      <Row className="g-3 mb-4">
        <Col sm={6} lg={3}>
          <StatCard
            title="My Installations"
            value={data.installations.totalElements}
            subtitle="Registered renewable systems"
            accent="success"
          />
        </Col>
        <Col sm={6} lg={3}>
          <StatCard
            title="My Meters"
            value={data.meters.totalElements}
            subtitle="Consumption meters"
            accent="primary"
          />
        </Col>
        <Col sm={6} lg={3}>
          <StatCard
            title="My Submissions"
            value={data.readings.totalElements}
            subtitle="Total monthly readings"
            accent="warning"
          />
        </Col>
        <Col sm={6} lg={3}>
          <StatCard
            title="Community Approved Gen."
            value={`${formatNumber(data.community?.totalApprovedGenerationKwh)} kWh`}
            subtitle="Verified APPROVED readings only"
            accent="info"
          />
        </Col>
      </Row>

      <Row className="g-4">
        <Col lg={7}>
          <Card className="shadow-sm border-0 h-100">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center">
              <span className="fw-semibold">Recent Reading Submissions</span>
              <Link to="/readings" className="small text-decoration-none">
                View all
              </Link>
            </Card.Header>
            <Card.Body className="p-0">
              {data.readings.content.length === 0 ? (
                <div className="p-4 text-muted small">
                  No readings submitted yet. Register an installation or meter first, then submit your first monthly reading.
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
                    {data.readings.content.map((r) => (
                      <tr key={r.id}>
                        <td>{r.sourceName}</td>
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
              <span className="fw-semibold">Recent Notifications</span>
              <Link to="/notifications" className="small text-decoration-none">
                View all
              </Link>
            </Card.Header>
            <ListGroup variant="flush">
              {data.notifications.content.length === 0 ? (
                <ListGroup.Item className="text-muted small py-4">
                  No notifications yet. You will be notified when a coordinator reviews your readings.
                </ListGroup.Item>
              ) : (
                data.notifications.content.map((n) => (
                  <ListGroup.Item key={n.id} className={n.read ? 'text-muted' : 'fw-semibold'}>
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
    </Container>
  );
}
