import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, ListGroup, Modal, Nav, Row, Table } from 'react-bootstrap';
import { Link, useLocation } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationBar from '../components/PaginationBar';
import StatusBadge from '../components/StatusBadge';
import { readingService } from '../services/readingService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatNumber, formatPeriod } from '../utils/formatters';

const STATUS_TABS = [
  { key: '', label: 'All Submissions' },
  { key: 'PENDING', label: 'Pending' },
  { key: 'APPROVED', label: 'Approved' },
  { key: 'REJECTED', label: 'Rejected' }
];

export default function ReadingHistoryPage() {
  const location = useLocation();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [statusFilter, setStatusFilter] = useState('');
  const [yearFilter, setYearFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [banner, setBanner] = useState(
    location.state?.submitted ? 'Reading submitted in PENDING status awaiting coordinator review.' : ''
  );

  const [showReviewsModal, setShowReviewsModal] = useState(false);
  const [selectedReading, setSelectedReading] = useState(null);
  const [reviews, setReviews] = useState([]);
  const [loadingReviews, setLoadingReviews] = useState(false);

  const loadReadings = useCallback(
    async (targetPage = 0, overrideStatus = statusFilter, overrideYear = yearFilter, overrideMonth = monthFilter) => {
      setLoading(true);
      setError('');
      try {
        const data = await readingService.list({
          status: overrideStatus || undefined,
          year: overrideYear ? Number(overrideYear) : undefined,
          month: overrideMonth ? Number(overrideMonth) : undefined,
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
    },
    [statusFilter, yearFilter, monthFilter]
  );

  useEffect(() => {
    loadReadings(0, statusFilter, yearFilter, monthFilter);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [statusFilter]);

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
          <h1 className="h3 fw-bold mb-0">Reading History &amp; Verification Status</h1>
          <p className="text-muted small mb-0">
            Track monthly submissions, coordinator review comments, submission/review dates, and resubmit rejected readings.
          </p>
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

      {/* Status View Tabs */}
      <Nav variant="pills" className="mb-3 gap-2" activeKey={statusFilter} onSelect={(k) => setStatusFilter(k ?? '')}>
        {STATUS_TABS.map((tab) => (
          <Nav.Item key={tab.key || 'ALL'}>
            <Nav.Link eventKey={tab.key} className="border bg-white text-dark">
              {tab.label}
            </Nav.Link>
          </Nav.Item>
        ))}
      </Nav>

      <Card className="shadow-sm border-0 mb-3">
        <Card.Body>
          <Form
            onSubmit={(e) => {
              e.preventDefault();
              loadReadings(0);
            }}
          >
            <Row className="g-2 align-items-end">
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
              <Col sm={4} md={3}>
                <Form.Label className="small mb-1">Month</Form.Label>
                <Form.Select size="sm" value={monthFilter} onChange={(e) => setMonthFilter(e.target.value)}>
                  <option value="">All Months</option>
                  {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                    <option key={m} value={m}>
                      Month {m}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col sm={4} md={3} className="d-flex gap-2">
                <Button type="submit" variant="outline-success" size="sm" className="flex-grow-1">
                  Apply Filter
                </Button>
                <Button
                  type="button"
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => {
                    setYearFilter('');
                    setMonthFilter('');
                    loadReadings(0, statusFilter, '', '');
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
        <LoadingSpinner message="Loading reading history..." />
      ) : (
        <Card className="shadow-sm border-0">
          <Card.Body className="p-0">
            {items.length === 0 ? (
              <div className="p-5 text-center">
                <h2 className="h5 fw-bold mb-2">No Readings Found</h2>
                <p className="text-muted small mb-3">
                  {statusFilter
                    ? `You have no readings in ${statusFilter} status matching these filters.`
                    : 'No monthly energy readings submitted yet.'}
                </p>
                <Button as={Link} to="/readings/new" variant="success" size="sm">
                  + Submit Monthly Reading
                </Button>
              </div>
            ) : (
              <Table responsive hover className="mb-0 align-middle small">
                <thead className="table-light">
                  <tr>
                    <th>Period</th>
                    <th>Source</th>
                    <th className="text-end">Generation (kWh)</th>
                    <th className="text-end">Consumption (kWh)</th>
                    <th>Status</th>
                    <th>Coordinator Review Comment</th>
                    <th>Submitted / Reviewed</th>
                    <th className="text-end">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id}>
                      <td>
                        <div className="fw-semibold">{formatPeriod(r.periodYear, r.periodMonth)}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {r.periodStartDate} to {r.periodEndDate}
                        </div>
                      </td>
                      <td>
                        <Link
                          to={
                            r.sourceType === 'INSTALLATION'
                              ? `/installations/${r.sourceId}`
                              : `/meters/${r.sourceId}`
                          }
                          className="fw-semibold text-decoration-none"
                        >
                          {r.sourceName}
                        </Link>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {r.sourceType}
                          {r.correctsReadingId ? ` • Corrects #${r.correctsReadingId}` : ''}
                        </div>
                      </td>
                      <td className="text-end">{formatNumber(r.generationKwh, 3)}</td>
                      <td className="text-end">{formatNumber(r.consumptionKwh, 3)}</td>
                      <td>
                        <StatusBadge status={r.status} />
                      </td>
                      <td style={{ maxWidth: '240px' }}>
                        {r.latestReviewComment ? (
                          <span>{r.latestReviewComment}</span>
                        ) : (
                          <span className="text-muted">{r.status === 'PENDING' ? 'Awaiting review' : '-'}</span>
                        )}
                      </td>
                      <td>
                        <div>
                          <span className="text-muted">Sub:</span> {formatDateTime(r.createdAt)}
                        </div>
                        {r.latestReviewedAt && (
                          <div>
                            <span className="text-muted">Rev:</span> {formatDateTime(r.latestReviewedAt)}
                          </div>
                        )}
                      </td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Button size="sm" variant="outline-secondary" onClick={() => openReviewHistory(r)}>
                            Review Log
                          </Button>
                          {r.status === 'REJECTED' && (
                            <Button
                              as={Link}
                              to={`/readings/new?correctsReadingId=${r.id}&sourceType=${r.sourceType}&${
                                r.sourceType === 'INSTALLATION'
                                  ? `installationId=${r.sourceId}`
                                  : `memberMeterId=${r.sourceId}`
                              }&year=${r.periodYear}&month=${r.periodMonth}`}
                              size="sm"
                              variant="warning"
                            >
                              Resubmit Correction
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

      <PaginationBar page={page} totalPages={totalPages} onPageChange={(p) => loadReadings(p)} />

      <Modal show={showReviewsModal} onHide={() => setShowReviewsModal(false)} centered>
        <Modal.Header closeButton>
          <Modal.Title className="h5">
            Review Audit History – {selectedReading?.sourceName} (
            {formatPeriod(selectedReading?.periodYear, selectedReading?.periodMonth)})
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
