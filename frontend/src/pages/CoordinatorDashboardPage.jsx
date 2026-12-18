import { useEffect, useState } from 'react';
import { Button, Card, Col, Container, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import DisclaimerBanner from '../components/DisclaimerBanner';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { emissionFactorService } from '../services/emissionFactorService';
import { insightsService } from '../services/insightsService';
import { readingService } from '../services/readingService';
import { extractApiError } from '../utils/errorUtils';
import { formatNumber, formatPeriod } from '../utils/formatters';

export default function CoordinatorDashboardPage() {
  const { user } = useAuth();
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pending, setPending] = useState({ totalElements: 0, content: [] });
  const [community, setCommunity] = useState(null);
  const [factors, setFactors] = useState([]);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [pendingRes, commRes, factorRes] = await Promise.all([
          readingService.listPending({ page: 0, size: 5 }),
          insightsService.getCommunity(),
          emissionFactorService.listAll()
        ]);
        if (active) {
          setPending(pendingRes);
          setCommunity(commRes);
          setFactors(factorRes || []);
        }
      } catch (err) {
        if (active) setError(extractApiError(err, 'Failed to load coordinator dashboard').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
  }, []);

  if (loading) return <LoadingSpinner message="Loading coordinator workspace..." />;

  const activeFactor = factors.find((f) => f.active) || factors[0];

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-0">Coordinator Dashboard</h1>
          <div className="text-muted small">Signed in as {user?.fullName} (COORDINATOR)</div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to="/coordinator/reviews" variant="warning" size="sm">
            Review Pending Queue ({pending.totalElements})
          </Button>
          <Button as={Link} to="/reports" variant="success" size="sm">
            Reports &amp; CSV Export
          </Button>
        </div>
      </div>

      <ErrorAlert message={error} />
      <DisclaimerBanner />

      <Row className="g-3 mb-4">
        <Col sm={6} lg={3}>
          <StatCard
            title="Pending Reviews"
            value={pending.totalElements}
            subtitle="Readings awaiting verification"
            accent="warning"
          />
        </Col>
        <Col sm={6} lg={3}>
          <StatCard
            title="Approved Generation"
            value={`${formatNumber(community?.totalApprovedGenerationKwh)} kWh`}
            subtitle={`${community?.participatingInstallationsCount ?? 0} participating installations`}
            accent="success"
          />
        </Col>
        <Col sm={6} lg={3}>
          <StatCard
            title="Approved Consumption"
            value={`${formatNumber(community?.totalApprovedConsumptionKwh)} kWh`}
            subtitle={`${community?.approvedReadingsCount ?? 0} approved readings`}
            accent="primary"
          />
        </Col>
        <Col sm={6} lg={3}>
          <StatCard
            title="Active Emission Factor"
            value={activeFactor ? `${activeFactor.kgCo2PerKwh} kg/kWh` : 'Not Set'}
            subtitle={activeFactor?.sourceName || 'Configure in Reports'}
            accent="info"
          />
        </Col>
      </Row>

      <Card className="shadow-sm border-0">
        <Card.Header className="bg-white d-flex justify-content-between align-items-center">
          <span className="fw-semibold">Oldest Pending Submissions</span>
          <Link to="/coordinator/reviews" className="small text-decoration-none">
            Open full queue
          </Link>
        </Card.Header>
        <Card.Body className="p-0">
          {pending.content.length === 0 ? (
            <div className="p-4 text-muted small">All reading submissions have been reviewed!</div>
          ) : (
            <Table responsive hover className="mb-0 align-middle small">
              <thead className="table-light">
                <tr>
                  <th>Submitted By</th>
                  <th>Source</th>
                  <th>Period</th>
                  <th className="text-end">Generation (kWh)</th>
                  <th className="text-end">Consumption (kWh)</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {pending.content.map((r) => (
                  <tr key={r.id}>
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
    </Container>
  );
}
