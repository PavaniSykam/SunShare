import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  Modal,
  ProgressBar,
  Row,
  Table
} from 'react-bootstrap';
import DisclaimerBanner from '../components/DisclaimerBanner';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import StatCard from '../components/StatCard';
import { emissionFactorService } from '../services/emissionFactorService';
import { reportService } from '../services/reportService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatNumber } from '../utils/formatters';

export default function ReportsPage() {
  const [filters, setFilters] = useState({ fromYear: '', fromMonth: '', toYear: '', toMonth: '' });
  const [report, setReport] = useState(null);
  const [factors, setFactors] = useState([]);
  const [loading, setLoading] = useState(true);
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showFactorModal, setShowFactorModal] = useState(false);
  const [factorForm, setFactorForm] = useState({
    kgCo2PerKwh: '',
    sourceName: '',
    region: '',
    effectiveFrom: '',
    effectiveTo: ''
  });
  const [factorError, setFactorError] = useState({ message: '', fieldErrors: {} });
  const [savingFactor, setSavingFactor] = useState(false);

  const buildParams = useCallback(() => {
    return {
      fromYear: filters.fromYear ? Number(filters.fromYear) : undefined,
      fromMonth: filters.fromMonth ? Number(filters.fromMonth) : undefined,
      toYear: filters.toYear ? Number(filters.toYear) : undefined,
      toMonth: filters.toMonth ? Number(filters.toMonth) : undefined
    };
  }, [filters]);

  const validateFilters = () => {
    if (filters.fromMonth && !filters.fromYear) {
      return 'Please enter From Year when specifying From Month.';
    }
    if (filters.toMonth && !filters.toYear) {
      return 'Please enter To Year when specifying To Month.';
    }
    return '';
  };

  const loadReport = useCallback(async () => {
    const validationMsg = validateFilters();
    if (validationMsg) {
      setError(validationMsg);
      return;
    }

    setLoading(true);
    setError('');
    try {
      const [rep, facList] = await Promise.all([
        reportService.getEnergyReport(buildParams()),
        emissionFactorService.listAll()
      ]);
      setReport(rep);
      setFactors(facList || []);
    } catch (err) {
      setError(extractApiError(err, 'Failed to generate energy report').message);
    } finally {
      setLoading(false);
    }
  }, [buildParams, filters]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCsv = async () => {
    const validationMsg = validateFilters();
    if (validationMsg) {
      setError(validationMsg);
      return;
    }
    setExporting(true);
    setError('');
    try {
      const response = await reportService.exportCsv(buildParams());
      const blob = new Blob([response.data], { type: 'text/csv;charset=utf-8;' });
      const url = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      const disposition = response.headers['content-disposition'] || '';
      const match = disposition.match(/filename="?([^"]+)"?/i);
      link.href = url;
      link.setAttribute('download', match ? match[1] : 'sunshare-energy-report.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
      setFeedback('CSV report downloaded cleanly from backend API.');
    } catch (err) {
      setError(extractApiError(err, 'CSV export failed').message);
    } finally {
      setExporting(false);
    }
  };

  const handleCreateFactor = async (e) => {
    e.preventDefault();
    if (savingFactor) return;
    setFactorError({ message: '', fieldErrors: {} });
    setSavingFactor(true);
    try {
      await emissionFactorService.create({
        kgCo2PerKwh: Number(factorForm.kgCo2PerKwh),
        sourceName: factorForm.sourceName.trim(),
        region: factorForm.region.trim(),
        effectiveFrom: factorForm.effectiveFrom,
        effectiveTo: factorForm.effectiveTo || null
      });
      setShowFactorModal(false);
      setFactorForm({ kgCo2PerKwh: '', sourceName: '', region: '', effectiveFrom: '', effectiveTo: '' });
      setFeedback('New emission factor saved and applied to community reports.');
      await loadReport();
    } catch (err) {
      setFactorError(extractApiError(err, 'Failed to save emission factor'));
    } finally {
      setSavingFactor(false);
    }
  };

  const totals = report?.totals;

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-1">Coordinator Energy Reports &amp; CSV Export</h1>
          <div className="text-muted small">
            Data Basis: <Badge bg="success">{report?.dataBasis || 'APPROVED_READINGS_ONLY'}</Badge>{' '}
            {report?.generatedAt && <span className="ms-2">Generated: {formatDateTime(report.generatedAt)}</span>}
          </div>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Button variant="outline-primary" size="sm" onClick={() => setShowFactorModal(true)}>
            + Configure Emission Factor
          </Button>
          <Button variant="success" size="sm" disabled={exporting || loading} onClick={handleExportCsv}>
            {exporting ? 'Exporting CSV...' : 'Download CSV Report'}
          </Button>
        </div>
      </div>

      {feedback && (
        <Alert variant="success" dismissible onClose={() => setFeedback('')}>
          {feedback}
        </Alert>
      )}
      <ErrorAlert message={error} />

      <DisclaimerBanner title="Report Assumptions & Disclaimers">
        {report?.disclaimer ||
          'Report figures are aggregated strictly from APPROVED readings. Avoided emissions are educational estimates.'}
      </DisclaimerBanner>

      {/* Date Range Filter Bar */}
      <Card className="shadow-sm border-0 mb-4">
        <Card.Body>
          <Row className="g-2 align-items-end">
            <Col sm={6} md={2}>
              <Form.Label className="small fw-semibold mb-1">From Year</Form.Label>
              <Form.Control
                size="sm"
                type="number"
                placeholder="e.g. 2026"
                value={filters.fromYear}
                onChange={(e) => setFilters({ ...filters, fromYear: e.target.value })}
              />
            </Col>
            <Col sm={6} md={2}>
              <Form.Label className="small fw-semibold mb-1">From Month</Form.Label>
              <Form.Control
                size="sm"
                type="number"
                min={1}
                max={12}
                placeholder="1 - 12"
                value={filters.fromMonth}
                onChange={(e) => setFilters({ ...filters, fromMonth: e.target.value })}
              />
            </Col>
            <Col sm={6} md={2}>
              <Form.Label className="small fw-semibold mb-1">To Year</Form.Label>
              <Form.Control
                size="sm"
                type="number"
                placeholder="e.g. 2026"
                value={filters.toYear}
                onChange={(e) => setFilters({ ...filters, toYear: e.target.value })}
              />
            </Col>
            <Col sm={6} md={2}>
              <Form.Label className="small fw-semibold mb-1">To Month</Form.Label>
              <Form.Control
                size="sm"
                type="number"
                min={1}
                max={12}
                placeholder="1 - 12"
                value={filters.toMonth}
                onChange={(e) => setFilters({ ...filters, toMonth: e.target.value })}
              />
            </Col>
            <Col md={4} className="d-flex gap-2">
              <Button size="sm" variant="primary" className="flex-grow-1" onClick={loadReport}>
                Generate Report
              </Button>
              <Button
                size="sm"
                variant="outline-secondary"
                onClick={() => setFilters({ fromYear: '', fromMonth: '', toYear: '', toMonth: '' })}
              >
                Reset
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {loading ? (
        <LoadingSpinner message="Generating community energy report..." />
      ) : (
        report && (
          <>
            {/* Report KPI Summary Cards */}
            <Row className="g-3 mb-4">
              <Col sm={6} lg={3}>
                <StatCard
                  title="Approved Generation"
                  value={`${formatNumber(totals?.totalGenerationKwh, 3)} kWh`}
                  subtitle={`${totals?.approvedReadingsCount ?? 0} approved readings in range`}
                  accent="success"
                />
              </Col>
              <Col sm={6} lg={3}>
                <StatCard
                  title="Approved Consumption"
                  value={`${formatNumber(totals?.totalConsumptionKwh, 3)} kWh`}
                  subtitle={`${totals?.participatingMetersCount ?? 0} participating meters`}
                  accent="primary"
                />
              </Col>
              <Col sm={6} lg={3}>
                <StatCard
                  title="Participating Installations"
                  value={`${totals?.participatingInstallationsCount ?? 0} / ${totals?.totalActiveInstallationsCount ?? 0}`}
                  subtitle={`${formatNumber(totals?.readingCompletenessPercent ?? 0, 1)}% active installation completeness`}
                  accent="warning"
                />
              </Col>
              <Col sm={6} lg={3}>
                <StatCard
                  title="Est. Avoided CO₂ Emissions"
                  value={`${formatNumber(totals?.totalEstimatedAvoidedCo2Kg, 2)} kg`}
                  subtitle={`Calculation Period: ${report.reportPeriod}`}
                  accent="info"
                />
              </Col>
            </Row>

            {/* Reading Completeness & Applied Emission Factor Metadata */}
            <Card className="shadow-sm border-0 mb-4">
              <Card.Body className="small">
                <Row className="g-3 align-items-center">
                  <Col md={7}>
                    {report.emissionFactor ? (
                      <div>
                        <div className="fw-semibold mb-1">Applied Emission Factor (Estimate Metadata)</div>
                        <div>
                          <Badge bg="info" text="dark" className="me-2">
                            {report.emissionFactor.kgCo2PerKwh} kg CO₂/kWh
                          </Badge>
                          <strong>Source:</strong> {report.emissionFactor.sourceName} ({report.emissionFactor.region}) •{' '}
                          <strong>Effective From:</strong> {report.emissionFactor.effectiveFrom}
                          {report.emissionFactor.effectiveTo ? ` to ${report.emissionFactor.effectiveTo}` : ' (Active)'}
                        </div>
                      </div>
                    ) : (
                      <Alert variant="warning" className="mb-0 py-2">
                        No active emission factor covers this calculation period. Configure a factor to calculate estimated avoided emissions.
                      </Alert>
                    )}
                  </Col>
                  <Col md={5}>
                    <div className="d-flex justify-content-between fw-semibold mb-1">
                      <span>Reading Completeness</span>
                      <span>{formatNumber(totals?.readingCompletenessPercent ?? 0, 1)}%</span>
                    </div>
                    <ProgressBar
                      now={Number(totals?.readingCompletenessPercent ?? 0)}
                      variant="success"
                      style={{ height: '10px' }}
                    />
                  </Col>
                </Row>
              </Card.Body>
            </Card>

            {/* Monthly Breakdown Table */}
            <Card className="shadow-sm border-0 mb-4">
              <Card.Header className="bg-white fw-semibold d-flex justify-content-between align-items-center">
                <span>Monthly Breakdown ({report.reportPeriod})</span>
                <span className="text-muted small">Strictly APPROVED records</span>
              </Card.Header>
              <Card.Body className="p-0">
                {report.monthlyBreakdown.length === 0 ? (
                  <div className="p-5 text-center text-muted">
                    No approved readings found in the selected period range.
                  </div>
                ) : (
                  <Table responsive hover className="mb-0 align-middle small">
                    <thead className="table-light">
                      <tr>
                        <th>Period</th>
                        <th className="text-end">Approved Generation (kWh)</th>
                        <th className="text-end">Approved Consumption (kWh)</th>
                        <th className="text-end">Est. Avoided CO₂ (kg)</th>
                        <th className="text-end">Approved Readings</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.monthlyBreakdown.map((row) => (
                        <tr key={row.period}>
                          <td className="fw-semibold">{row.period}</td>
                          <td className="text-end text-success fw-semibold">
                            {formatNumber(row.approvedGenerationKwh, 3)}
                          </td>
                          <td className="text-end">{formatNumber(row.approvedConsumptionKwh, 3)}</td>
                          <td className="text-end">{formatNumber(row.estimatedAvoidedCo2Kg, 2)}</td>
                          <td className="text-end">{row.approvedReadingsCount}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="table-light fw-bold">
                      <tr>
                        <td>TOTAL</td>
                        <td className="text-end">{formatNumber(totals.totalGenerationKwh, 3)}</td>
                        <td className="text-end">{formatNumber(totals.totalConsumptionKwh, 3)}</td>
                        <td className="text-end">{formatNumber(totals.totalEstimatedAvoidedCo2Kg, 2)}</td>
                        <td className="text-end">{totals.approvedReadingsCount}</td>
                      </tr>
                    </tfoot>
                  </Table>
                )}
              </Card.Body>
            </Card>

            {/* Configured Emission Factors History Table */}
            <Card className="shadow-sm border-0">
              <Card.Header className="bg-white fw-semibold">Configured Emission Factors Registry</Card.Header>
              <Card.Body className="p-0">
                {factors.length === 0 ? (
                  <div className="p-4 text-center text-muted small">
                    No emission factors configured yet. Click “+ Configure Emission Factor” above to add one.
                  </div>
                ) : (
                  <Table responsive className="mb-0 small align-middle">
                    <thead className="table-light">
                      <tr>
                        <th>Factor (kg CO₂/kWh)</th>
                        <th>Source</th>
                        <th>Region</th>
                        <th>Effective From</th>
                        <th>Effective To</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {factors.map((f) => (
                        <tr key={f.id}>
                          <td className="fw-semibold">{f.kgCo2PerKwh}</td>
                          <td>{f.sourceName}</td>
                          <td>{f.region}</td>
                          <td>{f.effectiveFrom}</td>
                          <td>{f.effectiveTo || 'Present'}</td>
                          <td>
                            <Badge bg={f.active ? 'success' : 'secondary'}>
                              {f.active ? 'ACTIVE' : 'INACTIVE'}
                            </Badge>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          </>
        )
      )}

      <Modal show={showFactorModal} onHide={() => !savingFactor && setShowFactorModal(false)} centered>
        <Form onSubmit={handleCreateFactor}>
          <Modal.Header closeButton={!savingFactor}>
            <Modal.Title>Configure Emission Factor</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <ErrorAlert message={factorError.message} fieldErrors={factorError.fieldErrors} />
            <Form.Group className="mb-3">
              <Form.Label>kg CO₂ per kWh</Form.Label>
              <Form.Control
                type="number"
                step="0.0001"
                min="0.0001"
                required
                placeholder="0.7160"
                value={factorForm.kgCo2PerKwh}
                onChange={(e) => setFactorForm({ ...factorForm, kgCo2PerKwh: e.target.value })}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Source Citation</Form.Label>
              <Form.Control
                required
                maxLength={200}
                placeholder="e.g. CEA CO2 Baseline Database v19"
                value={factorForm.sourceName}
                onChange={(e) => setFactorForm({ ...factorForm, sourceName: e.target.value })}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Grid Region</Form.Label>
              <Form.Control
                required
                maxLength={100}
                placeholder="India National Grid"
                value={factorForm.region}
                onChange={(e) => setFactorForm({ ...factorForm, region: e.target.value })}
              />
            </Form.Group>
            <Row className="g-2">
              <Col sm={6}>
                <Form.Label>Effective From</Form.Label>
                <Form.Control
                  type="date"
                  required
                  value={factorForm.effectiveFrom}
                  onChange={(e) => setFactorForm({ ...factorForm, effectiveFrom: e.target.value })}
                />
              </Col>
              <Col sm={6}>
                <Form.Label>Effective To (optional)</Form.Label>
                <Form.Control
                  type="date"
                  value={factorForm.effectiveTo}
                  onChange={(e) => setFactorForm({ ...factorForm, effectiveTo: e.target.value })}
                />
              </Col>
            </Row>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" disabled={savingFactor} onClick={() => setShowFactorModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={savingFactor}>
              {savingFactor ? 'Saving...' : 'Save Factor'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
