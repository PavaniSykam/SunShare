import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Container, Form, Modal, Row, Table } from 'react-bootstrap';
import DisclaimerBanner from '../components/DisclaimerBanner';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { emissionFactorService } from '../services/emissionFactorService';
import { reportService } from '../services/reportService';
import { extractApiError } from '../utils/errorUtils';
import { formatNumber } from '../utils/formatters';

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

  const loadReport = useCallback(async () => {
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
  }, [buildParams]);

  useEffect(() => {
    loadReport();
  }, [loadReport]);

  const handleExportCsv = async () => {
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
    } catch (err) {
      setError(extractApiError(err, 'CSV export failed').message);
    } finally {
      setExporting(false);
    }
  };

  const handleCreateFactor = async (e) => {
    e.preventDefault();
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
      setFeedback('New emission factor saved and applied to reports.');
      await loadReport();
    } catch (err) {
      setFactorError(extractApiError(err, 'Failed to save emission factor'));
    } finally {
      setSavingFactor(false);
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-0">Coordinator Energy Reports &amp; CSV Export</h1>
          <div className="text-muted small">
            Data Basis: <Badge bg="success">{report?.dataBasis || 'APPROVED_READINGS_ONLY'}</Badge>
          </div>
        </div>
        <div className="d-flex gap-2">
          <Button variant="outline-primary" size="sm" onClick={() => setShowFactorModal(true)}>
            + Configure Emission Factor
          </Button>
          <Button variant="success" size="sm" disabled={exporting} onClick={handleExportCsv}>
            {exporting ? 'Exporting...' : 'Download CSV Report'}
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

      <Card className="shadow-sm border-0 mb-4">
        <Card.Body>
          <Row className="g-2 align-items-end">
            <Col sm={6} md={2}>
              <Form.Label className="small mb-1">From Year</Form.Label>
              <Form.Control
                size="sm"
                type="number"
                placeholder="2026"
                value={filters.fromYear}
                onChange={(e) => setFilters({ ...filters, fromYear: e.target.value })}
              />
            </Col>
            <Col sm={6} md={2}>
              <Form.Label className="small mb-1">From Month</Form.Label>
              <Form.Control
                size="sm"
                type="number"
                min={1}
                max={12}
                placeholder="1"
                value={filters.fromMonth}
                onChange={(e) => setFilters({ ...filters, fromMonth: e.target.value })}
              />
            </Col>
            <Col sm={6} md={2}>
              <Form.Label className="small mb-1">To Year</Form.Label>
              <Form.Control
                size="sm"
                type="number"
                placeholder="2026"
                value={filters.toYear}
                onChange={(e) => setFilters({ ...filters, toYear: e.target.value })}
              />
            </Col>
            <Col sm={6} md={2}>
              <Form.Label className="small mb-1">To Month</Form.Label>
              <Form.Control
                size="sm"
                type="number"
                min={1}
                max={12}
                placeholder="12"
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
        <LoadingSpinner message="Generating report..." />
      ) : (
        report && (
          <>
            {report.emissionFactor && (
              <Card className="shadow-sm border-0 mb-4">
                <Card.Body className="small">
                  <strong>Applied Emission Factor:</strong> {report.emissionFactor.kgCo2PerKwh} kg CO₂/kWh •{' '}
                  <strong>Source:</strong> {report.emissionFactor.sourceName} ({report.emissionFactor.region}) •{' '}
                  <strong>Effective From:</strong> {report.emissionFactor.effectiveFrom}
                </Card.Body>
              </Card>
            )}

            <Card className="shadow-sm border-0 mb-4">
              <Card.Header className="bg-white fw-semibold">
                Monthly Breakdown ({report.reportPeriod})
              </Card.Header>
              <Card.Body className="p-0">
                {report.monthlyBreakdown.length === 0 ? (
                  <div className="p-4 text-center text-muted">No approved readings in the selected range.</div>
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
                          <td className="text-end">{formatNumber(row.approvedGenerationKwh, 3)}</td>
                          <td className="text-end">{formatNumber(row.approvedConsumptionKwh, 3)}</td>
                          <td className="text-end">{formatNumber(row.estimatedAvoidedCo2Kg, 2)}</td>
                          <td className="text-end">{row.approvedReadingsCount}</td>
                        </tr>
                      ))}
                    </tbody>
                    <tfoot className="table-light fw-bold">
                      <tr>
                        <td>TOTAL</td>
                        <td className="text-end">{formatNumber(report.totals.totalGenerationKwh, 3)}</td>
                        <td className="text-end">{formatNumber(report.totals.totalConsumptionKwh, 3)}</td>
                        <td className="text-end">{formatNumber(report.totals.totalEstimatedAvoidedCo2Kg, 2)}</td>
                        <td />
                      </tr>
                    </tfoot>
                  </Table>
                )}
              </Card.Body>
            </Card>

            <Card className="shadow-sm border-0">
              <Card.Header className="bg-white fw-semibold">Configured Emission Factors</Card.Header>
              <Card.Body className="p-0">
                <Table responsive className="mb-0 small">
                  <thead className="table-light">
                    <tr>
                      <th>Factor (kg CO₂/kWh)</th>
                      <th>Source</th>
                      <th>Region</th>
                      <th>Effective From</th>
                      <th>Effective To</th>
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
                      </tr>
                    ))}
                  </tbody>
                </Table>
              </Card.Body>
            </Card>
          </>
        )
      )}

      <Modal show={showFactorModal} onHide={() => setShowFactorModal(false)} centered>
        <Form onSubmit={handleCreateFactor}>
          <Modal.Header closeButton>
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
            <Button variant="secondary" onClick={() => setShowFactorModal(false)}>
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
