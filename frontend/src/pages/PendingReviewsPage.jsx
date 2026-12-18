import { useCallback, useEffect, useState } from 'react';
import {
  Alert,
  Badge,
  Button,
  Card,
  Col,
  Container,
  Form,
  ListGroup,
  Modal,
  Nav,
  Row,
  Spinner,
  Table
} from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationBar from '../components/PaginationBar';
import StatCard from '../components/StatCard';
import StatusBadge from '../components/StatusBadge';
import { insightsService } from '../services/insightsService';
import { readingService } from '../services/readingService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatNumber, formatPeriod } from '../utils/formatters';

const MONTH_OPTIONS = [
  { value: '1', label: 'January' },
  { value: '2', label: 'February' },
  { value: '3', label: 'March' },
  { value: '4', label: 'April' },
  { value: '5', label: 'May' },
  { value: '6', label: 'June' },
  { value: '7', label: 'July' },
  { value: '8', label: 'August' },
  { value: '9', label: 'September' },
  { value: '10', label: 'October' },
  { value: '11', label: 'November' },
  { value: '12', label: 'December' }
];

function getSourceLink(reading) {
  if (!reading?.sourceId) return null;
  return reading.sourceType === 'INSTALLATION'
    ? `/installations/${reading.sourceId}`
    : `/meters/${reading.sourceId}`;
}

export default function PendingReviewsPage() {
  const [activeTab, setActiveTab] = useState('pending');

  // Pending Queue state + filters
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [totalPending, setTotalPending] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [searchInput, setSearchInput] = useState('');
  const [appliedSearch, setAppliedSearch] = useState('');
  const [sourceTypeFilter, setSourceTypeFilter] = useState('ALL');
  const [yearFilter, setYearFilter] = useState('');
  const [monthFilter, setMonthFilter] = useState('');

  // Live Community Insights snapshot state (refreshed after every decision)
  const [communitySummary, setCommunitySummary] = useState(null);
  const [summaryLoading, setSummaryLoading] = useState(true);

  // Coordinator Review History state
  const [historyItems, setHistoryItems] = useState([]);
  const [historyPage, setHistoryPage] = useState(0);
  const [historyTotalPages, setHistoryTotalPages] = useState(0);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [historyError, setHistoryError] = useState('');
  const [historyDecisionFilter, setHistoryDecisionFilter] = useState('');
  const [historySearchInput, setHistorySearchInput] = useState('');
  const [historyAppliedSearch, setHistoryAppliedSearch] = useState('');

  // Feedback alerts
  const [feedback, setFeedback] = useState(null);

  // Detail & Review Modal state
  const [selected, setSelected] = useState(null);
  const [selectedReviews, setSelectedReviews] = useState([]);
  const [detailLoading, setDetailLoading] = useState(false);
  const [decision, setDecision] = useState('APPROVED');
  const [reviewComment, setReviewComment] = useState('');
  const [commentTouched, setCommentTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadCommunitySummary = useCallback(async () => {
    setSummaryLoading(true);
    try {
      const data = await insightsService.getCommunity();
      setCommunitySummary(data);
    } catch {
      // Keep non-blocking so queue remains operable even if summary fails temporarily
    } finally {
      setSummaryLoading(false);
    }
  }, []);

  const loadPending = useCallback(
    async (targetPage = 0) => {
      setLoading(true);
      setError('');
      try {
        const params = { page: targetPage, size: 10 };
        if (appliedSearch) params.search = appliedSearch;
        if (sourceTypeFilter && sourceTypeFilter !== 'ALL') params.sourceType = sourceTypeFilter;
        if (yearFilter) params.year = Number(yearFilter);
        if (monthFilter) params.month = Number(monthFilter);

        const data = await readingService.listPending(params);
        setItems(data.content);
        setPage(data.page);
        setTotalPages(data.totalPages);
        setTotalPending(data.totalElements);
      } catch (err) {
        setError(extractApiError(err, 'Failed to load pending queue').message);
      } finally {
        setLoading(false);
      }
    },
    [appliedSearch, sourceTypeFilter, yearFilter, monthFilter]
  );

  const loadHistory = useCallback(
    async (targetPage = 0) => {
      setHistoryLoading(true);
      setHistoryError('');
      try {
        const params = { page: targetPage, size: 10 };
        if (historyDecisionFilter) params.decision = historyDecisionFilter;
        if (historyAppliedSearch) params.search = historyAppliedSearch;

        const data = await readingService.listCoordinatorReviews(params);
        setHistoryItems(data.content);
        setHistoryPage(data.page);
        setHistoryTotalPages(data.totalPages);
      } catch (err) {
        setHistoryError(extractApiError(err, 'Failed to load coordinator review history').message);
      } finally {
        setHistoryLoading(false);
      }
    },
    [historyDecisionFilter, historyAppliedSearch]
  );

  useEffect(() => {
    loadCommunitySummary();
  }, [loadCommunitySummary]);

  useEffect(() => {
    loadPending(0);
  }, [loadPending]);

  useEffect(() => {
    if (activeTab === 'history') {
      loadHistory(0);
    }
  }, [activeTab, loadHistory]);

  const openReadingModal = async (reading, initialDecision = 'APPROVED') => {
    setSelected(reading);
    setSelectedReviews([]);
    setDecision(initialDecision);
    setReviewComment('');
    setCommentTouched(false);
    setModalError('');
    setDetailLoading(true);

    try {
      const [freshReading, history] = await Promise.all([
        readingService.getById(reading.id),
        readingService.getReviewHistory(reading.id)
      ]);
      setSelected(freshReading);
      setSelectedReviews(history);
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to load complete reading details').message);
    } finally {
      setDetailLoading(false);
    }
  };

  const openHistoryReadingModal = async (readingId) => {
    setSelected({ id: readingId, status: null });
    setSelectedReviews([]);
    setModalError('');
    setDetailLoading(true);
    try {
      const [freshReading, history] = await Promise.all([
        readingService.getById(readingId),
        readingService.getReviewHistory(readingId)
      ]);
      setSelected(freshReading);
      setSelectedReviews(history);
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to load reading audit record').message);
    } finally {
      setDetailLoading(false);
    }
  };

  const closeModal = () => {
    if (submitting) return;
    setSelected(null);
    setSelectedReviews([]);
    setModalError('');
  };

  const handlePendingFilterSubmit = (e) => {
    e.preventDefault();
    setAppliedSearch(searchInput.trim());
  };

  const clearPendingFilters = () => {
    setSearchInput('');
    setAppliedSearch('');
    setSourceTypeFilter('ALL');
    setYearFilter('');
    setMonthFilter('');
  };

  const handleHistoryFilterSubmit = (e) => {
    e.preventDefault();
    setHistoryAppliedSearch(historySearchInput.trim());
  };

  const clearHistoryFilters = () => {
    setHistorySearchInput('');
    setHistoryAppliedSearch('');
    setHistoryDecisionFilter('');
  };

  const rejectionCommentMissing = decision === 'REJECTED' && !reviewComment.trim();

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    if (submitting || !selected) return;

    setCommentTouched(true);
    setModalError('');

    if (rejectionCommentMissing) {
      setModalError('A review comment is required when rejecting a reading so the member knows what to fix.');
      return;
    }

    setSubmitting(true);
    try {
      const reviewedReading = selected;
      await readingService.review(reviewedReading.id, {
        decision,
        reviewComment: reviewComment.trim() || null
      });

      setSelected(null);
      setSelectedReviews([]);

      const periodLabel = formatPeriod(reviewedReading.periodYear, reviewedReading.periodMonth);
      setFeedback({
        variant: decision === 'APPROVED' ? 'success' : 'warning',
        decision,
        text:
          decision === 'APPROVED'
            ? `Reading #${reviewedReading.id} (${reviewedReading.sourceName}, ${periodLabel}) approved. Submitter notified and official Community Insights totals refreshed.`
            : `Reading #${reviewedReading.id} (${reviewedReading.sourceName}, ${periodLabel}) rejected with feedback. Submitter notified so they can resubmit a correction.`
      });

      const targetPage = items.length === 1 && page > 0 ? page - 1 : page;
      await Promise.all([
        loadPending(targetPage),
        loadCommunitySummary(),
        activeTab === 'history' ? loadHistory(0) : Promise.resolve()
      ]);
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to submit review decision').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-start gap-2 mb-3">
        <div>
          <h1 className="h3 fw-bold mb-1">Coordinator Reading Review Center</h1>
          <p className="text-muted small mb-0">
            Inspect submitted generation and consumption readings. Only <strong>APPROVED</strong> records update official community totals.
          </p>
        </div>
        <div className="d-flex flex-wrap gap-2">
          <Button as={Link} to="/coordinator" variant="outline-secondary" size="sm">
            Coordinator Dashboard
          </Button>
          <Button as={Link} to="/insights" variant="outline-success" size="sm">
            View Community Insights
          </Button>
          <Button
            variant="outline-primary"
            size="sm"
            disabled={loading || historyLoading}
            onClick={() => {
              loadCommunitySummary();
              if (activeTab === 'pending') loadPending(page);
              else loadHistory(historyPage);
            }}
          >
            Refresh Data
          </Button>
        </div>
      </div>

      {/* Live Community Summary Strip (auto-refreshes after every approval/rejection) */}
      <Row className="g-3 mb-4">
        <Col sm={6} lg={3}>
          <StatCard
            title="Pending Queue"
            value={loading ? '...' : totalPending}
            subtitle="Awaiting coordinator review"
            accent="warning"
          />
        </Col>
        <Col sm={6} lg={3}>
          <StatCard
            title="Official Approved Generation"
            value={
              summaryLoading && !communitySummary
                ? '...'
                : `${formatNumber(communitySummary?.totalApprovedGenerationKwh)} kWh`
            }
            subtitle="Updated live on approval"
            accent="success"
          />
        </Col>
        <Col sm={6} lg={3}>
          <StatCard
            title="Official Approved Consumption"
            value={
              summaryLoading && !communitySummary
                ? '...'
                : `${formatNumber(communitySummary?.totalApprovedConsumptionKwh)} kWh`
            }
            subtitle={`${communitySummary?.approvedReadingsCount ?? 0} approved readings`}
            accent="primary"
          />
        </Col>
        <Col sm={6} lg={3}>
          <StatCard
            title="Est. Avoided Emissions"
            value={
              summaryLoading && !communitySummary
                ? '...'
                : `${formatNumber(communitySummary?.emissionEstimate?.estimatedAvoidedCo2Kg)} kg CO₂`
            }
            subtitle={`${communitySummary?.participatingInstallationsCount ?? 0} participating installations`}
            accent="info"
          />
        </Col>
      </Row>

      {feedback && (
        <Alert
          variant={feedback.variant}
          dismissible
          onClose={() => setFeedback(null)}
          className="d-flex flex-wrap justify-content-between align-items-center gap-2"
        >
          <span>{feedback.text}</span>
          {feedback.decision === 'APPROVED' && (
            <Button as={Link} to="/insights" size="sm" variant="outline-success">
              Inspect Community Insights &rarr;
            </Button>
          )}
        </Alert>
      )}

      <Nav variant="pills" className="mb-3 gap-2">
        <Nav.Item>
          <Nav.Link
            active={activeTab === 'pending'}
            onClick={() => setActiveTab('pending')}
            className="d-flex align-items-center gap-2"
          >
            <span>Pending Queue</span>
            <Badge bg={activeTab === 'pending' ? 'light' : 'warning'} text="dark">
              {totalPending}
            </Badge>
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link active={activeTab === 'history'} onClick={() => setActiveTab('history')}>
            Review History Audit Log
          </Nav.Link>
        </Nav.Item>
      </Nav>

      {activeTab === 'pending' ? (
        <>
          <Card className="shadow-sm border-0 mb-3">
            <Card.Body>
              <Form onSubmit={handlePendingFilterSubmit}>
                <Row className="g-2 align-items-end">
                  <Col md={4}>
                    <Form.Label className="small fw-semibold mb-1">Search Submitter, Source, or Notes</Form.Label>
                    <Form.Control
                      size="sm"
                      type="search"
                      placeholder="e.g. Aarav, Rooftop, meter..."
                      value={searchInput}
                      onChange={(e) => setSearchInput(e.target.value)}
                    />
                  </Col>
                  <Col sm={6} md={2}>
                    <Form.Label className="small fw-semibold mb-1">Source Type</Form.Label>
                    <Form.Select
                      size="sm"
                      value={sourceTypeFilter}
                      onChange={(e) => setSourceTypeFilter(e.target.value)}
                    >
                      <option value="ALL">All Sources</option>
                      <option value="INSTALLATION">Installations</option>
                      <option value="METER">Consumption Meters</option>
                    </Form.Select>
                  </Col>
                  <Col sm={6} md={2}>
                    <Form.Label className="small fw-semibold mb-1">Year</Form.Label>
                    <Form.Select
                      size="sm"
                      value={yearFilter}
                      onChange={(e) => setYearFilter(e.target.value)}
                    >
                      <option value="">All Years</option>
                      <option value="2025">2025</option>
                      <option value="2026">2026</option>
                      <option value="2027">2027</option>
                    </Form.Select>
                  </Col>
                  <Col sm={6} md={2}>
                    <Form.Label className="small fw-semibold mb-1">Month</Form.Label>
                    <Form.Select
                      size="sm"
                      value={monthFilter}
                      onChange={(e) => setMonthFilter(e.target.value)}
                    >
                      <option value="">All Months</option>
                      {MONTH_OPTIONS.map((m) => (
                        <option key={m.value} value={m.value}>
                          {m.label}
                        </option>
                      ))}
                    </Form.Select>
                  </Col>
                  <Col sm={6} md={2} className="d-flex gap-2">
                    <Button type="submit" size="sm" variant="primary" className="flex-grow-1">
                      Search
                    </Button>
                    <Button type="button" size="sm" variant="outline-secondary" onClick={clearPendingFilters}>
                      Reset
                    </Button>
                  </Col>
                </Row>
              </Form>
            </Card.Body>
          </Card>

          <ErrorAlert message={error} />

          {loading ? (
            <LoadingSpinner message="Loading pending submissions..." />
          ) : (
            <Card className="shadow-sm border-0">
              <Card.Body className="p-0">
                {items.length === 0 ? (
                  <div className="p-5 text-center text-muted">
                    <div className="fw-semibold mb-1">No pending readings match these filters</div>
                    <div className="small">
                      {appliedSearch || sourceTypeFilter !== 'ALL' || yearFilter || monthFilter
                        ? 'Try clearing filters or switch to the Review History Audit Log tab.'
                        : 'All submitted readings have been reviewed!'}
                    </div>
                  </div>
                ) : (
                  <Table responsive hover className="mb-0 align-middle small">
                    <thead className="table-light">
                      <tr>
                        <th>Reading</th>
                        <th>Submitted By</th>
                        <th>Source</th>
                        <th>Period</th>
                        <th className="text-end">Generation (kWh)</th>
                        <th className="text-end">Consumption (kWh)</th>
                        <th>Member Notes</th>
                        <th>Submitted At</th>
                        <th className="text-end">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.map((r) => {
                        const sourceLink = getSourceLink(r);
                        return (
                          <tr key={r.id}>
                            <td>
                              <div className="fw-semibold">#{r.id}</div>
                              {r.correctsReadingId && (
                                <Badge bg="info" text="dark" className="mt-1">
                                  Correction of #{r.correctsReadingId}
                                </Badge>
                              )}
                            </td>
                            <td>{r.submittedByName}</td>
                            <td>
                              {sourceLink ? (
                                <Link to={sourceLink} className="fw-semibold text-decoration-none">
                                  {r.sourceName}
                                </Link>
                              ) : (
                                <div className="fw-semibold">{r.sourceName}</div>
                              )}
                              <div>
                                <Badge bg={r.sourceType === 'INSTALLATION' ? 'success' : 'secondary'} className="mt-1">
                                  {r.sourceType}
                                </Badge>
                              </div>
                            </td>
                            <td>
                              <div className="fw-semibold">{formatPeriod(r.periodYear, r.periodMonth)}</div>
                              <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                                {r.periodStartDate} to {r.periodEndDate}
                              </div>
                            </td>
                            <td className="text-end fw-semibold text-success">
                              {formatNumber(r.generationKwh, 3)}
                            </td>
                            <td className="text-end">{formatNumber(r.consumptionKwh, 3)}</td>
                            <td style={{ maxWidth: '180px' }} className="text-truncate" title={r.notes || ''}>
                              {r.notes || <span className="text-muted">—</span>}
                            </td>
                            <td className="text-muted">{formatDateTime(r.createdAt)}</td>
                            <td className="text-end">
                              <div className="d-inline-flex gap-1">
                                <Button
                                  size="sm"
                                  variant="outline-secondary"
                                  disabled={submitting}
                                  onClick={() => openReadingModal(r, 'APPROVED')}
                                >
                                  Inspect
                                </Button>
                                <Button
                                  size="sm"
                                  variant="success"
                                  disabled={submitting}
                                  onClick={() => openReadingModal(r, 'APPROVED')}
                                >
                                  Approve
                                </Button>
                                <Button
                                  size="sm"
                                  variant="outline-danger"
                                  disabled={submitting}
                                  onClick={() => openReadingModal(r, 'REJECTED')}
                                >
                                  Reject
                                </Button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </Table>
                )}
              </Card.Body>
            </Card>
          )}

          <PaginationBar page={page} totalPages={totalPages} onPageChange={loadPending} />
        </>
      ) : (
        <>
          <Card className="shadow-sm border-0 mb-3">
            <Card.Body>
              <Form onSubmit={handleHistoryFilterSubmit}>
                <Row className="g-2 align-items-end">
                  <Col md={6}>
                    <Form.Label className="small fw-semibold mb-1">
                      Search History (Source, Submitter, Reviewer, or Comment)
                    </Form.Label>
                    <Form.Control
                      size="sm"
                      type="search"
                      placeholder="Search review records..."
                      value={historySearchInput}
                      onChange={(e) => setHistorySearchInput(e.target.value)}
                    />
                  </Col>
                  <Col sm={6} md={3}>
                    <Form.Label className="small fw-semibold mb-1">Decision</Form.Label>
                    <Form.Select
                      size="sm"
                      value={historyDecisionFilter}
                      onChange={(e) => setHistoryDecisionFilter(e.target.value)}
                    >
                      <option value="">All Decisions</option>
                      <option value="APPROVED">APPROVED</option>
                      <option value="REJECTED">REJECTED</option>
                    </Form.Select>
                  </Col>
                  <Col sm={6} md={3} className="d-flex gap-2">
                    <Button type="submit" size="sm" variant="primary" className="flex-grow-1">
                      Search
                    </Button>
                    <Button type="button" size="sm" variant="outline-secondary" onClick={clearHistoryFilters}>
                      Reset
                    </Button>
                  </Col>
                </Row>
              </Form>
            </Card.Body>
          </Card>

          <ErrorAlert message={historyError} />

          {historyLoading ? (
            <LoadingSpinner message="Loading coordinator review history..." />
          ) : (
            <Card className="shadow-sm border-0">
              <Card.Body className="p-0">
                {historyItems.length === 0 ? (
                  <div className="p-5 text-center text-muted">
                    No coordinator review decisions recorded for these filters yet.
                  </div>
                ) : (
                  <Table responsive hover className="mb-0 align-middle small">
                    <thead className="table-light">
                      <tr>
                        <th>Reviewed At</th>
                        <th>Decision</th>
                        <th>Reading</th>
                        <th>Source &amp; Period</th>
                        <th>Submitted By</th>
                        <th>Coordinator</th>
                        <th>Review Comment</th>
                        <th className="text-end">Details</th>
                      </tr>
                    </thead>
                    <tbody>
                      {historyItems.map((rev) => (
                        <tr key={rev.reviewId}>
                          <td className="text-muted">{formatDateTime(rev.reviewedAt)}</td>
                          <td>
                            <StatusBadge status={rev.decision} />
                          </td>
                          <td className="fw-semibold">#{rev.readingId}</td>
                          <td>
                            <div className="fw-semibold">{rev.sourceName}</div>
                            <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                              Period {rev.period}
                            </div>
                          </td>
                          <td>{rev.submittedByName}</td>
                          <td>{rev.reviewerName}</td>
                          <td style={{ maxWidth: '260px' }}>
                            {rev.reviewComment ? (
                              <span>{rev.reviewComment}</span>
                            ) : (
                              <span className="text-muted">No comment</span>
                            )}
                          </td>
                          <td className="text-end">
                            <Button
                              size="sm"
                              variant="outline-secondary"
                              onClick={() => openHistoryReadingModal(rev.readingId)}
                            >
                              Inspect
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

          <PaginationBar page={historyPage} totalPages={historyTotalPages} onPageChange={loadHistory} />
        </>
      )}

      {/* Reading Detail + Review Action Modal */}
      <Modal show={Boolean(selected)} onHide={closeModal} size="lg" centered>
        <Form onSubmit={handleSubmitReview} noValidate>
          <Modal.Header closeButton={!submitting}>
            <Modal.Title className="d-flex align-items-center gap-2">
              <span>Reading #{selected?.id} Details</span>
              {selected?.status && <StatusBadge status={selected.status} />}
            </Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {modalError && <ErrorAlert message={modalError} />}

            {detailLoading && !selected?.sourceName ? (
              <LoadingSpinner message="Loading full reading metadata..." />
            ) : (
              selected && (
                <>
                  <Card className="bg-light border-0 mb-3">
                    <Card.Body className="small">
                      <Row className="g-2">
                        <Col md={6}>
                          <div>
                            <strong>Submitted By:</strong> {selected.submittedByName}
                          </div>
                          <div>
                            <strong>Source:</strong>{' '}
                            {getSourceLink(selected) ? (
                              <Link to={getSourceLink(selected)} className="text-decoration-none fw-semibold">
                                {selected.sourceName}
                              </Link>
                            ) : (
                              selected.sourceName
                            )}{' '}
                            <Badge bg={selected.sourceType === 'INSTALLATION' ? 'success' : 'secondary'}>
                              {selected.sourceType}
                            </Badge>
                          </div>
                          <div>
                            <strong>Reporting Period:</strong>{' '}
                            {formatPeriod(selected.periodYear, selected.periodMonth)} ({selected.periodStartDate} to{' '}
                            {selected.periodEndDate})
                          </div>
                        </Col>
                        <Col md={6}>
                          <div>
                            <strong>Generation:</strong>{' '}
                            <span className="text-success fw-semibold">
                              {formatNumber(selected.generationKwh, 3)} kWh
                            </span>
                          </div>
                          <div>
                            <strong>Consumption:</strong>{' '}
                            <span className="fw-semibold">{formatNumber(selected.consumptionKwh, 3)} kWh</span>
                          </div>
                          <div>
                            <strong>Submitted At:</strong> {formatDateTime(selected.createdAt)}
                          </div>
                        </Col>
                      </Row>

                      {selected.correctsReadingId && (
                        <Alert variant="info" className="py-2 px-3 mt-2 mb-0 small">
                          This submission is a <strong>correction</strong> referencing rejected Reading #
                          {selected.correctsReadingId}.
                        </Alert>
                      )}

                      {selected.notes && (
                        <div className="mt-2 pt-2 border-top">
                          <strong>Submitter Notes:</strong> {selected.notes}
                        </div>
                      )}
                    </Card.Body>
                  </Card>

                  {/* Existing Audit Trail for this reading */}
                  <div className="mb-3">
                    <div className="small fw-semibold text-muted mb-1">
                      Reading Audit Trail {detailLoading ? '(Loading...)' : `(${selectedReviews.length})`}
                    </div>
                    {selectedReviews.length === 0 ? (
                      <div className="small text-muted border rounded p-2">
                        No prior coordinator review entries recorded for this reading yet.
                      </div>
                    ) : (
                      <ListGroup className="small">
                        {selectedReviews.map((rev) => (
                          <ListGroup.Item key={rev.id}>
                            <div className="d-flex justify-content-between align-items-center">
                              <div>
                                <StatusBadge status={rev.decision} />{' '}
                                <span className="fw-semibold ms-1">{rev.reviewerName}</span>
                              </div>
                              <span className="text-muted">{formatDateTime(rev.reviewedAt)}</span>
                            </div>
                            {rev.reviewComment && <div className="mt-1">{rev.reviewComment}</div>}
                          </ListGroup.Item>
                        ))}
                      </ListGroup>
                    )}
                  </div>

                  {/* Coordinator Decision Controls (only when PENDING) */}
                  {selected.status === 'PENDING' && (
                    <div className="border-top pt-3">
                      <Form.Group className="mb-3">
                        <Form.Label className="fw-semibold small">Coordinator Decision</Form.Label>
                        <div className="d-flex gap-2">
                          <Button
                            type="button"
                            size="sm"
                            variant={decision === 'APPROVED' ? 'success' : 'outline-success'}
                            disabled={submitting}
                            onClick={() => {
                              setDecision('APPROVED');
                              setModalError('');
                            }}
                          >
                            Approve Reading
                          </Button>
                          <Button
                            type="button"
                            size="sm"
                            variant={decision === 'REJECTED' ? 'danger' : 'outline-danger'}
                            disabled={submitting}
                            onClick={() => {
                              setDecision('REJECTED');
                              setModalError('');
                            }}
                          >
                            Reject Reading
                          </Button>
                        </div>
                      </Form.Group>

                      <Form.Group>
                        <Form.Label className="fw-semibold small">
                          Review Comment{' '}
                          {decision === 'REJECTED' ? (
                            <span className="text-danger">(Required for rejection)</span>
                          ) : (
                            <span className="text-muted">(Optional)</span>
                          )}
                        </Form.Label>
                        <Form.Control
                          as="textarea"
                          rows={3}
                          maxLength={1000}
                          disabled={submitting}
                          isInvalid={commentTouched && rejectionCommentMissing}
                          placeholder={
                            decision === 'REJECTED'
                              ? 'Explain why the reading is rejected so the member can submit a corrected reading...'
                              : 'Optional verification remark...'
                          }
                          value={reviewComment}
                          onChange={(e) => {
                            setReviewComment(e.target.value);
                            if (modalError) setModalError('');
                          }}
                        />
                        <Form.Control.Feedback type="invalid">
                          Please enter a coordinator comment explaining the rejection reason.
                        </Form.Control.Feedback>
                      </Form.Group>
                    </div>
                  )}
                </>
              )
            )}
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" disabled={submitting} onClick={closeModal}>
              Close
            </Button>
            {selected?.status === 'PENDING' && (
              <Button
                type="submit"
                variant={decision === 'APPROVED' ? 'success' : 'danger'}
                disabled={submitting}
              >
                {submitting ? (
                  <>
                    <Spinner animation="border" size="sm" className="me-2" />
                    Submitting...
                  </>
                ) : decision === 'APPROVED' ? (
                  'Confirm Approval'
                ) : (
                  'Confirm Rejection'
                )}
              </Button>
            )}
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
