import { useCallback, useEffect, useState } from 'react';
import { Badge, Button, Card, Col, Container, Form, Row } from 'react-bootstrap';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis
} from 'recharts';
import DisclaimerBanner from '../components/DisclaimerBanner';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import { insightsService } from '../services/insightsService';
import { extractApiError } from '../utils/errorUtils';
import { formatNumber } from '../utils/formatters';

export default function CommunityInsightsPage() {
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');
  const [insights, setInsights] = useState(null);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadInsights = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const y = year ? Number(year) : undefined;
      const m = month ? Number(month) : undefined;
      const [commData, trendData] = await Promise.all([
        insightsService.getCommunity({ year: y, month: m }),
        insightsService.getTrends({ year: y })
      ]);
      setInsights(commData);
      setTrends(trendData.trends || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load community insights').message);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-0">Community Energy Insights</h1>
          <div className="text-muted small">
            Data Basis: <Badge bg="success">{insights?.dataBasis || 'APPROVED_READINGS_ONLY'}</Badge>
          </div>
        </div>
      </div>

      <DisclaimerBanner title="Estimates & Educational Scope">
        <div>{insights?.selfConsumptionEstimateNote}</div>
        {insights?.emissionEstimate?.disclaimer && (
          <div className="mt-1">
            <strong>Avoided Emissions Assumption:</strong> {insights.emissionEstimate.disclaimer}
          </div>
        )}
      </DisclaimerBanner>

      <Card className="shadow-sm border-0 mb-4">
        <Card.Body>
          <Row className="g-2 align-items-end">
            <Col sm={4} md={3}>
              <Form.Label className="small mb-1">Filter Year</Form.Label>
              <Form.Control
                size="sm"
                type="number"
                placeholder="All years"
                value={year}
                onChange={(e) => setYear(e.target.value)}
              />
            </Col>
            <Col sm={4} md={3}>
              <Form.Label className="small mb-1">Filter Month</Form.Label>
              <Form.Select size="sm" value={month} onChange={(e) => setMonth(e.target.value)}>
                <option value="">All months</option>
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                  <option key={m} value={m}>
                    Month {m}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col sm={4} md={2}>
              <Button size="sm" variant="outline-success" className="w-100" onClick={loadInsights}>
                Refresh
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      <ErrorAlert message={error} />

      {loading ? (
        <LoadingSpinner message="Aggregating approved community readings..." />
      ) : (
        insights && (
          <>
            <Row className="g-3 mb-4">
              <Col sm={6} lg={3}>
                <StatCard
                  title="Approved Generation"
                  value={`${formatNumber(insights.totalApprovedGenerationKwh)} kWh`}
                  subtitle={`${insights.participatingInstallationsCount} participating installations`}
                  accent="success"
                />
              </Col>
              <Col sm={6} lg={3}>
                <StatCard
                  title="Approved Consumption"
                  value={`${formatNumber(insights.totalApprovedConsumptionKwh)} kWh`}
                  subtitle={`${insights.participatingMetersCount} consumption meters`}
                  accent="primary"
                />
              </Col>
              <Col sm={6} lg={3}>
                <StatCard
                  title="Est. Self-Consumption"
                  value={`${formatNumber(insights.estimatedSelfConsumptionKwh)} kWh`}
                  subtitle="ESTIMATE (MIN of prosumer gen/cons)"
                  accent="warning"
                />
              </Col>
              <Col sm={6} lg={3}>
                <StatCard
                  title="Est. Avoided CO2"
                  value={`${formatNumber(insights.emissionEstimate?.estimatedAvoidedCo2Kg)} kg`}
                  subtitle={`ESTIMATE @ ${insights.emissionEstimate?.factorKgCo2PerKwh} kg/kWh`}
                  accent="info"
                />
              </Col>
            </Row>

            <Row className="g-4">
              <Col lg={6}>
                <Card className="shadow-sm border-0 h-100">
                  <Card.Header className="bg-white fw-semibold">
                    Monthly Generation vs Consumption Trend (kWh)
                  </Card.Header>
                  <Card.Body>
                    {trends.length === 0 ? (
                      <div className="text-muted small py-5 text-center">
                        No approved readings available yet to chart monthly trends.
                      </div>
                    ) : (
                      <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                          <AreaChart data={trends}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="period" />
                            <YAxis />
                            <Tooltip />
                            <Legend />
                            <Area
                              type="monotone"
                              dataKey="generationKwh"
                              name="Generation (kWh)"
                              stroke="#198754"
                              fill="#19875433"
                            />
                            <Area
                              type="monotone"
                              dataKey="consumptionKwh"
                              name="Consumption (kWh)"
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

              <Col lg={6}>
                <Card className="shadow-sm border-0 h-100">
                  <Card.Header className="bg-white fw-semibold">
                    Approved Submissions per Month
                  </Card.Header>
                  <Card.Body>
                    {trends.length === 0 ? (
                      <div className="text-muted small py-5 text-center">
                        No approved readings available yet.
                      </div>
                    ) : (
                      <div style={{ width: '100%', height: 300 }}>
                        <ResponsiveContainer>
                          <BarChart data={trends}>
                            <CartesianGrid strokeDasharray="3 3" />
                            <XAxis dataKey="period" />
                            <YAxis allowDecimals={false} />
                            <Tooltip />
                            <Legend />
                            <Bar dataKey="approvedReadingsCount" name="Approved Readings" fill="#20c997" />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            </Row>
          </>
        )
      )}
    </Container>
  );
}
