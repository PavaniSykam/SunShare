import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Form, Modal, Spinner, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationBar from '../components/PaginationBar';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { meterService } from '../services/meterService';
import { extractApiError } from '../utils/errorUtils';

export default function MetersPage() {
  const { refreshProfile } = useAuth();
  const [meters, setMeters] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [form, setForm] = useState({ meterNumber: '', label: '', locationArea: '' });
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState({ message: '', fieldErrors: {} });

  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadMeters = useCallback(async (targetPage = 0) => {
    setLoading(true);
    setError('');
    try {
      const data = await meterService.list({ page: targetPage, size: 10 });
      setMeters(data.content);
      setPage(data.page);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load meters').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadMeters(0);
  }, [loadMeters]);

  const handleCreate = async (e) => {
    e.preventDefault();
    setModalError({ message: '', fieldErrors: {} });

    const fieldErrors = {};
    if (!form.meterNumber.trim()) fieldErrors.meterNumber = 'Meter number is required.';
    if (!form.label.trim()) fieldErrors.label = 'Meter label is required.';
    if (!form.locationArea.trim()) fieldErrors.locationArea = 'Location area is required.';
    if (Object.keys(fieldErrors).length > 0) {
      setModalError({ message: 'Please fix the highlighted fields.', fieldErrors });
      return;
    }

    setSaving(true);
    try {
      await meterService.create({
        meterNumber: form.meterNumber.trim(),
        label: form.label.trim(),
        locationArea: form.locationArea.trim()
      });
      setShowModal(false);
      setForm({ meterNumber: '', label: '', locationArea: '' });
      setFeedback('Consumption meter registered successfully.');
      await refreshProfile();
      await loadMeters(0);
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to register meter'));
    } finally {
      setSaving(false);
    }
  };

  const executeConfirm = async () => {
    if (!confirmAction) return;
    setConfirmLoading(true);
    setFeedback('');
    try {
      if (confirmAction.mode === 'deactivate') {
        await meterService.deactivate(confirmAction.meter.id);
        setFeedback(`Meter "${confirmAction.meter.label}" has been deactivated.`);
      } else {
        const res = await meterService.remove(confirmAction.meter.id);
        setFeedback(res.message);
      }
      setConfirmAction(null);
      await refreshProfile();
      await loadMeters(page);
    } catch (err) {
      setError(extractApiError(err, 'Failed to update meter').message);
      setConfirmAction(null);
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-0">Consumption Meters</h1>
          <p className="text-muted small mb-0">
            Register household electricity meters to submit monthly consumption readings (kWh).
          </p>
        </div>
        <Button variant="primary" onClick={() => setShowModal(true)}>
          + Register Meter
        </Button>
      </div>

      {feedback && (
        <Alert variant="success" dismissible onClose={() => setFeedback('')}>
          {feedback}
        </Alert>
      )}
      <ErrorAlert message={error} />

      {loading ? (
        <LoadingSpinner message="Loading meters..." />
      ) : (
        <Card className="shadow-sm border-0">
          <Card.Body className="p-0">
            {meters.length === 0 ? (
              <div className="p-5 text-center">
                <h2 className="h5 fw-bold mb-2">No Consumption Meters Registered</h2>
                <p className="text-muted small mb-3">
                  Register your household electricity meter to start logging monthly consumption readings.
                </p>
                <Button variant="primary" size="sm" onClick={() => setShowModal(true)}>
                  + Register First Meter
                </Button>
              </div>
            ) : (
              <Table responsive hover className="mb-0 align-middle small">
                <thead className="table-light">
                  <tr>
                    <th>Meter Number</th>
                    <th>Label</th>
                    <th>Location Area</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {meters.map((m) => (
                    <tr key={m.id}>
                      <td>
                        <Link to={`/meters/${m.id}`} className="fw-semibold text-decoration-none">
                          {m.meterNumber}
                        </Link>
                      </td>
                      <td>{m.label}</td>
                      <td>{m.locationArea}</td>
                      <td>
                        <StatusBadge status={m.active ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Button as={Link} to={`/meters/${m.id}`} size="sm" variant="outline-info">
                            Details
                          </Button>
                          {m.active && (
                            <Button
                              size="sm"
                              variant="outline-warning"
                              onClick={() => setConfirmAction({ mode: 'deactivate', meter: m })}
                            >
                              Deactivate
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline-danger"
                            onClick={() => setConfirmAction({ mode: 'delete', meter: m })}
                          >
                            Remove
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </Table>
            )}
          </Card.Body>
        </Card>
      )}

      <PaginationBar page={page} totalPages={totalPages} onPageChange={loadMeters} />

      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Form noValidate onSubmit={handleCreate}>
          <Modal.Header closeButton>
            <Modal.Title>Register Consumption Meter</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <ErrorAlert message={modalError.message} fieldErrors={modalError.fieldErrors} />
            <Form.Group className="mb-3">
              <Form.Label>Meter Number (Unique ID)</Form.Label>
              <Form.Control
                required
                maxLength={60}
                placeholder="e.g. MTR-302-A"
                value={form.meterNumber}
                onChange={(e) => setForm({ ...form, meterNumber: e.target.value })}
                isInvalid={Boolean(modalError.fieldErrors.meterNumber)}
              />
            </Form.Group>
            <Form.Group className="mb-3">
              <Form.Label>Label</Form.Label>
              <Form.Control
                required
                maxLength={100}
                placeholder="e.g. Apt 302 Main Meter"
                value={form.label}
                onChange={(e) => setForm({ ...form, label: e.target.value })}
                isInvalid={Boolean(modalError.fieldErrors.label)}
              />
            </Form.Group>
            <Form.Group className="mb-2">
              <Form.Label>Location Area</Form.Label>
              <Form.Control
                required
                maxLength={120}
                placeholder="e.g. Green Park Block B"
                value={form.locationArea}
                onChange={(e) => setForm({ ...form, locationArea: e.target.value })}
                isInvalid={Boolean(modalError.fieldErrors.locationArea)}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving} className="d-inline-flex align-items-center gap-2">
              {saving && <Spinner animation="border" size="sm" role="status" aria-hidden="true" />}
              <span>{saving ? 'Saving...' : 'Save Meter'}</span>
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <ConfirmModal
        show={Boolean(confirmAction)}
        title={confirmAction?.mode === 'deactivate' ? 'Deactivate Consumption Meter' : 'Remove Consumption Meter'}
        body={
          confirmAction?.mode === 'deactivate'
            ? `Deactivate "${confirmAction?.meter?.label}"? Historical readings stay preserved, and new readings for this meter will be blocked.`
            : `Remove "${confirmAction?.meter?.label}"? If historical readings exist, the backend will safely soft-deactivate it instead of deleting.`
        }
        confirmLabel={confirmAction?.mode === 'deactivate' ? 'Deactivate' : 'Remove'}
        confirmVariant={confirmAction?.mode === 'deactivate' ? 'warning' : 'danger'}
        loading={confirmLoading}
        onCancel={() => setConfirmAction(null)}
        onConfirm={executeConfirm}
      />
    </Container>
  );
}
