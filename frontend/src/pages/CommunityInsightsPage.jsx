import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Container, Form, ProgressBar, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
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
import SolarWindowCard from '../components/SolarWindowCard';
import StatCard from '../components/StatCard';
import { useAuth } from '../hooks/useAuth';
import { insightsService } from '../services/insightsService';
import { installationService } from '../services/installationService';
import { extractApiError } from '../utils/errorUtils';
import { formatNumber } from '../utils/formatters';

const MONTH_OPTIONS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' }
];

export default function CommunityInsightsPage() {
  const { isCoordinator } = useAuth();
  const [year, setYear] = useState('');
  const [month, setMonth] = useState('');

  const [insights, setInsights] = useState(null);
  const [trends, setTrends] = useState([]);
  const [comparisons, setComparisons] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Installation-level insights selector state
  const [installations, setInstallations] = useState([]);
  const [selectedInstallationId, setSelectedInstallationId] = useState('');
  const [installationInsights, setInstallationInsights] = useState(null);
  const [installationLoading, setInstallationLoading] = useState(false);
  const [installationError, setInstallationError] = useState('');

  const loadInsights = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const y = year ? Number(year) : undefined;
      const m = month ? Number(month) : undefined;
      const [commData, trendData, comparisonData] = await Promise.all([
        insightsService.getCommunity({ year: y, month: m }),
        insightsService.getTrends({ year: y }),
        insightsService.getComparisons({ year: y, month: m })
      ]);
      setInsights(commData);
      setTrends(trendData.trends || []);
      setComparisons(comparisonData);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load community insights').message);
    } finally {
      setLoading(false);
    }
  }, [year, month]);

  useEffect(() => {
    loadInsights();
  }, [loadInsights]);

  useEffect(() => {
    let active = true;
    installationService
      .list({ page: 0, size: 50 })
      .then((res) => {
        if (!active) return;
        const list = res?.content || [];
        setInstallations(list);
        if (list.length > 0) {
          setSelectedInstallationId(String(list[0].id));
        }
      })
      .catch(() => {
        // Handled cleanly via empty state
      });
    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    if (!selectedInstallationId) {
      setInstallationInsights(null);
      return;
    }
    let active = true;
    setInstallationLoading(true);
    setInstallationError('');
    insightsService
      .getInstallation(selectedInstallationId)
      .then((res) => {
        if (active) setInstallationInsights(res);
      })
      .catch((err) => {
        if (active) setInstallationError(extractApiError(err, 'Failed to load installation insights').message);
      })
      .finally(() => {
        if (active) setInstallationLoading(false);
      });
    return () => {
      active = false;
    };
  }, [selectedInstallationId]);

  const emission = insights?.emissionEstimate;
  const hasConfiguredFactor =
    emission && emission.factorKgCo2PerKwh != null && Number(emission.factorKgCo2PerKwh) > 0;

  const communityTotalGen = Number(insights?.totalApprovedGenerationKwh || 0);
  const instTotalGen = Number(installationInsights?.totalApprovedGenerationKwh || 0);
  const installationSharePct =
    communityTotalGen > 0 ? Math.min(100, (instTotalGen / communityTotalGen) * 100) : 0;

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-1">Community Energy Insights &amp; Solar Guidance</h1>
          <div className="text-muted small">
            Data Basis: <Badge bg="success">{insights?.dataBasis || 'APPROVED_READINGS_ONLY'}</Badge>{' '}
            <span className="ms-1">Only coordinator-approved readings contribute to official statistics.</span>
          </div>
        </div>
        <Button size="sm" variant="outline-success" onClick={loadInsights} disabled={loading}>
          Refresh Insights
        </Button>
      </div>

      <DisclaimerBanner title="Estimates, Assumptions & Educational Prototype Scope">
        <div>{insights?.selfConsumptionEstimateNote}</div>
        {emission?.disclaimer && (
          <div className="mt-1">
            <strong>Avoided Emissions Basis:</strong> {emission.disclaimer}
          </div>
        )}
      </DisclaimerBanner>

      {/* Period Filters */}
      <Card className="shadow-sm border-0 mb-4">
        <Card.Body>
          <Row className="g-2 align-items-end">
            <Col sm={4} md={3}>
              <Form.Label className="small fw-semibold mb-1">Filter Year</Form.Label>
              <Form.Select size="sm" value={year} onChange={(e) => setYear(e.target.value)}>
                <option value="">All Years</option>
                <option value="2025">2025</option>
                <option value="2026">2026</option>
                <option value="2027">2027</option>
              </Form.Select>
            </Col>
            <Col sm={4} md={3}>
              <Form.Label className="small fw-semibold mb-1">Filter Month</Form.Label>
              <Form.Select size="sm" value={month} onChange={(e) => setMonth(e.target.value)}>
                <option value="">All Months</option>
                {MONTH_OPTIONS.map((m) => (
                  <option key={m.value} value={m.value}>
                    {m.label}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col sm={4} md={3} className="d-flex gap-2">
              <Button size="sm" variant="success" className="flex-grow-1" onClick={loadInsights}>
                Apply Filter
              </Button>
              <Button
                size="sm"
                variant="outline-secondary"
                onClick={() => {
                  setYear('');
                  setMonth('');
                }}
              >
                Reset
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
            {/* Top Community KPIs */}
            <Row className="g-3 mb-4">
              <Col sm={6} lg={3}>
                <StatCard
                  title="Approved Generation"
                  value={`${formatNumber(insights.totalApprovedGenerationKwh)} kWh`}
                  subtitle={`${insights.participatingInstallationsCount} / ${comparisons?.totalActiveInstallationsCount ?? insights.participatingInstallationsCount} installations (${formatNumber(comparisons?.installationCompletenessPercent ?? 0, 1)}% completeness)`}
                  accent="success"
                />
              </Col>
              <Col sm={6} lg={3}>
                <StatCard
                  title="Approved Consumption"
                  value={`${formatNumber(insights.totalApprovedConsumptionKwh)} kWh`}
                  subtitle={`${insights.participatingMetersCount} / ${comparisons?.totalActiveMetersCount ?? insights.participatingMetersCount} consumption meters`}
                  accent="primary"
                />
              </Col>
              <Col sm={6} lg={3}>
                <StatCard
                  title="Est. Self-Consumption"
                  value={`${formatNumber(insights.estimatedSelfConsumptionKwh)} kWh`}
                  subtitle="ESTIMATE (SUM MIN of prosumer gen/cons)"
                  accent="warning"
                />
              </Col>
              <Col sm={6} lg={3}>
                <StatCard
                  title="Est. Avoided CO₂ Emissions"
                  value={
                    hasConfiguredFactor
                      ? `${formatNumber(emission.estimatedAvoidedCo2Kg)} kg`
                      : 'No factor configured'
                  }
                  subtitle={
                    hasConfiguredFactor
                      ? `ESTIMATE @ ${emission.factorKgCo2PerKwh} kg/kWh • ${emission.sourceName}`
                      : 'Configure an active EmissionFactor to estimate CO₂'
                  }
                  accent="info"
                />
              </Col>
            </Row>

            {/* Emission Factor Provenance Banner when factor exists */}
            {hasConfiguredFactor ? (
              <Alert variant="light" className="border shadow-sm small mb-4">
                <div className="d-flex flex-wrap justify-content-between align-items-center gap-2">
                  <div>
                    <strong>Configured Grid Emission Factor (Estimate Metadata):</strong>{' '}
                    <Badge bg="info" text="dark">
                      {emission.factorKgCo2PerKwh} kg CO₂ / kWh
                    </Badge>{' '}
                    | Source: <strong>{emission.sourceName}</strong> | Effective From:{' '}
                    <strong>{emission.effectiveDate || 'N/A'}</strong>
                  </div>
                  <div className="text-muted">Estimated Avoided CO₂ = Approved Gen × Factor</div>
                </div>
              </Alert>
            ) : (
              <Alert variant="warning" className="small mb-4">
                No active baseline EmissionFactor covers the selected period, so estimated avoided CO₂ cannot be calculated yet.
              </Alert>
            )}

            {/* Monthly Generation vs Consumption + Approved Submissions */}
            <Row className="g-4 mb-4">
              <Col lg={7}>
                <Card className="shadow-sm border-0 h-100">
                  <Card.Header className="bg-white fw-semibold d-flex justify-content-between align-items-center">
                    <span>Monthly Approved Generation vs Consumption (kWh)</span>
                    <Badge bg="light" text="dark" className="border">
                      APPROVED ONLY
                    </Badge>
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
                              name="Approved Generation (kWh)"
                              stroke="#198754"
                              fill="#19875433"
                            />
                            <Area
                              type="monotone"
                              dataKey="consumptionKwh"
                              name="Approved Consumption (kWh)"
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

              <Col lg={5}>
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

            {/* Community Comparisons by Area & Installation Type */}
            <Row className="g-4 mb-4">
              <Col lg={6}>
                <Card className="shadow-sm border-0 h-100">
                  <Card.Header className="bg-white fw-semibold">
                    Community Comparison by Location Area (kWh)
                  </Card.Header>
                  <Card.Body>
                    {!comparisons?.byArea?.length ? (
                      <div className="text-muted small py-5 text-center">
                        No approved installation readings recorded across community areas yet.
                      </div>
                    ) : (
                      <>
                        <div style={{ width: '100%', height: 240 }} className="mb-3">
                          <ResponsiveContainer>
                            <BarChart data={comparisons.byArea}>
                              <CartesianGrid strokeDasharray="3 3" />
                              <XAxis dataKey="area" />
                              <YAxis />
                              <Tooltip />
                              <Legend />
                              <Bar dataKey="approvedGenerationKwh" name="Generation (kWh)" fill="#198754" />
                              <Bar dataKey="approvedConsumptionKwh" name="Consumption (kWh)" fill="#0d6efd" />
                            </BarChart>
                          </ResponsiveContainer>
                        </div>
                        <Table responsive size="sm" hover className="mb-0 small align-middle">
                          <thead className="table-light">
                            <tr>
                              <th>Area</th>
                              <th className="text-end">Installations</th>
                              <th className="text-end">Gen (kWh)</th>
                              <th className="text-end">Est. Self-Cons (kWh)</th>
                            </tr>
                          </thead>
                          <tbody>
                            {comparisons.byArea.map((row) => (
                              <tr key={row.area}>
                                <td className="fw-semibold">{row.area}</td>
                                <td className="text-end">{row.participatingInstallationsCount}</td>
                                <td className="text-end text-success fw-semibold">
                                  {formatNumber(row.approvedGenerationKwh)}
                                </td>
                                <td className="text-end">{formatNumber(row.estimatedSelfConsumptionKwh)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </Table>
                      </>
                    )}
                  </Card.Body>
                </Card>
              </Col>

              <Col lg={6}>
                <Card className="shadow-sm border-0 h-100">
                  <Card.Header className="bg-white fw-semibold">
                    Generation by Asset Type &amp; Participation Completeness
                  </Card.Header>
                  <Card.Body>
                    <div className="bg-light rounded p-3 mb-3 small">
                      <div className="d-flex justify-content-between fw-semibold mb-1">
                        <span>Active Installation Reporting Completeness</span>
                        <span>
                          {comparisons?.participatingInstallationsCount ?? 0} /{' '}
                          {comparisons?.totalActiveInstallationsCount ?? 0} (
                          {formatNumber(comparisons?.installationCompletenessPercent ?? 0, 1)}%)
                        </span>
                      </div>
                      <ProgressBar
                        now={Number(comparisons?.installationCompletenessPercent ?? 0)}
                        variant="success"
                        style={{ height: '10px' }}
                      />
                    </div>

                    {!comparisons?.byInstallationType?.length ? (
                      <div className="text-muted small py-4 text-center">
                        No approved installation-type breakdown available yet.
                      </div>
                    ) : (
                      <Table responsive size="sm" hover className="mb-0 small align-middle">
                        <thead className="table-light">
                          <tr>
                            <th>Installation Type</th>
                            <th className="text-end">Assets</th>
                            <th className="text-end">Approved Readings</th>
                            <th className="text-end">Approved Gen (kWh)</th>
                          </tr>
                        </thead>
                        <tbody>
                          {comparisons.byInstallationType.map((row) => (
                            <tr key={row.installationType}>
                              <td>
                                <Badge bg="secondary">{row.installationType}</Badge>
                              </td>
                              <td className="text-end">{row.participatingInstallationsCount}</td>
                              <td className="text-end">{row.approvedReadingsCount}</td>
                              <td className="text-end text-success fw-semibold">
                                {formatNumber(row.approvedGenerationKwh)}
                              </td>
                            </tr>
                          ))}
                        </tbody>
                      </Table>
                    )}
                  </Card.Body>
                </Card>
              </Col>
            </Row>

            {/* Installation-Level Insights Explorer + Solar Window Recommendation */}
            <Row className="g-4">
              <Col lg={7}>
                <Card className="shadow-sm border-0 h-100">
                  <Card.Header className="bg-white d-flex flex-wrap justify-content-between align-items-center gap-2">
                    <span className="fw-semibold">
                      Installation-Level Insights ({isCoordinator ? 'Cooperative Assets' : 'Your Installations'})
                    </span>
                    {installations.length > 0 && (
                      <Form.Select
                        size="sm"
                        style={{ width: 'auto', minWidth: '220px' }}
                        value={selectedInstallationId}
                        onChange={(e) => setSelectedInstallationId(e.target.value)}
                      >
                        {installations.map((inst) => (
                          <option key={inst.id} value={inst.id}>
                            {inst.name} ({inst.capacityKw} kW)
                          </option>
                        ))}
                      </Form.Select>
                    )}
                  </Card.Header>
                  <Card.Body>
                    <ErrorAlert message={installationError} />
                    {installations.length === 0 ? (
                      <div className="text-muted small py-4 text-center">
                        No renewable installations available for your account yet.{' '}
                        {!isCoordinator && (
                          <Link to="/installations" className="fw-semibold">
                            Register an installation &rarr;
                          </Link>
                        )}
                      </div>
                    ) : installationLoading ? (
                      <LoadingSpinner message="Loading installation-level statistics..." />
                    ) : (
                      installationInsights && (
                        <>
                          <Row className="g-2 mb-3 small">
                            <Col sm={4}>
                              <div className="bg-light rounded p-2 px-3">
                                <div className="text-muted">Approved Gen</div>
                                <div className="fw-bold text-success">
                                  {formatNumber(installationInsights.totalApprovedGenerationKwh)} kWh
                                </div>
                              </div>
                            </Col>
                            <Col sm={4}>
                              <div className="bg-light rounded p-2 px-3">
                                <div className="text-muted">Approved Cons</div>
                                <div className="fw-bold text-primary">
                                  {formatNumber(installationInsights.totalApprovedConsumptionKwh)} kWh
                                </div>
                              </div>
                            </Col>
                            <Col sm={4}>
                              <div className="bg-light rounded p-2 px-3">
                                <div className="text-muted">Community Gen Share</div>
                                <div className="fw-bold">
                                  {formatNumber(installationSharePct, 1)}%{' '}
                                  <Link
                                    to={`/installations/${installationInsights.installationId}`}
                                    className="small ms-1 fw-normal"
                                  >
                                    Details
                                  </Link>
                                </div>
                              </div>
                            </Col>
                          </Row>

                          {installationInsights.monthlyTrends.length === 0 ? (
                            <div className="text-muted small py-4 text-center">
                              This installation has no coordinator-approved readings yet.
                            </div>
                          ) : (
                            <div style={{ width: '100%', height: 240 }}>
                              <ResponsiveContainer>
                                <BarChart data={installationInsights.monthlyTrends}>
                                  <CartesianGrid strokeDasharray="3 3" />
                                  <XAxis dataKey="period" />
                                  <YAxis />
                                  <Tooltip />
                                  <Legend />
                                  <Bar
                                    dataKey="generationKwh"
                                    name="Installation Gen (kWh)"
                                    fill="#198754"
                                  />
                                  <Bar
                                    dataKey="consumptionKwh"
                                    name="Installation Cons (kWh)"
                                    fill="#0d6efd"
                                  />
                                </BarChart>
                              </ResponsiveContainer>
                            </div>
                          )}
                        </>
                      )
                    )}
                  </Card.Body>
                </Card>
              </Col>

              <Col lg={5}>
                <SolarWindowCard />
              </Col>
            </Row>
          </>
        )
      )}
    </Container>
  );
}
