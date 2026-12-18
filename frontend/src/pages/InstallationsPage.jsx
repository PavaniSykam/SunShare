import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, InputGroup, Modal, Row, Spinner, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ConfirmModal from '../components/ConfirmModal';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationBar from '../components/PaginationBar';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { installationService } from '../services/installationService';
import { extractApiError } from '../utils/errorUtils';
import { formatEnumLabel, formatNumber, INSTALLATION_TYPES } from '../utils/formatters';

const EMPTY_FORM = {
  name: '',
  installationType: 'ROOFTOP_SOLAR',
  capacityKw: '',
  commissioningDate: '',
  locationArea: '',
  active: true
};

export default function InstallationsPage() {
  const { refreshProfile } = useAuth();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [areaFilter, setAreaFilter] = useState('');
  const [typeFilter, setTypeFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [errorState, setErrorState] = useState({ message: '', fieldErrors: {} });
  const [feedback, setFeedback] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [editingId, setEditingId] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);
  const [modalError, setModalError] = useState({ message: '', fieldErrors: {} });

  const [confirmAction, setConfirmAction] = useState(null);
  const [confirmLoading, setConfirmLoading] = useState(false);

  const loadInstallations = useCallback(
    async (targetPage = 0, areaValue = areaFilter, typeValue = typeFilter) => {
      setLoading(true);
      setErrorState({ message: '', fieldErrors: {} });
      try {
        const data = await installationService.list({
          area: areaValue.trim() || undefined,
          type: typeValue || undefined,
          page: targetPage,
          size: 10
        });
        setItems(data.content);
        setPage(data.page);
        setTotalPages(data.totalPages);
      } catch (err) {
        setErrorState(extractApiError(err, 'Failed to load installations'));
      } finally {
        setLoading(false);
      }
    },
    [areaFilter, typeFilter]
  );

  useEffect(() => {
    loadInstallations(0, areaFilter, typeFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [typeFilter]);

  const openCreateModal = () => {
    setEditingId(null);
    setForm(EMPTY_FORM);
    setModalError({ message: '', fieldErrors: {} });
    setShowModal(true);
  };

  const openEditModal = (inst) => {
    setEditingId(inst.id);
    setForm({
      name: inst.name,
      installationType: inst.installationType,
      capacityKw: String(inst.capacityKw),
      commissioningDate: inst.commissioningDate,
      locationArea: inst.locationArea,
      active: inst.active
    });
    setModalError({ message: '', fieldErrors: {} });
    setShowModal(true);
  };

  const validateForm = () => {
    const fieldErrors = {};
    if (!form.name.trim()) fieldErrors.name = 'Installation name is required.';
    const cap = Number(form.capacityKw);
    if (!form.capacityKw || Number.isNaN(cap) || cap <= 0) {
      fieldErrors.capacityKw = 'Capacity must be greater than 0 kW.';
    }
    const today = new Date().toISOString().split('T')[0];
    if (!form.commissioningDate) {
      fieldErrors.commissioningDate = 'Commissioning date is required.';
    } else if (form.commissioningDate > today) {
      fieldErrors.commissioningDate = 'Commissioning date cannot be in the future.';
    }
    if (!form.locationArea.trim()) fieldErrors.locationArea = 'Location area is required.';
    return fieldErrors;
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setModalError({ message: '', fieldErrors: {} });
    const fieldErrors = validateForm();
    if (Object.keys(fieldErrors).length > 0) {
      setModalError({ message: 'Please fix the highlighted fields.', fieldErrors });
      return;
    }

    setSaving(true);
    try {
      const payload = {
        name: form.name.trim(),
        installationType: form.installationType,
        capacityKw: Number(form.capacityKw),
        commissioningDate: form.commissioningDate,
        locationArea: form.locationArea.trim(),
        active: form.active
      };
      if (editingId) {
        await installationService.update(editingId, payload);
        setFeedback('Installation updated successfully.');
      } else {
        await installationService.create(payload);
        setFeedback('Installation registered! Your account is now marked as a Prosumer.');
      }
      setShowModal(false);
      await refreshProfile();
      await loadInstallations(0);
    } catch (err) {
      setModalError(extractApiError(err, 'Could not save installation'));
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
        await installationService.deactivate(confirmAction.inst.id);
        setFeedback(`Installation "${confirmAction.inst.name}" has been deactivated.`);
      } else {
        const res = await installationService.remove(confirmAction.inst.id);
        setFeedback(res.message);
      }
      setConfirmAction(null);
      await refreshProfile();
      await loadInstallations(page);
    } catch (err) {
      setErrorState(extractApiError(err, 'Operation failed'));
      setConfirmAction(null);
    } finally {
      setConfirmLoading(false);
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-0">Renewable Installations</h1>
          <p className="text-muted small mb-0">
            Register, update, inspect, or deactivate your solar, small-wind, and biogas systems.
          </p>
        </div>
        <Button variant="success" onClick={openCreateModal}>
          + Register Installation
        </Button>
      </div>

      {feedback && (
        <Alert variant="success" dismissible onClose={() => setFeedback('')}>
          {feedback}
        </Alert>
      )}
      <ErrorAlert message={errorState.message} fieldErrors={errorState.fieldErrors} />

      <Card className="shadow-sm border-0 mb-3">
        <Card.Body>
          <Form
            onSubmit={(e) => {
              e.preventDefault();
              loadInstallations(0);
            }}
          >
            <Row className="g-2 align-items-end">
              <Col md={4}>
                <Form.Label className="small mb-1">Filter by Area</Form.Label>
                <Form.Control
                  size="sm"
                  placeholder="Search location area..."
                  value={areaFilter}
                  onChange={(e) => setAreaFilter(e.target.value)}
                />
              </Col>
              <Col md={4}>
                <Form.Label className="small mb-1">Filter by Type</Form.Label>
                <Form.Select size="sm" value={typeFilter} onChange={(e) => setTypeFilter(e.target.value)}>
                  <option value="">All Types</option>
                  {INSTALLATION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col md={4} className="d-flex gap-2">
                <Button type="submit" variant="outline-success" size="sm" className="flex-grow-1">
                  Apply Filters
                </Button>
                <Button
                  type="button"
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => {
                    setAreaFilter('');
                    setTypeFilter('');
                    loadInstallations(0, '', '');
                  }}
                >
                  Reset
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>

      {loading ? (
        <LoadingSpinner message="Loading installations..." />
      ) : (
        <Card className="shadow-sm border-0">
          <Card.Body className="p-0">
            {items.length === 0 ? (
              <div className="p-5 text-center">
                <h2 className="h5 fw-bold mb-2">No Renewable Installations Found</h2>
                <p className="text-muted small mb-3">
                  Register your rooftop solar array or renewable asset to submit monthly generation readings.
                </p>
                <Button variant="success" size="sm" onClick={openCreateModal}>
                  + Register First Installation
                </Button>
              </div>
            ) : (
              <Table responsive hover className="mb-0 align-middle small">
                <thead className="table-light">
                  <tr>
                    <th>Name</th>
                    <th>Type</th>
                    <th className="text-end">Capacity (kW)</th>
                    <th>Commissioned</th>
                    <th>Location Area</th>
                    <th>Status</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((inst) => (
                    <tr key={inst.id}>
                      <td>
                        <Link to={`/installations/${inst.id}`} className="fw-semibold text-decoration-none">
                          {inst.name}
                        </Link>
                      </td>
                      <td>{formatEnumLabel(inst.installationType)}</td>
                      <td className="text-end">{formatNumber(inst.capacityKw, 2)} kW</td>
                      <td>{inst.commissioningDate}</td>
                      <td>{inst.locationArea}</td>
                      <td>
                        <StatusBadge status={inst.active ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Button as={Link} to={`/installations/${inst.id}`} size="sm" variant="outline-info">
                            Details
                          </Button>
                          <Button size="sm" variant="outline-primary" onClick={() => openEditModal(inst)}>
                            Edit
                          </Button>
                          {inst.active && (
                            <Button
                              size="sm"
                              variant="outline-warning"
                              onClick={() => setConfirmAction({ mode: 'deactivate', inst })}
                            >
                              Deactivate
                            </Button>
                          )}
                          <Button
                            size="sm"
                            variant="outline-danger"
                            onClick={() => setConfirmAction({ mode: 'delete', inst })}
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

      <PaginationBar page={page} totalPages={totalPages} onPageChange={(p) => loadInstallations(p)} />

      {/* Create / Edit Modal */}
      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Form noValidate onSubmit={handleSave}>
          <Modal.Header closeButton>
            <Modal.Title>{editingId ? 'Edit Installation' : 'Register Renewable Installation'}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <ErrorAlert message={modalError.message} fieldErrors={modalError.fieldErrors} />

            <Form.Group className="mb-3">
              <Form.Label>Installation Name</Form.Label>
              <Form.Control
                required
                maxLength={120}
                placeholder="e.g. Block B Rooftop Solar"
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                isInvalid={Boolean(modalError.fieldErrors.name)}
              />
            </Form.Group>

            <Row className="g-2 mb-3">
              <Col sm={6}>
                <Form.Label>Type</Form.Label>
                <Form.Select
                  value={form.installationType}
                  onChange={(e) => setForm({ ...form, installationType: e.target.value })}
                >
                  {INSTALLATION_TYPES.map((t) => (
                    <option key={t.value} value={t.value}>
                      {t.label}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col sm={6}>
                <Form.Label>Rated Capacity</Form.Label>
                <InputGroup hasValidation>
                  <Form.Control
                    type="number"
                    step="0.01"
                    min="0.01"
                    required
                    placeholder="5.50"
                    value={form.capacityKw}
                    onChange={(e) => setForm({ ...form, capacityKw: e.target.value })}
                    isInvalid={Boolean(modalError.fieldErrors.capacityKw)}
                  />
                  <InputGroup.Text>kW</InputGroup.Text>
                </InputGroup>
              </Col>
            </Row>

            <Row className="g-2 mb-3">
              <Col sm={6}>
                <Form.Label>Commissioning Date</Form.Label>
                <Form.Control
                  type="date"
                  required
                  max={new Date().toISOString().split('T')[0]}
                  value={form.commissioningDate}
                  onChange={(e) => setForm({ ...form, commissioningDate: e.target.value })}
                  isInvalid={Boolean(modalError.fieldErrors.commissioningDate)}
                />
              </Col>
              <Col sm={6}>
                <Form.Label>Location Area</Form.Label>
                <Form.Control
                  required
                  maxLength={120}
                  placeholder="Green Park Block B"
                  value={form.locationArea}
                  onChange={(e) => setForm({ ...form, locationArea: e.target.value })}
                  isInvalid={Boolean(modalError.fieldErrors.locationArea)}
                />
              </Col>
            </Row>

            {editingId && (
              <Form.Check
                type="switch"
                label="Installation Active (available for new reading submissions)"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="success" disabled={saving} className="d-inline-flex align-items-center gap-2">
              {saving && <Spinner animation="border" size="sm" role="status" aria-hidden="true" />}
              <span>{saving ? 'Saving...' : 'Save Installation'}</span>
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <ConfirmModal
        show={Boolean(confirmAction)}
        title={
          confirmAction?.mode === 'deactivate' ? 'Deactivate Installation' : 'Remove Installation'
        }
        body={
          confirmAction?.mode === 'deactivate'
            ? `Deactivate "${confirmAction?.inst?.name}"? Existing approved readings remain preserved, and no new readings can be submitted until reactivated.`
            : `Remove "${confirmAction?.inst?.name}"? If historical readings exist, the backend will safely soft-deactivate it instead of deleting.`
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
