import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Container, Form, Modal, Row, Spinner } from 'react-bootstrap';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationBar from '../components/PaginationBar';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { communityService } from '../services/communityService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatEnumLabel, POST_CATEGORIES } from '../utils/formatters';

function getCategoryVariant(category) {
  switch (category) {
    case 'GROUP_PURCHASING':
      return 'primary';
    case 'ENERGY_SAVING':
      return 'success';
    case 'COMMUNITY_UPDATE':
      return 'info';
    default:
      return 'secondary';
  }
}

export default function CommunityBoardPage() {
  const { isCoordinator } = useAuth();
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalElements, setTotalElements] = useState(0);

  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');
  const [appliedArea, setAppliedArea] = useState('');
  const [statusFilter, setStatusFilter] = useState('');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [showCreate, setShowCreate] = useState(false);
  const [form, setForm] = useState({
    title: '',
    category: 'ENERGY_SAVING',
    content: '',
    locationArea: ''
  });
  const [saving, setSaving] = useState(false);
  const [createError, setCreateError] = useState({ message: '', fieldErrors: {} });

  const [modTarget, setModTarget] = useState(null);
  const [modStatus, setModStatus] = useState('VISIBLE');
  const [modNote, setModNote] = useState('');
  const [modSaving, setModSaving] = useState(false);
  const [modError, setModError] = useState('');

  const loadPosts = useCallback(
    async (targetPage = 0) => {
      setLoading(true);
      setError('');
      try {
        const data = await communityService.list({
          category: category || undefined,
          area: appliedArea || undefined,
          status: isCoordinator && statusFilter ? statusFilter : undefined,
          page: targetPage,
          size: 10
        });
        setPosts(data.content);
        setPage(data.page);
        setTotalPages(data.totalPages);
        setTotalElements(data.totalElements ?? data.content.length);
      } catch (err) {
        setError(extractApiError(err, 'Failed to load community posts').message);
      } finally {
        setLoading(false);
      }
    },
    [category, appliedArea, statusFilter, isCoordinator]
  );

  useEffect(() => {
    loadPosts(0);
  }, [loadPosts]);

  const handleFilterSubmit = (e) => {
    e.preventDefault();
    setAppliedArea(area.trim());
  };

  const resetFilters = () => {
    setCategory('');
    setArea('');
    setAppliedArea('');
    setStatusFilter('');
  };

  const handleCreate = async (e) => {
    e.preventDefault();
    if (saving) return;

    const fieldErrors = {};
    if (form.title.trim().length < 3) {
      fieldErrors.title = 'Title must be at least 3 characters.';
    }
    if (form.content.trim().length < 10) {
      fieldErrors.content = 'Please write at least 10 characters describing the initiative.';
    }
    if (Object.keys(fieldErrors).length > 0) {
      setCreateError({ message: 'Please correct the highlighted fields.', fieldErrors });
      return;
    }

    setCreateError({ message: '', fieldErrors: {} });
    setSaving(true);
    try {
      await communityService.create({
        title: form.title.trim(),
        category: form.category,
        content: form.content.trim(),
        locationArea: form.locationArea.trim() || null
      });
      setShowCreate(false);
      setForm({ title: '', category: 'ENERGY_SAVING', content: '', locationArea: '' });
      setFeedback('Initiative post published to the community board.');
      await loadPosts(0);
    } catch (err) {
      setCreateError(extractApiError(err, 'Failed to publish post'));
    } finally {
      setSaving(false);
    }
  };

  const handleModerate = async (e) => {
    e.preventDefault();
    if (modSaving || !modTarget) return;
    setModError('');
    setModSaving(true);
    try {
      await communityService.moderate(modTarget.id, {
        moderationStatus: modStatus,
        moderationNote: modNote.trim() || null
      });
      setFeedback(`Post #${modTarget.id} updated to ${modStatus}.`);
      setModTarget(null);
      await loadPosts(page);
    } catch (err) {
      setModError(extractApiError(err, 'Moderation update failed').message);
    } finally {
      setModSaving(false);
    }
  };

  const hasFilters = Boolean(category || appliedArea || (isCoordinator && statusFilter));

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-1">Community Opportunity &amp; Initiative Board</h1>
          <p className="text-muted small mb-0">
            Discover or propose neighborhood solar group-purchasing drives, maintenance workshops, and energy-saving initiatives.
          </p>
        </div>
        <div className="d-flex align-items-center gap-2">
          <Badge bg="light" text="dark" className="border py-2 px-3">
            {totalElements} {totalElements === 1 ? 'Post' : 'Posts'}
          </Badge>
          <Button variant="success" onClick={() => setShowCreate(true)}>
            + New Initiative Post
          </Button>
        </div>
      </div>

      {feedback && (
        <Alert variant="success" dismissible onClose={() => setFeedback('')}>
          {feedback}
        </Alert>
      )}
      <ErrorAlert message={error} />

      <Card className="shadow-sm border-0 mb-4">
        <Card.Body>
          <Form onSubmit={handleFilterSubmit}>
            <Row className="g-2 align-items-end">
              <Col sm={6} md={3}>
                <Form.Label className="small fw-semibold mb-1">Category</Form.Label>
                <Form.Select size="sm" value={category} onChange={(e) => setCategory(e.target.value)}>
                  <option value="">All Categories</option>
                  {POST_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col sm={6} md={isCoordinator ? 3 : 5}>
                <Form.Label className="small fw-semibold mb-1">Location Area</Form.Label>
                <Form.Control
                  size="sm"
                  type="search"
                  placeholder="Filter by neighborhood or block..."
                  value={area}
                  onChange={(e) => setArea(e.target.value)}
                />
              </Col>
              {isCoordinator && (
                <Col sm={6} md={3}>
                  <Form.Label className="small fw-semibold mb-1">Moderation Status</Form.Label>
                  <Form.Select size="sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                    <option value="">All Statuses</option>
                    <option value="VISIBLE">VISIBLE</option>
                    <option value="FLAGGED">FLAGGED</option>
                    <option value="HIDDEN">HIDDEN</option>
                  </Form.Select>
                </Col>
              )}
              <Col sm={6} md={isCoordinator ? 3 : 4} className="d-flex gap-2">
                <Button type="submit" size="sm" variant="primary" className="flex-grow-1">
                  Apply Filters
                </Button>
                <Button type="button" size="sm" variant="outline-secondary" onClick={resetFilters}>
                  Reset
                </Button>
              </Col>
            </Row>
          </Form>
        </Card.Body>
      </Card>

      {loading ? (
        <LoadingSpinner message="Loading community initiatives..." />
      ) : posts.length === 0 ? (
        <Card className="shadow-sm border-0">
          <Card.Body className="text-center text-muted py-5">
            <h2 className="h5 text-dark fw-semibold mb-2">
              {hasFilters ? 'No community posts match your filters' : 'No community initiatives posted yet'}
            </h2>
            <p className="small mb-3">
              {hasFilters
                ? 'Try clearing your category or area filters to view all active initiatives.'
                : 'Start a neighborhood energy-saving challenge or group solar purchasing initiative.'}
            </p>
            {hasFilters ? (
              <Button variant="outline-secondary" size="sm" onClick={resetFilters}>
                Clear Filters
              </Button>
            ) : (
              <Button variant="success" size="sm" onClick={() => setShowCreate(true)}>
                + Publish First Initiative
              </Button>
            )}
          </Card.Body>
        </Card>
      ) : (
        <Row className="g-3">
          {posts.map((post) => (
            <Col md={6} key={post.id}>
              <Card className="h-100 shadow-sm border-0">
                <Card.Body className="d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <Badge bg={getCategoryVariant(post.category)}>
                      {formatEnumLabel(post.category)}
                    </Badge>
                    <StatusBadge status={post.moderationStatus} />
                  </div>
                  <h2 className="h5 fw-bold mb-2">{post.title}</h2>
                  <p className="small flex-grow-1 mb-3 text-body" style={{ whiteSpace: 'pre-line' }}>
                    {post.content}
                  </p>
                  {post.moderationNote && isCoordinator && (
                    <Alert variant="warning" className="py-1 px-2 small mb-2">
                      <strong>Moderation Note:</strong> {post.moderationNote}
                    </Alert>
                  )}
                  <div className="d-flex flex-wrap justify-content-between align-items-center text-muted small border-top pt-2 gap-2">
                    <span>
                      <strong>{post.authorName}</strong>
                      {post.locationArea ? ` • ${post.locationArea}` : ''}
                    </span>
                    <span>{formatDateTime(post.createdAt)}</span>
                  </div>
                  {isCoordinator && (
                    <div className="mt-2 pt-2 border-top d-flex justify-content-between align-items-center">
                      <span className="text-muted" style={{ fontSize: '0.75rem' }}>
                        Post #{post.id}
                      </span>
                      <Button
                        size="sm"
                        variant="outline-primary"
                        onClick={() => {
                          setModError('');
                          setModTarget(post);
                          setModStatus(post.moderationStatus);
                          setModNote(post.moderationNote || '');
                        }}
                      >
                        Moderate Post
                      </Button>
                    </div>
                  )}
                </Card.Body>
              </Card>
            </Col>
          ))}
        </Row>
      )}

      <PaginationBar page={page} totalPages={totalPages} onPageChange={loadPosts} />

      {/* Create Post Modal */}
      <Modal show={showCreate} onHide={() => !saving && setShowCreate(false)} centered>
        <Form onSubmit={handleCreate} noValidate>
          <Modal.Header closeButton={!saving}>
            <Modal.Title>Publish Community Initiative</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <ErrorAlert message={createError.message} fieldErrors={createError.fieldErrors} />
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold small">Title</Form.Label>
              <Form.Control
                required
                maxLength={150}
                isInvalid={Boolean(createError.fieldErrors?.title)}
                placeholder="e.g. Group Solar Panel Cleaning & Inspection Drive"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
              <Form.Control.Feedback type="invalid">{createError.fieldErrors?.title}</Form.Control.Feedback>
            </Form.Group>
            <Row className="g-2 mb-3">
              <Col sm={6}>
                <Form.Label className="fw-semibold small">Category</Form.Label>
                <Form.Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {POST_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col sm={6}>
                <Form.Label className="fw-semibold small">Location Area (optional)</Form.Label>
                <Form.Control
                  maxLength={120}
                  placeholder="e.g. Green Park Block B"
                  value={form.locationArea}
                  onChange={(e) => setForm({ ...form, locationArea: e.target.value })}
                />
              </Col>
            </Row>
            <Form.Group>
              <Form.Label className="fw-semibold small">Initiative Details</Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                required
                maxLength={5000}
                isInvalid={Boolean(createError.fieldErrors?.content)}
                placeholder="Describe goals, suggested schedule, and how neighbors can participate..."
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
              <Form.Control.Feedback type="invalid">{createError.fieldErrors?.content}</Form.Control.Feedback>
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" disabled={saving} onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="success" disabled={saving}>
              {saving ? (
                <>
                  <Spinner animation="border" size="sm" className="me-2" />
                  Publishing...
                </>
              ) : (
                'Publish Post'
              )}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      {/* Coordinator Moderation Modal */}
      <Modal show={Boolean(modTarget)} onHide={() => !modSaving && setModTarget(null)} centered>
        <Form onSubmit={handleModerate} noValidate>
          <Modal.Header closeButton={!modSaving}>
            <Modal.Title>Moderate Initiative #{modTarget?.id}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <ErrorAlert message={modError} />
            {modTarget && (
              <div className="bg-light rounded p-2 px-3 small mb-3">
                <div className="fw-semibold">{modTarget.title}</div>
                <div className="text-muted">By {modTarget.authorName}</div>
              </div>
            )}
            <Form.Group className="mb-3">
              <Form.Label className="fw-semibold small">Moderation Status</Form.Label>
              <Form.Select value={modStatus} onChange={(e) => setModStatus(e.target.value)}>
                <option value="VISIBLE">VISIBLE (Public to members)</option>
                <option value="FLAGGED">FLAGGED (Under coordinator review)</option>
                <option value="HIDDEN">HIDDEN (Hidden from member board)</option>
              </Form.Select>
            </Form.Group>
            <Form.Group>
              <Form.Label className="fw-semibold small">Moderation Note (optional)</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                maxLength={500}
                placeholder="Reason for flagging, hiding, or restoring visibility..."
                value={modNote}
                onChange={(e) => setModNote(e.target.value)}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" disabled={modSaving} onClick={() => setModTarget(null)}>
              Cancel
            </Button>
            <Button type="submit" variant="primary" disabled={modSaving}>
              {modSaving ? 'Updating...' : 'Save Moderation'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
