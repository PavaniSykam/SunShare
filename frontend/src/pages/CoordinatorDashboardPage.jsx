import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Container, ListGroup, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import DisclaimerBanner from '../components/DisclaimerBanner';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { dashboardService } from '../services/dashboardService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatNumber, formatPeriod } from '../utils/formatters';

export default function CoordinatorDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [dashboard, setDashboard] = useState(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const res = await dashboardService.getCoordinatorDashboard();
      setDashboard(res);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load coordinator dashboard').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  if (loading) return <LoadingSpinner message="Loading coordinator control center..." />;

  return (
    <Container className="py-4">
      {/* Coordinator Banner */}
      <Card className="border-0 shadow-sm mb-4 sunshare-auth-panel-coordinator">
        <Card.Body className="p-4">
          <div className="d-flex flex-wrap justify-content-between align-items-center gap-3">
            <div>
              <Badge bg="info" text="dark" className="mb-1">
                COORDINATOR CONTROL CENTER
              </Badge>
              <h1 className="h3 fw-bold mb-1">Cooperative Overview – {user?.fullName}</h1>
              <div className="small opacity-75">
                Verify pending readings, monitor community data quality, moderate initiative posts, and export CSV reports.
              </div>
            </div>
            <div className="d-flex flex-wrap gap-2">
              <Button as={Link} to="/coordinator/reviews" variant="warning" size="sm" className="fw-semibold">
                Pending Queue ({dashboard?.pendingApprovalsCount ?? 0})
              </Button>
              <Button as={Link} to="/reports" variant="light" size="sm" className="fw-semibold">
                Reports &amp; CSV Export
              </Button>
              <Button as={Link} to="/community" variant="outline-light" size="sm">
                Moderate Board ({dashboard?.flaggedPostsCount ?? 0} flagged)
              </Button>
              <Button as={Link} to="/insights" variant="outline-info" size="sm">
                Community Insights
              </Button>
            </div>
          </div>
        </Card.Body>
      </Card>

      <ErrorAlert message={error} onClose={() => setError('')} />
      {!dashboard && error && (
        <Card className="border-0 shadow-sm mb-4">
          <Card.Body className="text-center py-4">
            <p className="text-muted small mb-3">Unable to load coordinator dashboard statistics right now.</p>
            <Button variant="primary" size="sm" onClick={loadDashboard}>
              Retry Dashboard Load
            </Button>
          </Card.Body>
        </Card>
      )}
      <DisclaimerBanner />

      {dashboard && (
        <>
          {/* Primary Coordinator Counts */}
          <Row className="g-3 mb-4">
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Registered Members"
                value={dashboard.totalRegisteredMembers}
                subtitle="Active MEMBER accounts"
                accent="primary"
              />
            </Col>
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Installations"
                value={dashboard.totalInstallations}
                subtitle={`${dashboard.activeInstallations} currently active`}
                accent="success"
              />
            </Col>
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Submitted Readings"
                value={dashboard.totalSubmittedReadings}
                subtitle="All statuses combined"
                accent="info"
              />
            </Col>
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Pending Approvals"
                value={dashboard.pendingApprovalsCount}
                subtitle="Awaiting coordinator review"
                accent="warning"
              />
            </Col>
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Approved Readings"
                value={dashboard.approvedReadingsCount}
                subtitle="Included in official totals"
                accent="success"
              />
            </Col>
            <Col sm={6} lg={4} xl={2}>
              <StatCard
                title="Rejected Readings"
                value={dashboard.rejectedReadingsCount}
                subtitle="Excluded from official totals"
                accent="danger"
              />
            </Col>
          </Row>

          {/* Community Generation & Consumption Summaries */}
          <Row className="g-3 mb-4">
            <Col md={4}>
              <StatCard
                title="Official Approved Generation"
                value={`${formatNumber(dashboard.communityInsights?.totalApprovedGenerationKwh)} kWh`}
                subtitle={`${dashboard.communityInsights?.participatingInstallationsCount ?? 0} participating installations`}
                accent="success"
              />
            </Col>
            <Col md={4}>
              <StatCard
                title="Official Approved Consumption"
                value={`${formatNumber(dashboard.communityInsights?.totalApprovedConsumptionKwh)} kWh`}
                subtitle={`${dashboard.communityInsights?.participatingMetersCount ?? 0} participating meters`}
                accent="primary"
              />
            </Col>
            <Col md={4}>
              <StatCard
                title="Est. Avoided CO₂ / Factor"
                value={`${formatNumber(dashboard.communityInsights?.emissionEstimate?.estimatedAvoidedCo2Kg)} kg`}
                subtitle={
                  dashboard.activeEmissionFactor
                    ? `${dashboard.activeEmissionFactor.kgCo2PerKwh} kg/kWh (${dashboard.activeEmissionFactor.region})`
                    : 'No active emission factor'
                }
                accent="info"
              />
            </Col>
          </Row>

          {/* Data-Quality Alerts & Recent Review Activity */}
          <Row className="g-4 mb-4">
            <Col lg={5}>
              <Card className="shadow-sm border-0 h-100">
                <Card.Header className="bg-white fw-semibold d-flex justify-content-between align-items-center">
                  <span>Data-Quality &amp; Operations Alerts</span>
                  <Badge bg={dashboard.dataQualityAlerts.length > 0 ? 'warning' : 'success'} text={dashboard.dataQualityAlerts.length > 0 ? 'dark' : undefined}>
                    {dashboard.dataQualityAlerts.length}
                  </Badge>
                </Card.Header>
                <Card.Body className="d-flex flex-column gap-2">
                  {dashboard.dataQualityAlerts.length === 0 ? (
                    <Alert variant="success" className="mb-0 small">
                      No pending data-quality or moderation alerts. All queues are clear!
                    </Alert>
                  ) : (
                    dashboard.dataQualityAlerts.map((alert) => (
                      <Alert key={alert.code} variant={alert.severity} className="mb-0 py-2 px-3 small">
                        <div className="d-flex justify-content-between align-items-start gap-2">
                          <div>
                            <div className="fw-bold">{alert.title}</div>
                            <div>{alert.message}</div>
                          </div>
                          {alert.actionPath && (
                            <Button as={Link} to={alert.actionPath} size="sm" variant="outline-dark" className="flex-shrink-0">
                              Open
                            </Button>
                          )}
                        </div>
                      </Alert>
                    ))
                  )}
                </Card.Body>
              </Card>
            </Col>

            <Col lg={7}>
              <Card className="shadow-sm border-0 h-100">
                <Card.Header className="bg-white fw-semibold d-flex justify-content-between align-items-center">
                  <span>Recent Review Activity</span>
                  <Link to="/coordinator/reviews" className="small text-decoration-none">
                    Go to queue &rarr;
                  </Link>
                </Card.Header>
                <ListGroup variant="flush">
                  {dashboard.recentReviews.length === 0 ? (
                    <ListGroup.Item className="text-muted small py-4">
                      No coordinator reviews recorded yet.
                    </ListGroup.Item>
                  ) : (
                    dashboard.recentReviews.map((rev) => (
                      <ListGroup.Item key={rev.reviewId} className="small">
                        <div className="d-flex justify-content-between align-items-center">
                          <div>
                            <StatusBadge status={rev.decision} />{' '}
                            <span className="fw-semibold ms-1">
                              {rev.sourceName} ({rev.period})
                            </span>
                          </div>
                          <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                            {formatDateTime(rev.reviewedAt)}
                          </span>
                        </div>
                        <div className="text-muted mt-1">
                          Submitted by {rev.submittedByName} • Reviewed by {rev.reviewerName}
                        </div>
                        {rev.reviewComment && (
                          <div className="mt-1 fst-italic">“{rev.reviewComment}”</div>
                        )}
                      </ListGroup.Item>
                    ))
                  )}
                </ListGroup>
              </Card>
            </Col>
          </Row>

          {/* Pending Queue Preview */}
          <Card className="shadow-sm border-0">
            <Card.Header className="bg-white d-flex justify-content-between align-items-center">
              <span className="fw-semibold">Oldest Pending Submissions</span>
              <Link to="/coordinator/reviews" className="small text-decoration-none">
                Open full review queue &rarr;
              </Link>
            </Card.Header>
            <Card.Body className="p-0">
              {dashboard.oldestPendingReadings.length === 0 ? (
                <div className="p-4 text-muted small">All reading submissions have been reviewed!</div>
              ) : (
                <Table responsive hover className="mb-0 align-middle small">
                  <thead className="table-light">
                    <tr>
                      <th>ID</th>
                      <th>Submitted By</th>
                      <th>Source</th>
                      <th>Period</th>
                      <th className="text-end">Generation (kWh)</th>
                      <th className="text-end">Consumption (kWh)</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.oldestPendingReadings.map((r) => (
                      <tr key={r.id}>
                        <td>#{r.id}</td>
                        <td>{r.submittedByName}</td>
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
        </>
      )}
    </Container>
  );
}
