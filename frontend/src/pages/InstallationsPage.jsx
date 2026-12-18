import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, Modal, Row, Table } from 'react-bootstrap';
import { Link } from 'react-router-dom';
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

  const loadInstallations = useCallback(async (targetPage = page) => {
    setLoading(true);
    setErrorState({ message: '', fieldErrors: {} });
    try {
      const data = await installationService.list({
        area: areaFilter.trim() || undefined,
        type: typeFilter || undefined,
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
  }, [areaFilter, typeFilter, page]);

  useEffect(() => {
    loadInstallations(0);
  }, [typeFilter]); // Reload immediately when type filter changes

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

  const handleSave = async (e) => {
    e.preventDefault();
    setModalError({ message: '', fieldErrors: {} });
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
        setFeedback('Installation registered! Your account now has Prosumer status.');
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

  const handleDelete = async (id) => {
    if (!window.confirm('Delete or deactivate this installation?')) return;
    setFeedback('');
    try {
      const res = await installationService.remove(id);
      setFeedback(res.message);
      await refreshProfile();
      await loadInstallations(page);
    } catch (err) {
      setErrorState(extractApiError(err, 'Failed to remove installation'));
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-0">My Renewable Installations</h1>
          <p className="text-muted small mb-0">Register and manage solar, wind, or biogas installations.</p>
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
          <Row className="g-2 align-items-end">
            <Col md={5}>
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
            <Col md={3}>
              <Button variant="outline-secondary" size="sm" className="w-100" onClick={() => loadInstallations(0)}>
                Apply Filters
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {loading ? (
        <LoadingSpinner message="Loading installations..." />
      ) : (
        <Card className="shadow-sm border-0">
          <Card.Body className="p-0">
            {items.length === 0 ? (
              <div className="p-4 text-center text-muted">
                No installations found. Click <strong>+ Register Installation</strong> to add one.
              </div>
            ) : (
              <Table responsive hover className="mb-0 align-middle">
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
                      <td className="text-end">{formatNumber(inst.capacityKw, 2)}</td>
                      <td>{inst.commissioningDate}</td>
                      <td>{inst.locationArea}</td>
                      <td>
                        <StatusBadge status={inst.active ? 'ACTIVE' : 'INACTIVE'} />
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Button as={Link} to={`/installations/${inst.id}`} size="sm" variant="outline-info">
                            Insights
                          </Button>
                          <Button size="sm" variant="outline-primary" onClick={() => openEditModal(inst)}>
                            Edit
                          </Button>
                          <Button size="sm" variant="outline-danger" onClick={() => handleDelete(inst.id)}>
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

      <Modal show={showModal} onHide={() => setShowModal(false)} centered>
        <Form onSubmit={handleSave}>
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
                <Form.Label>Capacity (kW)</Form.Label>
                <Form.Control
                  type="number"
                  step="0.01"
                  min="0.01"
                  required
                  value={form.capacityKw}
                  onChange={(e) => setForm({ ...form, capacityKw: e.target.value })}
                />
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
                />
              </Col>
            </Row>

            {editingId && (
              <Form.Check
                type="switch"
                label="Installation Active"
                checked={form.active}
                onChange={(e) => setForm({ ...form, active: e.target.checked })}
              />
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowModal(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="success" disabled={saving}>
              {saving ? 'Saving...' : 'Save Installation'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
