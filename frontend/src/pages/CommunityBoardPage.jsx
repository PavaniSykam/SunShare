import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Col, Container, Form, Modal, Row } from 'react-bootstrap';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationBar from '../components/PaginationBar';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { communityService } from '../services/communityService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatEnumLabel, POST_CATEGORIES } from '../utils/formatters';

export default function CommunityBoardPage() {
  const { isCoordinator } = useAuth();
  const [posts, setPosts] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [category, setCategory] = useState('');
  const [area, setArea] = useState('');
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

  const loadPosts = useCallback(async (targetPage = 0) => {
    setLoading(true);
    setError('');
    try {
      const data = await communityService.list({
        category: category || undefined,
        area: area.trim() || undefined,
        status: isCoordinator && statusFilter ? statusFilter : undefined,
        page: targetPage,
        size: 10
      });
      setPosts(data.content);
      setPage(data.page);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load community posts').message);
    } finally {
      setLoading(false);
    }
  }, [category, area, statusFilter, isCoordinator]);

  useEffect(() => {
    loadPosts(0);
  }, [loadPosts]);

  const handleCreate = async (e) => {
    e.preventDefault();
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
      setError(extractApiError(err, 'Moderation update failed').message);
    } finally {
      setModSaving(false);
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-0">Community Initiative Board</h1>
          <p className="text-muted small mb-0">
            Discover and share group solar purchasing, maintenance drives, and energy-saving tips.
          </p>
        </div>
        <Button variant="success" onClick={() => setShowCreate(true)}>
          + New Initiative Post
        </Button>
      </div>

      {feedback && (
        <Alert variant="success" dismissible onClose={() => setFeedback('')}>
          {feedback}
        </Alert>
      )}
      <ErrorAlert message={error} />

      <Card className="shadow-sm border-0 mb-4">
        <Card.Body>
          <Row className="g-2 align-items-end">
            <Col sm={4}>
              <Form.Label className="small mb-1">Category</Form.Label>
              <Form.Select size="sm" value={category} onChange={(e) => setCategory(e.target.value)}>
                <option value="">All Categories</option>
                {POST_CATEGORIES.map((c) => (
                  <option key={c.value} value={c.value}>
                    {c.label}
                  </option>
                ))}
              </Form.Select>
            </Col>
            <Col sm={4}>
              <Form.Label className="small mb-1">Area</Form.Label>
              <Form.Control
                size="sm"
                placeholder="Filter by neighborhood..."
                value={area}
                onChange={(e) => setArea(e.target.value)}
              />
            </Col>
            {isCoordinator && (
              <Col sm={2}>
                <Form.Label className="small mb-1">Moderation</Form.Label>
                <Form.Select size="sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                  <option value="">All</option>
                  <option value="VISIBLE">VISIBLE</option>
                  <option value="FLAGGED">FLAGGED</option>
                  <option value="HIDDEN">HIDDEN</option>
                </Form.Select>
              </Col>
            )}
            <Col sm={2}>
              <Button size="sm" variant="outline-secondary" className="w-100" onClick={() => loadPosts(0)}>
                Apply
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {loading ? (
        <LoadingSpinner message="Loading community posts..." />
      ) : posts.length === 0 ? (
        <Card className="shadow-sm border-0">
          <Card.Body className="text-center text-muted py-5">No community posts match your filters.</Card.Body>
        </Card>
      ) : (
        <Row className="g-3">
          {posts.map((post) => (
            <Col md={6} key={post.id}>
              <Card className="h-100 shadow-sm border-0">
                <Card.Body className="d-flex flex-column">
                  <div className="d-flex justify-content-between align-items-start gap-2 mb-2">
                    <Badge bg="success">{formatEnumLabel(post.category)}</Badge>
                    {isCoordinator && <StatusBadge status={post.moderationStatus} />}
                  </div>
                  <h2 className="h5 fw-bold">{post.title}</h2>
                  <p className="small flex-grow-1 mb-3" style={{ whiteSpace: 'pre-line' }}>
                    {post.content}
                  </p>
                  {post.moderationNote && isCoordinator && (
                    <div className="small text-warning mb-2">Moderation note: {post.moderationNote}</div>
                  )}
                  <div className="d-flex justify-content-between align-items-center text-muted small border-top pt-2">
                    <span>
                      {post.authorName}
                      {post.locationArea ? ` • ${post.locationArea}` : ''}
                    </span>
                    <span>{formatDateTime(post.createdAt)}</span>
                  </div>
                  {isCoordinator && (
                    <div className="mt-2 text-end">
                      <Button
                        size="sm"
                        variant="outline-secondary"
                        onClick={() => {
                          setModTarget(post);
                          setModStatus(post.moderationStatus);
                          setModNote(post.moderationNote || '');
                        }}
                      >
                        Moderate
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

      <Modal show={showCreate} onHide={() => setShowCreate(false)} centered>
        <Form onSubmit={handleCreate}>
          <Modal.Header closeButton>
            <Modal.Title>Publish Community Initiative</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <ErrorAlert message={createError.message} fieldErrors={createError.fieldErrors} />
            <Form.Group className="mb-3">
              <Form.Label>Title</Form.Label>
              <Form.Control
                required
                maxLength={150}
                placeholder="e.g. Group Solar Panel Cleaning Drive"
                value={form.title}
                onChange={(e) => setForm({ ...form, title: e.target.value })}
              />
            </Form.Group>
            <Row className="g-2 mb-3">
              <Col sm={6}>
                <Form.Label>Category</Form.Label>
                <Form.Select value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })}>
                  {POST_CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col sm={6}>
                <Form.Label>Location Area (optional)</Form.Label>
                <Form.Control
                  maxLength={120}
                  placeholder="Block B"
                  value={form.locationArea}
                  onChange={(e) => setForm({ ...form, locationArea: e.target.value })}
                />
              </Col>
            </Row>
            <Form.Group>
              <Form.Label>Details</Form.Label>
              <Form.Control
                as="textarea"
                rows={4}
                required
                maxLength={5000}
                value={form.content}
                onChange={(e) => setForm({ ...form, content: e.target.value })}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setShowCreate(false)}>
              Cancel
            </Button>
            <Button type="submit" variant="success" disabled={saving}>
              {saving ? 'Publishing...' : 'Publish'}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>

      <Modal show={Boolean(modTarget)} onHide={() => setModTarget(null)} centered>
        <Form onSubmit={handleModerate}>
          <Modal.Header closeButton>
            <Modal.Title>Moderate Post #{modTarget?.id}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            <Form.Group className="mb-3">
              <Form.Label>Moderation Status</Form.Label>
              <Form.Select value={modStatus} onChange={(e) => setModStatus(e.target.value)}>
                <option value="VISIBLE">VISIBLE</option>
                <option value="FLAGGED">FLAGGED</option>
                <option value="HIDDEN">HIDDEN</option>
              </Form.Select>
            </Form.Group>
            <Form.Group>
              <Form.Label>Moderation Note (optional)</Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                maxLength={500}
                value={modNote}
                onChange={(e) => setModNote(e.target.value)}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setModTarget(null)}>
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
