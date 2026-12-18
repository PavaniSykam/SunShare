import { useCallback, useEffect, useState } from 'react';
import { Alert, Button, Card, Container, Form, Modal, Table } from 'react-bootstrap';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationBar from '../components/PaginationBar';
import StatusBadge from '../components/StatusBadge';
import { readingService } from '../services/readingService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime, formatNumber, formatPeriod } from '../utils/formatters';

export default function PendingReviewsPage() {
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const [selected, setSelected] = useState(null);
  const [decision, setDecision] = useState('APPROVED');
  const [reviewComment, setReviewComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [modalError, setModalError] = useState('');

  const loadPending = useCallback(async (targetPage = 0) => {
    setLoading(true);
    setError('');
    try {
      const data = await readingService.listPending({ page: targetPage, size: 10 });
      setItems(data.content);
      setPage(data.page);
      setTotalPages(data.totalPages);
    } catch (err) {
      setError(extractApiError(err, 'Failed to load pending queue').message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadPending(0);
  }, [loadPending]);

  const openReviewModal = (reading, defaultDecision) => {
    setSelected(reading);
    setDecision(defaultDecision);
    setReviewComment('');
    setModalError('');
  };

  const handleSubmitReview = async (e) => {
    e.preventDefault();
    setModalError('');

    if (decision === 'REJECTED' && !reviewComment.trim()) {
      setModalError('A review comment is required when rejecting a reading.');
      return;
    }

    setSubmitting(true);
    try {
      await readingService.review(selected.id, {
        decision,
        reviewComment: reviewComment.trim() || null
      });
      setFeedback(
        `Reading #${selected.id} (${selected.sourceName}, ${formatPeriod(
          selected.periodYear,
          selected.periodMonth
        )}) marked ${decision}. Submitter notified.`
      );
      setSelected(null);
      await loadPending(page);
    } catch (err) {
      setModalError(extractApiError(err, 'Failed to submit review').message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-4">
      <div className="mb-3">
        <h1 className="h3 fw-bold mb-0">Pending Reading Review Queue</h1>
        <p className="text-muted small mb-0">
          Approve verified readings to include them in official community insights, or reject with corrective feedback.
        </p>
      </div>

      {feedback && (
        <Alert variant="success" dismissible onClose={() => setFeedback('')}>
          {feedback}
        </Alert>
      )}
      <ErrorAlert message={error} />

      {loading ? (
        <LoadingSpinner message="Loading pending submissions..." />
      ) : (
        <Card className="shadow-sm border-0">
          <Card.Body className="p-0">
            {items.length === 0 ? (
              <div className="p-4 text-center text-muted">No pending readings in the queue.</div>
            ) : (
              <Table responsive hover className="mb-0 align-middle small">
                <thead className="table-light">
                  <tr>
                    <th>ID</th>
                    <th>Submitted By</th>
                    <th>Source</th>
                    <th>Period</th>
                    <th className="text-end">Gen (kWh)</th>
                    <th className="text-end">Cons (kWh)</th>
                    <th>Notes</th>
                    <th>Submitted At</th>
                    <th className="text-end">Decision</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((r) => (
                    <tr key={r.id}>
                      <td>#{r.id}</td>
                      <td>{r.submittedByName}</td>
                      <td>
                        <div className="fw-semibold">{r.sourceName}</div>
                        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                          {r.sourceType}
                        </div>
                      </td>
                      <td>{formatPeriod(r.periodYear, r.periodMonth)}</td>
                      <td className="text-end fw-semibold">{formatNumber(r.generationKwh, 3)}</td>
                      <td className="text-end">{formatNumber(r.consumptionKwh, 3)}</td>
                      <td>{r.notes || '-'}</td>
                      <td>{formatDateTime(r.createdAt)}</td>
                      <td className="text-end">
                        <div className="d-inline-flex gap-1">
                          <Button size="sm" variant="success" onClick={() => openReviewModal(r, 'APPROVED')}>
                            Approve
                          </Button>
                          <Button size="sm" variant="outline-danger" onClick={() => openReviewModal(r, 'REJECTED')}>
                            Reject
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

      <PaginationBar page={page} totalPages={totalPages} onPageChange={loadPending} />

      <Modal show={Boolean(selected)} onHide={() => setSelected(null)} centered>
        <Form onSubmit={handleSubmitReview}>
          <Modal.Header closeButton>
            <Modal.Title>Review Reading #{selected?.id}</Modal.Title>
          </Modal.Header>
          <Modal.Body>
            {modalError && <ErrorAlert message={modalError} />}
            {selected && (
              <div className="bg-light p-3 rounded small mb-3">
                <div>
                  <strong>Submitter:</strong> {selected.submittedByName}
                </div>
                <div>
                  <strong>Source:</strong> {selected.sourceName} ({selected.sourceType})
                </div>
                <div>
                  <strong>Period:</strong> {formatPeriod(selected.periodYear, selected.periodMonth)} (
                  {selected.periodStartDate} to {selected.periodEndDate})
                </div>
                <div>
                  <strong>Generation:</strong> {formatNumber(selected.generationKwh, 3)} kWh |{' '}
                  <strong>Consumption:</strong> {formatNumber(selected.consumptionKwh, 3)} kWh
                </div>
              </div>
            )}

            <Form.Group className="mb-3">
              <Form.Label>Decision</Form.Label>
              <div>
                <StatusBadge status={decision} />
              </div>
              <Form.Select className="mt-2" value={decision} onChange={(e) => setDecision(e.target.value)}>
                <option value="APPROVED">APPROVED</option>
                <option value="REJECTED">REJECTED</option>
              </Form.Select>
            </Form.Group>

            <Form.Group>
              <Form.Label>
                Review Comment {decision === 'REJECTED' ? '(Required)' : '(Optional)'}
              </Form.Label>
              <Form.Control
                as="textarea"
                rows={3}
                maxLength={1000}
                required={decision === 'REJECTED'}
                placeholder={
                  decision === 'REJECTED'
                    ? 'Explain why the reading is rejected so the member can correct and resubmit...'
                    : 'Optional verification note...'
                }
                value={reviewComment}
                onChange={(e) => setReviewComment(e.target.value)}
              />
            </Form.Group>
          </Modal.Body>
          <Modal.Footer>
            <Button variant="secondary" onClick={() => setSelected(null)}>
              Cancel
            </Button>
            <Button type="submit" variant={decision === 'APPROVED' ? 'success' : 'danger'} disabled={submitting}>
              {submitting ? 'Submitting...' : `Confirm ${decision}`}
            </Button>
          </Modal.Footer>
        </Form>
      </Modal>
    </Container>
  );
}
