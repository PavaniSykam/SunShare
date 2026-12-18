import { useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import { installationService } from '../services/installationService';
import { meterService } from '../services/meterService';
import { readingService } from '../services/readingService';
import { extractApiError } from '../utils/errorUtils';
import { formatPeriod } from '../utils/formatters';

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
  const [priorReading, setPriorReading] = useState(null);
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
  const [errorState, setErrorState] = useState({ status: 0, message: '', fieldErrors: {} });

  useEffect(() => {
    let active = true;
    async function loadSources() {
      setLoadingAssets(true);
      try {
        const requests = [
          installationService.list({ activeOnly: true, page: 0, size: 50 }),
          meterService.list({ page: 0, size: 50 })
        ];
        if (correctsReadingId) {
          requests.push(readingService.getById(correctsReadingId));
        }

        const [instRes, meterRes, priorRes] = await Promise.all(requests);
        if (!active) return;

        const activeInsts = instRes.content || [];
        const activeMeters = (meterRes.content || []).filter((m) => m.active);
        setInstallations(activeInsts);
        setMeters(activeMeters);

        if (priorRes) {
          setPriorReading(priorRes);
          setSourceType(priorRes.sourceType);
          const bounds = monthBounds(priorRes.periodYear, priorRes.periodMonth);
          setForm({
            installationId: priorRes.sourceType === 'INSTALLATION' ? String(priorRes.sourceId) : '',
            memberMeterId: priorRes.sourceType === 'METER' ? String(priorRes.sourceId) : '',
            periodYear: String(priorRes.periodYear),
            periodMonth: String(priorRes.periodMonth),
            periodStartDate: priorRes.periodStartDate || bounds.start,
            periodEndDate: priorRes.periodEndDate || bounds.end,
            generationKwh: String(priorRes.generationKwh ?? ''),
            consumptionKwh: String(priorRes.consumptionKwh ?? ''),
            notes: priorRes.notes || ''
          });
        } else {
          setForm((prev) => ({
            ...prev,
            installationId: prev.installationId || (activeInsts[0] ? String(activeInsts[0].id) : ''),
            memberMeterId: prev.memberMeterId || (activeMeters[0] ? String(activeMeters[0].id) : '')
          }));

          if (activeInsts.length === 0 && activeMeters.length > 0 && !searchParams.get('sourceType')) {
            setSourceType('METER');
          }
        }
      } catch (err) {
        if (active) setErrorState(extractApiError(err, 'Failed to load installations and meters'));
      } finally {
        if (active) setLoadingAssets(false);
      }
    }
    loadSources();
  }, [correctsReadingId, searchParams]);

  const handlePeriodChange = (field, value) => {
    setForm((prev) => {
      const next = { ...prev, [field]: value };
      const bounds = monthBounds(next.periodYear, next.periodMonth);
      next.periodStartDate = bounds.start;
      next.periodEndDate = bounds.end;
      return next;
    });
  };

  const validateClient = () => {
    const fieldErrors = {};
    const y = Number(form.periodYear);
    const m = Number(form.periodMonth);
    if (!y || y < 2000 || y > 2100) fieldErrors.periodYear = 'Year must be between 2000 and 2100.';
    if (!m || m < 1 || m > 12) fieldErrors.periodMonth = 'Month must be between 1 and 12.';
    if (!form.periodStartDate) fieldErrors.periodStartDate = 'Start date is required.';
    if (!form.periodEndDate) {
      fieldErrors.periodEndDate = 'End date is required.';
    } else if (form.periodStartDate && form.periodEndDate < form.periodStartDate) {
      fieldErrors.periodEndDate = 'End date must be on or after start date.';
    }

    if (form.periodStartDate && y && m) {
      const [sy, sm] = form.periodStartDate.split('-').map(Number);
      if (sy !== y || sm !== m) {
        fieldErrors.periodStartDate = 'Start date must belong to the selected reporting year and month.';
      }
    }

    if (sourceType === 'INSTALLATION') {
      if (!form.installationId) fieldErrors.installationId = 'Please select an active installation.';
      if (form.generationKwh === '' || Number(form.generationKwh) < 0) {
        fieldErrors.generationKwh = 'Generation (kWh) must be 0 or greater.';
      }
    } else if (!form.memberMeterId) {
      fieldErrors.memberMeterId = 'Please select an active consumption meter.';
    }

    if (form.consumptionKwh === '' || Number(form.consumptionKwh) < 0) {
      fieldErrors.consumptionKwh = 'Consumption (kWh) must be 0 or greater.';
    }
    return fieldErrors;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorState({ status: 0, message: '', fieldErrors: {} });

    const clientErrors = validateClient();
    if (Object.keys(clientErrors).length > 0) {
      setErrorState({ status: 400, message: 'Please fix the highlighted fields.', fieldErrors: clientErrors });
      return;
    }

    const isInst = sourceType === 'INSTALLATION';
    const payload = {
      installationId: isInst ? Number(form.installationId) : null,
      memberMeterId: !isInst ? Number(form.memberMeterId) : null,
      periodYear: Number(form.periodYear),
      periodMonth: Number(form.periodMonth),
      periodStartDate: form.periodStartDate,
      periodEndDate: form.periodEndDate,
      generationKwh: isInst ? Number(form.generationKwh) : 0,
      consumptionKwh: Number(form.consumptionKwh),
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
  const isDuplicateConflict = errorState.status === 409;

  return (
    <Container className="py-4">
      <Row className="justify-content-center">
        <Col lg={8}>
          <Card className="shadow-sm border-0">
            <Card.Body className="p-4">
              <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                <div>
                  <h1 className="h4 fw-bold mb-1">
                    {correctsReadingId
                      ? `Resubmit Corrected Reading (#${correctsReadingId})`
                      : 'Submit Monthly Energy Reading'}
                  </h1>
                  <p className="text-muted small mb-0">
                    Readings enter <strong>PENDING</strong> status and count toward official community insights only after coordinator approval.
                  </p>
                </div>
                <Button as={Link} to="/readings" variant="outline-secondary" size="sm">
                  View History
                </Button>
              </div>

              <hr />

              {priorReading && (
                <Alert variant="warning" className="small">
                  <div className="fw-bold">
                    Correcting Rejected Reading #{priorReading.id} ({priorReading.sourceName} –{' '}
                    {formatPeriod(priorReading.periodYear, priorReading.periodMonth)})
                  </div>
                  {priorReading.latestReviewComment && (
                    <div className="mt-1">
                      <strong>Coordinator Feedback:</strong> “{priorReading.latestReviewComment}”
                    </div>
                  )}
                </Alert>
              )}

              {noSources ? (
                <Alert variant="warning">
                  You must register at least one active{' '}
                  <Link to="/installations">renewable installation</Link> or{' '}
                  <Link to="/meters">consumption meter</Link> before submitting a reading.
                </Alert>
              ) : (
                <>
                  {isDuplicateConflict && (
                    <Alert variant="warning" className="small">
                      <strong>Duplicate Source-Period Prevented:</strong> {errorState.message}{' '}
                      <Link to="/readings" className="fw-semibold">
                        Inspect existing readings &rarr;
                      </Link>
                    </Alert>
                  )}

                  <ErrorAlert
                    message={!isDuplicateConflict ? errorState.message : ''}
                    fieldErrors={errorState.fieldErrors}
                    onClose={() => setErrorState({ status: 0, message: '', fieldErrors: {} })}
                  />

                  <Form noValidate onSubmit={handleSubmit}>
                    <Form.Group className="mb-3">
                      <Form.Label className="fw-semibold">Reading Source Type</Form.Label>
                      <div className="d-flex flex-wrap gap-4">
                        <Form.Check
                          type="radio"
                          id="sourceInst"
                          label="Renewable Installation (Generation + Consumption)"
                          checked={sourceType === 'INSTALLATION'}
                          disabled={installations.length === 0 || Boolean(correctsReadingId)}
                          onChange={() => setSourceType('INSTALLATION')}
                        />
                        <Form.Check
                          type="radio"
                          id="sourceMeter"
                          label="Consumption Meter Only"
                          checked={sourceType === 'METER'}
                          disabled={meters.length === 0 || Boolean(correctsReadingId)}
                          onChange={() => setSourceType('METER')}
                        />
                      </div>
                    </Form.Group>

                    {sourceType === 'INSTALLATION' ? (
                      <Form.Group className="mb-3">
                        <Form.Label>Select Installation</Form.Label>
                        <Form.Select
                          required
                          disabled={Boolean(correctsReadingId)}
                          value={form.installationId}
                          onChange={(e) => setForm({ ...form, installationId: e.target.value })}
                          isInvalid={Boolean(errorState.fieldErrors.installationId)}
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
                          disabled={Boolean(correctsReadingId)}
                          value={form.memberMeterId}
                          onChange={(e) => setForm({ ...form, memberMeterId: e.target.value })}
                          isInvalid={Boolean(errorState.fieldErrors.memberMeterId)}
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
                          disabled={Boolean(correctsReadingId)}
                          value={form.periodYear}
                          onChange={(e) => handlePeriodChange('periodYear', e.target.value)}
                          isInvalid={Boolean(errorState.fieldErrors.periodYear)}
                        />
                      </Col>
                      <Col sm={6} md={3}>
                        <Form.Label>Period Month</Form.Label>
                        <Form.Select
                          disabled={Boolean(correctsReadingId)}
                          value={form.periodMonth}
                          onChange={(e) => handlePeriodChange('periodMonth', e.target.value)}
                          isInvalid={Boolean(errorState.fieldErrors.periodMonth)}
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
                          isInvalid={Boolean(errorState.fieldErrors.periodStartDate)}
                        />
                      </Col>
                      <Col sm={6} md={3}>
                        <Form.Label>End Date</Form.Label>
                        <Form.Control
                          type="date"
                          required
                          value={form.periodEndDate}
                          onChange={(e) => setForm({ ...form, periodEndDate: e.target.value })}
                          isInvalid={Boolean(errorState.fieldErrors.periodEndDate)}
                        />
                      </Col>
                    </Row>

                    <Row className="g-3 mb-3">
                      <Col sm={6}>
                        <Form.Label>Generation</Form.Label>
                        <InputGroup hasValidation>
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0"
                            required
                            disabled={sourceType === 'METER'}
                            placeholder="0.000"
                            value={sourceType === 'METER' ? '0' : form.generationKwh}
                            onChange={(e) => setForm({ ...form, generationKwh: e.target.value })}
                            isInvalid={Boolean(errorState.fieldErrors.generationKwh)}
                          />
                          <InputGroup.Text>kWh</InputGroup.Text>
                        </InputGroup>
                        {sourceType === 'METER' && (
                          <Form.Text className="text-muted">
                            Consumption-only meters always report 0 kWh generation.
                          </Form.Text>
                        )}
                      </Col>
                      <Col sm={6}>
                        <Form.Label>Consumption</Form.Label>
                        <InputGroup hasValidation>
                          <Form.Control
                            type="number"
                            step="0.001"
                            min="0"
                            required
                            placeholder="0.000"
                            value={form.consumptionKwh}
                            onChange={(e) => setForm({ ...form, consumptionKwh: e.target.value })}
                            isInvalid={Boolean(errorState.fieldErrors.consumptionKwh)}
                          />
                          <InputGroup.Text>kWh</InputGroup.Text>
                        </InputGroup>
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
                      <Button
                        type="submit"
                        variant="success"
                        disabled={submitting}
                        className="d-inline-flex align-items-center gap-2"
                      >
                        {submitting && <Spinner animation="border" size="sm" role="status" aria-hidden="true" />}
                        <span>
                          {submitting
                            ? 'Submitting...'
                            : correctsReadingId
                              ? 'Submit Corrected Reading'
                              : 'Submit Reading'}
                        </span>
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
