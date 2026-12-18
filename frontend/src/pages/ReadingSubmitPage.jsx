import { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, Row } from 'react-bootstrap';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { installationService } from '../services/installationService';
import { meterService } from '../services/meterService';
import { readingService } from '../services/readingService';
import { extractApiError } from '../utils/errorUtils';

function monthBounds(year, month) {
  const y = Number(year);
  const m = Number(month);
  if (!y || !m) return { start: '', end: '' };
  const lastDay = new Date(y, m, 0).getDate();
  const mm = String(m).padStart(2, '0');
  return {
    start: `${y}-${mm}-01`,
    end: `${y}-${mm}-${String(lastDay).padStart(2, '0')}`
  };
}

export default function ReadingSubmitPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const correctsReadingId = searchParams.get('correctsReadingId');

  const now = new Date();
  const initYear = searchParams.get('year') || String(now.getFullYear());
  const initMonth = searchParams.get('month') || String(now.getMonth() + 1);
  const initBounds = monthBounds(initYear, initMonth);

  const [installations, setInstallations] = useState([]);
  const [meters, setMeters] = useState([]);
  const [loadingAssets, setLoadingAssets] = useState(true);
  const [sourceType, setSourceType] = useState(searchParams.get('sourceType') || 'INSTALLATION');
  const [form, setForm] = useState({
    installationId: searchParams.get('installationId') || '',
    memberMeterId: searchParams.get('memberMeterId') || '',
    periodYear: initYear,
    periodMonth: initMonth,
    periodStartDate: initBounds.start,
    periodEndDate: initBounds.end,
    generationKwh: '',
    consumptionKwh: '',
    notes: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorState, setErrorState] = useState({ message: '', fieldErrors: {} });

  useEffect(() => {
    let active = true;
    async function loadSources() {
      setLoadingAssets(true);
      try {
        const [instRes, meterRes] = await Promise.all([
          installationService.list({ activeOnly: true, page: 0, size: 50 }),
          meterService.list({ page: 0, size: 50 })
        ]);
        if (!active) return;
        const activeInsts = instRes.content || [];
        const activeMeters = (meterRes.content || []).filter((m) => m.active);
        setInstallations(activeInsts);
        setMeters(activeMeters);

        setForm((prev) => ({
          ...prev,
          installationId: prev.installationId || (activeInsts[0] ? String(activeInsts[0].id) : ''),
          memberMeterId: prev.memberMeterId || (activeMeters[0] ? String(activeMeters[0].id) : '')
        }));

        if (activeInsts.length === 0 && activeMeters.length > 0 && !searchParams.get('sourceType')) {
          setSourceType('METER');
        }
      } catch (err) {
        if (active) setErrorState(extractApiError(err, 'Failed to load installations and meters'));
      } finally {
        if (active) setLoadingAssets(false);
      }
    }
    loadSources();
  }, [searchParams]);

  const handlePeriodChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      const bounds = monthBounds(next.periodYear, next.periodMonth);
      next.periodStartDate = bounds.start;
      next.periodEndDate = bounds.end;
      return next;
    });
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorState({ message: '', fieldErrors: {} });

    const isInst = sourceType === 'INSTALLATION';
    const payload = {
      installationId: isInst ? Number(form.installationId) : null,
      memberMeterId: !isInst ? Number(form.memberMeterId) : null,
      periodYear: Number(form.periodYear),
      periodMonth: Number(form.periodMonth),
      periodStartDate: form.periodStartDate,
      periodEndDate: form.periodEndDate,
      generationKwh: isInst ? Number(form.generationKwh || 0) : 0,
      consumptionKwh: Number(form.consumptionKwh || 0),
      notes: form.notes.trim() || null,
      correctsReadingId: correctsReadingId ? Number(correctsReadingId) : null
    };

    setSubmitting(true);
    try {
      await readingService.submit(payload);
      navigate('/readings', { state: { submitted: true } });
    } catch (err) {
      setErrorState(extractApiError(err, 'Failed to submit energy reading'));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingAssets) return <LoadingSpinner message="Loading your installations and meters..." />;

  const noSources = installations.length === 0 && meters.length === 0;

  return (
    <Container className="py-4">
      <Row className="justify-content-center">
        <Col lg={8}>
          <Card className="shadow-sm border-0">
            <Card.Body className="p-4">
              <h1 className="h4 fw-bold mb-1">
                {correctsReadingId ? `Resubmit Corrected Reading (#${correctsReadingId})` : 'Submit Monthly Energy Reading'}
              </h1>
              <p className="text-muted small mb-4">
                Submitted readings start in <strong>PENDING</strong> status and must be approved by a coordinator before updating official community totals.
              </p>

              {correctsReadingId && (
                <Alert variant="info" className="small">
                  Submitting a corrected replacement for rejected reading #{correctsReadingId}.
                </Alert>
              )}

              {noSources ? (
                <Alert variant="warning">
                  You must register at least one{' '}
                  <Link to="/installations">renewable installation</Link> or{' '}
                  <Link to="/meters">consumption meter</Link> before submitting a reading.
                </Alert>
              ) : (
                <>
                  <ErrorAlert
                    message={errorState.message}
                    fieldErrors={errorState.fieldErrors}
                    onClose={() => setErrorState({ message: '', fieldErrors: {} })}
                  />

                  <Form onSubmit={handleSubmit}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-semibold">Reading Source Type</Form.Label>
                      <div className="d-flex gap-4">
                        <Form.Check
                          type="radio"
                          id="sourceInst"
                          label="Renewable Installation (Generation + Consumption)"
                          checked={sourceType === 'INSTALLATION'}
                          disabled={installations.length === 0}
                          onChange={() => setSourceType('INSTALLATION')}
                        />
                        <Form.Check
                          type="radio"
                          id="sourceMeter"
                          label="Consumption Meter Only"
                          checked={sourceType === 'METER'}
                          disabled={meters.length === 0}
                          onChange={() => setSourceType('METER')}
                        />
                      </div>
                    </Form.Group>

                    {sourceType === 'INSTALLATION' ? (
                      <Form.Group className="mb-3">
                        <Form.Label>Select Installation</Form.Label>
                        <Form.Select
                          required
                          value={form.installationId}
                          onChange={(e) => setForm({ ...form, installationId: e.target.value })}
                        >
                          {installations.map((i) => (
                            <option key={i.id} value={i.id}>
                              {i.name} ({i.capacityKw} kW – {i.locationArea})
                            </option>
                          ))}
                        </Form.Select>
                      </Form.Group>
                    ) : (
                      <Form.Group className="mb-3">
                        <Form.Label>Select Consumption Meter</Form.Label>
                        <Form.Select
                          required
                          value={form.memberMeterId}
                          onChange={(e) => setForm({ ...form, memberMeterId: e.target.value })}
                        >
                          {meters.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.label} ({m.meterNumber} – {m.locationArea})
                            </option>
                          ))}
                        </Form.Select>
                      </Form.Group>
                    )}

                    <Row className="g-3 mb-3">
                      <Col sm={6} md={3}>
                        <Form.Label>Period Year</Form.Label>
                        <Form.Control
                          type="number"
                          min={2000}
                          max={2100}
                          required
                          value={form.periodYear}
                          onChange={(e) => handlePeriodChange('periodYear', e.target.value)}
                        />
                      </Col>
                      <Col sm={6} md={3}>
                        <Form.Label>Period Month</Form.Label>
                        <Form.Select
                          value={form.periodMonth}
                          onChange={(e) => handlePeriodChange('periodMonth', e.target.value)}
                        >
                          {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                            <option key={m} value={m}>
                              {m}
                            </option>
                          ))}
                        </Form.Select>
                      </Col>
                      <Col sm={6} md={3}>
                        <Form.Label>Start Date</Form.Label>
                        <Form.Control
                          type="date"
                          required
                          value={form.periodStartDate}
                          onChange={(e) => setForm({ ...form, periodStartDate: e.target.value })}
                        />
                      </Col>
                      <Col sm={6} md={3}>
                        <Form.Label>End Date</Form.Label>
                        <Form.Control
                          type="date"
                          required
                          value={form.periodEndDate}
                          onChange={(e) => setForm({ ...form, periodEndDate: e.target.value })}
                        />
                      </Col>
                    </Row>

                    <Row className="g-3 mb-3">
                      <Col sm={6}>
                        <Form.Label>Generation (kWh)</Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0"
                          required
                          disabled={sourceType === 'METER'}
                          value={sourceType === 'METER' ? '0' : form.generationKwh}
                          onChange={(e) => setForm({ ...form, generationKwh: e.target.value })}
                        />
                        {sourceType === 'METER' && (
                          <Form.Text className="text-muted">Consumption-only meters always report 0 kWh generation.</Form.Text>
                        )}
                      </Col>
                      <Col sm={6}>
                        <Form.Label>Consumption (kWh)</Form.Label>
                        <Form.Control
                          type="number"
                          step="0.001"
                          min="0"
                          required
                          value={form.consumptionKwh}
                          onChange={(e) => setForm({ ...form, consumptionKwh: e.target.value })}
                        />
                      </Col>
                    </Row>

                    <Form.Group className="mb-4">
                      <Form.Label>Notes (optional)</Form.Label>
                      <Form.Control
                        as="textarea"
                        rows={2}
                        maxLength={500}
                        placeholder="e.g. Inverter app reading captured on month end"
                        value={form.notes}
                        onChange={(e) => setForm({ ...form, notes: e.target.value })}
                      />
                    </Form.Group>

                    <div className="d-flex gap-2">
                      <Button type="submit" variant="success" disabled={submitting}>
                        {submitting ? 'Submitting...' : 'Submit Reading'}
                      </Button>
                      <Button as={Link} to="/readings" variant="outline-secondary">
                        Cancel
                      </Button>
                    </div>
                  </Form>
                </>
              )}
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
