import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Container, Row } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ConfirmModal from '../components/ConfirmModal';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { insightsService } from '../services/insightsService';
import { installationService } from '../services/installationService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatEnumLabel, formatNumber } from '../utils/formatters';

export default function InstallationDetailPage() {
  const { id } = useParams();
  const { user, refreshProfile } = useAuth();
  const [installation, setInstallation] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');
  const [showDeactivate, setShowDeactivate] = useState(false);
  const [deactivating, setDeactivating] = useState(false);

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const [instData, insightData] = await Promise.all([
        installationService.getById(id),
        insightsService.getInstallation(id)
      ]);
      setInstallation(instData);
      setInsights(insightData);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load installation details').message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDeactivate = async () => {
    setDeactivating(true);
    try {
      const updated = await installationService.deactivate(id);
      setInstallation(updated);
      setShowDeactivate(false);
      setFeedback('Installation deactivated. Historical approved readings remain intact.');
      await refreshProfile();
    } catch (err) {
      setError(extractApiError(err, 'Failed to deactivate installation').message);
      setShowDeactivate(false);
    } finally {
      setDeactivating(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading installation details..." />;

  const isOwner = installation && user && installation.ownerId === user.id;

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <Button as={Link} to="/installations" variant="link" className="p-0 text-decoration-none small">
            &larr; Back to Installations
          </Button>
          <h1 className="h3 fw-bold mt-1 mb-0">{installation?.name || 'Installation Details'}</h1>
          {installation && (
            <div className="text-muted small">
              {formatEnumLabel(installation.installationType)} • {installation.locationArea} •{' '}
              <StatusBadge status={installation.active ? 'ACTIVE' : 'INACTIVE'} />
            </div>
          )}
        </div>
        {installation && isOwner && (
          <div className="d-flex gap-2">
            {installation.active && (
              <>
                <Button
                  as={Link}
                  to={`/readings/new?sourceType=INSTALLATION&installationId=${installation.id}`}
                  variant="success"
                  size="sm"
                >
                  + Submit Reading
                </Button>
                <Button variant="outline-warning" size="sm" onClick={() => setShowDeactivate(true)}>
                  Deactivate
                </Button>
              </>
            )}
          </div>
        )}
      </div>

      {feedback && (
        <Alert variant="success" dismissible onClose={() => setFeedback('')}>
          {feedback}
        </Alert>
      )}
      <ErrorAlert message={error} />

      {installation && insights && (
        <>
          <Row className="g-3 mb-4">
            <Col md={4}>
              <StatCard
                title="Rated Capacity"
                value={`${formatNumber(installation.capacityKw)} kW`}
                subtitle={`Commissioned ${installation.commissioningDate}`}
                accent="primary"
              />
            </Col>
            <Col md={4}>
              <StatCard
                title="Approved Generation"
                value={`${formatNumber(insights.approvedGenerationKwh, 3)} kWh`}
                subtitle="From APPROVED readings only"
                accent="success"
              />
            </Col>
            <Col md={4}>
              <StatCard
                title="Approved Consumption"
                value={`${formatNumber(insights.approvedConsumptionKwh, 3)} kWh`}
                subtitle="Associated approved consumption"
                accent="warning"
              />
            </Col>
          </Row>

          <Card className="shadow-sm border-0 mb-4">
            <Card.Header className="bg-white fw-semibold">Asset Metadata</Card.Header>
            <Card.Body className="small">
              <Row className="g-2">
                <Col sm={6} md={3}>
                  <div className="text-muted">Owner</div>
                  <div className="fw-semibold">{installation.ownerName}</div>
                </Col>
                <Col sm={6} md={3}>
                  <div className="text-muted">Location Area</div>
                  <div className="fw-semibold">{installation.locationArea}</div>
                </Col>
                <Col sm={6} md={3}>
                  <div className="text-muted">Registered At</div>
                  <div className="fw-semibold">{formatDateTime(installation.createdAt)}</div>
                </Col>
                <Col sm={6} md={3}>
                  <div className="text-muted">Last Updated</div>
                  <div className="fw-semibold">{formatDateTime(installation.updatedAt)}</div>
                </Col>
              </Row>
            </Card.Body>
          </Card>

          <Card className="shadow-sm border-0">
            <Card.Header className="bg-white fw-semibold">
              Monthly Approved Generation vs Consumption (kWh)
            </Card.Header>
            <Card.Body>
              {insights.monthlySeries.length === 0 ? (
                <div className="text-muted small py-4 text-center">
                  No approved monthly readings recorded for this installation yet.
                </div>
              ) : (
                <div style={{ width: '100%', height: 320 }}>
                  <ResponsiveContainer>
                    <BarChart data={insights.monthlySeries}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="period" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
                      <Bar dataKey="generationKwh" name="Generation (kWh)" fill="#198754" />
                      <Bar dataKey="consumptionKwh" name="Consumption (kWh)" fill="#0d6efd" />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </Card.Body>
          </Card>
        </>
      )}

      <ConfirmModal
        show={showDeactivate}
        title="Deactivate Installation"
        body={`Deactivate "${installation?.name}"? Historical approved readings stay preserved, and new readings will be blocked.`}
        confirmLabel="Deactivate"
        confirmVariant="warning"
        loading={deactivating}
        onCancel={() => setShowDeactivate(false)}
        onConfirm={handleDeactivate}
      />
    </Container>
  );
}
