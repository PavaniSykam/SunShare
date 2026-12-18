import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, ListGroup, Modal, Row, Table } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationBar from '../components/PaginationBar';
import StatusBadge from '../components/StatusBadge';
import { readingService } from '../services/readingService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatNumber, formatPeriod } from '../utils/formatters';

export default function ReadingHistoryPage() {
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(
    location.state?.submitted ? 'Reading submitted in PENDING status awaiting coordinator review.' : ''
  );

  const [showReviewsModal, setShowReviewsModal] = useState(false);
  const [selectedReading, setSelectedReading] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const loadReadings = useCallback(async (targetPage = 0) => {
    setLoading(true);
    setError('');
    try {
      const data = await readingService.list({
        status: statusFilter || undefined,
        year: yearFilter ? Number(yearFilter) : undefined,
        page: targetPage,
        size: 10
      });
      setItems(data.content);
      setPage(data.page);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load readings').message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, yearFilter]);

  useEffect(() => {
    loadReadings(0);
  }, [loadReadings]);

  const openReviewHistory = async (reading) => {
    setSelectedReading(reading);
    setShowReviewsModal(true);
    setLoadingReviews(true);
    try {
      const data = await readingService.getReviewHistory(reading.id);
      setReviews(data);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load review history').message);
    } finally {
      setLoadingReviews(false);
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-0">Reading History &amp; Status</h1>
          <p className="text-muted small mb-0">Track verification status and coordinator review comments.</p>
        </div>
        <Button as={Link} to="/readings/new" variant="success">
          + Submit Reading
        </Button>
      </div>

      {banner && (
        <Alert variant="success" dismissible onClose={() => setBanner('')}>
          {banner}
        </Alert>
      )}
      <ErrorAlert message={error} />

      <Card className="shadow-sm border-0 mb-3">
        <Card.Body>
          <Row className="g-2 align-items-end">
            <Col sm={5} md={4}>
              <Form.Label className="small mb-1">Status</Form.Label>
              <Form.Select size="sm" value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)}>
                <option value="">All Statuses</option>
                <option value="PENDING">PENDING</option>
                <option value="APPROVED">APPROVED</option>
                <option value="REJECTED">REJECTED</option>
                <option value="SUPERSEDED">SUPERSEDED</option>
              </Form.Select>
            </Col>
            <Col sm={4} md={3}>
              <Form.Label className="small mb-1">Year</Form.Label>
              <Form.Control
                size="sm"
                type="number"
                placeholder="e.g. 2026"
                value={yearFilter}
                onChange={(e) => setYearFilter(e.target.value)}
              />
            </Col>
            <Col sm={3} md={2}>
              <Button variant="outline-secondary" size="sm" className="w-100" onClick={() => loadReadings(0)}>
                Filter
              </Button>
            </Col>
          </Row>
        </Card.Body>
      </Card>

      {loading ? (
        <LoadingSpinner message="Loading reading history..." />
      ) : (
        <Card className="shadow-sm border-0">
          <Card.Body className="p-0">
            {items.length === 0 ? (
              <div className="p-4 text-center text-muted">No energy readings found.</div>
            ) : (
              <Table responsive hover className="mb-0 align-middle small">
                <thead className="table-light">
                  <tr>
                    <th>Source</th>
                    <th>Period</th>
                    <th className="text-end">Generation (kWh)</th>
                    <th className="text-end">Consumption (kWh)</th>
                    <th>Status</th>
                    <th>Submitted</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="fw-semibold">{r.sourceName}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {r.sourceType}
                          {r.correctsReadingId ? ` • Corrects #${r.correctsReadingId}` : ''}
                        </div>
                      </td>
                      <td>{formatPeriod(r.periodYear, r.periodMonth)}</td>
                      <td className="text-end">{formatNumber(r.generationKwh, 3)}</td>
                      <td className="text-end">{formatNumber(r.consumptionKwh, 3)}</td>
                      <td>
                        <StatusBadge status={r.status} />
                      </td>
                      <td>{formatDateTime(r.createdAt)}</td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Button size="sm" variant="outline-secondary" onClick={() => openReviewHistory(r)}>
                            Review Log
                          </Button>
                          {r.status === 'REJECTED' && (
                            <Button
                              as={Link}
                              to={`/readings/new?correctsReadingId=${r.id}&sourceType=${r.sourceType}&${
                                r.sourceType === 'INSTALLATION' ? `installationId=${r.sourceId}` : `memberMeterId=${r.sourceId}`
                              }&year=${r.periodYear}&month=${r.periodMonth}`}
                              size="sm"
                              variant="outline-warning"
                            >
                              Resubmit
                            </Button>
                          )}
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

      <PaginationBar page={page} totalPages={totalPages} onPageChange={loadReadings} />

      <Modal show={showReviewsModal} onHide={() => setShowReviewsModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title>
            Review History – {selectedReading?.sourceName} ({formatPeriod(selectedReading?.periodYear, selectedReading?.periodMonth)})
          </Modal.Title>
        </Modal.Header>
        <Modal.Body>
          {loadingReviews ? (
            <LoadingSpinner message="Loading reviews..." />
          ) : reviews.length === 0 ? (
            <p className="text-muted small mb-0">No coordinator review recorded yet (still pending).</p>
          ) : (
            <ListGroup variant="flush">
              {reviews.map((rev) => (
                <ListGroup.Item key={rev.id}>
                  <div className="d-flex justify-content-between align-items-center">
                    <StatusBadge status={rev.decision} />
                    <span className="text-muted small">{formatDateTime(rev.reviewedAt)}</span>
                  </div>
                  <div className="small mt-2">{rev.reviewComment || 'No comment provided.'}</div>
                  <div className="text-muted small mt-1">Reviewer: {rev.reviewerName}</div>
                </ListGroup.Item>
              ))}
            </ListGroup>
          )}
        </Modal.Body>
      </Modal>
    </Container>
  );
}
