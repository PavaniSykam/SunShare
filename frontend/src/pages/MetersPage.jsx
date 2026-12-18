import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Form, Modal, Table } from 'react-bootstrap';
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

  const handleDelete = async (id) => {
    if (!window.confirm('Delete or deactivate this meter?')) return;
    try {
      const res = await meterService.remove(id);
      setFeedback(res.message);
      await refreshProfile();
      await loadMeters(page);
    } catch (err) {
      setError(extractApiError(err, 'Failed to remove meter').message);
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex justify-content-between align-items-center mb-3">
        <div>
          <h1 className="h3 fw-bold mb-0">Consumption Meters</h1>
          <p className="text-muted small mb-0">Register household meters to submit monthly consumption readings.</p>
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
              <div className="p-4 text-center text-muted">
                No meters registered yet. Click <strong>+ Register Meter</strong> to add one.
              </div>
            ) : (
              <Table responsive hover className="mb-0 align-middle">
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
                      <td className="fw-semibold">{m.meterNumber}</td>
                      <td>{m.label}</td>
                      <td>{m.locationArea}</td>
                      <td>
                        <StatusBadge status={m.active ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="text-end">
                        <Button size="sm" variant="outline-danger" onClick={() => handleDelete(m.id)}>
                          Remove
                        </Button>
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
        <Form onSubmit={handleCreate}>
          <Modal.Header closeButton>
            <Modal.Title>Register Consumption Meter</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <ErrorAlert message={modalError.message} fieldErrors={modalError.fieldErrors} />
            <Form.Group className="mb-3">
              <Form.Label>Meter Number</Form.Label>
              <Form.Control
                required
                maxLength={60}
                placeholder="e.g. MTR-302-A"
                value={form.meterNumber}
                onChange={(e) => setForm({ ...form, meterNumber: e.target.value })}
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
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={saving}>
              {saving ? 'Saving...' : 'Save Meter'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
