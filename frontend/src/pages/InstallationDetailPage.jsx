import { useEffect, useState } from 'react';
import { Button, Card, Col, Container, Row } from 'react-bootstrap';
import { Link, useParams } from 'react-router-dom';
import { Bar, BarChart, CartesianGrid, Legend, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { insightsService } from '../services/insightsService';
import { installationService } from '../services/installationService';
import { extractApiError } from '../utils/errorUtils';
import { formatEnumLabel, formatNumber } from '../utils/formatters';

export default function InstallationDetailPage() {
  const { id } = useParams();
  const [installation, setInstallation] = useState(null);
  const [insights, setInsights] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError('');
      try {
        const [instData, insightData] = await Promise.all([
          installationService.getById(id),
          insightsService.getInstallation(id)
        ]);
        if (active) {
          setInstallation(instData);
          setInsights(insightData);
        }
      } catch (err) {
        if (active) setError(extractApiError(err, 'Failed to load installation details').message);
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
  }, [id]);

  if (loading) return <LoadingSpinner message="Loading installation insights..." />;

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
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
        <Button as={Link} to="/readings/new" variant="success" size="sm">
          Submit Reading
        </Button>
      </div>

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
    </Container>
  );
}
