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
import { meterService } from '../services/meterService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatNumber } from '../utils/formatters';

export default function MeterDetailPage() {
  const { id } = useParams();
  const { user, refreshProfile } = useAuth();
  const [meter, setMeter] = useState(null);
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
      const [meterData, insightData] = await Promise.all([
        meterService.getById(id),
        insightsService.getMeter(id)
      ]);
      setMeter(meterData);
      setInsights(insightData);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load meter details').message);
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
      const updated = await meterService.deactivate(id);
      setMeter(updated);
      setShowDeactivate(false);
      setFeedback('Consumption meter deactivated. Historical approved readings remain preserved.');
      await refreshProfile();
    } catch (err) {
      setError(extractApiError(err, 'Failed to deactivate meter').message);
      setShowDeactivate(false);
    } finally {
      setDeactivating(false);
    }
  };

  if (loading) return <LoadingSpinner message="Loading meter details..." />;

  const isOwner = meter && user && meter.ownerId === user.id;

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <Button as={Link} to="/meters" variant="link" className="p-0 text-decoration-none small">
            &larr; Back to Meters
          </Button>
          <h1 className="h3 fw-bold mt-1 mb-0">{meter?.label || 'Meter Details'}</h1>
          {meter && (
            <div className="text-muted small">
              Meter #{meter.meterNumber} • {meter.locationArea} •{' '}
              <StatusBadge status={meter.active ? 'ACTIVE' : 'INACTIVE'} />
            </div>
          )}
        </div>
        {meter && isOwner && meter.active && (
          <div className="d-flex gap-2">
            <Button
              as={Link}
              to={`/readings/new?sourceType=METER&memberMeterId=${meter.id}`}
              variant="primary"
              size="sm"
            >
              + Submit Consumption Reading
            </Button>
            <Button variant="outline-warning" size="sm" onClick={() => setShowDeactivate(true)}>
              Deactivate
            </Button>
          </div>
        )}
      </div>

      {feedback && (
        <Alert variant="success" dismissible onClose={() => setFeedback('')}>
          {feedback}
        </Alert>
      )}
      <ErrorAlert message={error} />

      {meter && insights && (
        <>
          <Row className="g-3 mb-4">
            <Col md={4}>
              <StatCard title="Meter Number" value={meter.meterNumber} subtitle={meter.locationArea} accent="primary" />
            </Col>
            <Col md={4}>
              <StatCard
                title="Approved Consumption"
                value={`${formatNumber(insights.approvedConsumptionKwh, 3)} kWh`}
                subtitle="From APPROVED readings only"
                accent="info"
              />
            </Col>
            <Col md={4}>
              <StatCard
                title="Owner"
                value={meter.ownerName}
                subtitle={`Registered ${formatDateTime(meter.createdAt)}`}
                accent="success"
              />
            </Col>
          </Row>

          <Card className="shadow-sm border-0">
            <Card.Header className="bg-white fw-semibold">
              Monthly Approved Consumption History (kWh)
            </Card.Header>
            <Card.Body>
              {insights.monthlySeries.length === 0 ? (
                <div className="text-muted small py-4 text-center">
                  No approved monthly readings recorded for this meter yet.
                </div>
              ) : (
                <div style={{ width: '100%', height: 300 }}>
                  <ResponsiveContainer>
                    <BarChart data={insights.monthlySeries}>
                      <CartesianGrid strokeDasharray="3 3" />
                      <XAxis dataKey="period" />
                      <YAxis />
                      <Tooltip />
                      <Legend />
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
        title="Deactivate Consumption Meter"
        body={`Deactivate "${meter?.label}"? Historical approved readings stay preserved, and new submissions will be blocked.`}
        confirmLabel="Deactivate"
        confirmVariant="warning"
        loading={deactivating}
        onCancel={() => setShowDeactivate(false)}
        onConfirm={handleDeactivate}
      />
    </Container>
  );
}
