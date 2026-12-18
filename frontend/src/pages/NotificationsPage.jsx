import { useCallback, useEffect, useState } from 'react';
import { Button, Card, Container, ListGroup } from 'react-bootstrap';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationBar from '../components/PaginationBar';
import StatusBadge from '../components/StatusBadge';
import { useAuth } from '../hooks/useAuth';
import { notificationService } from '../services/notificationService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime } from '../utils/formatters';

export default function NotificationsPage() {
  const { refreshUnreadCount } = useAuth();
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadNotifications = useCallback(async (targetPage = 0) => {
    setLoading(true);
    setError('');
    try {
      const data = await notificationService.list({ page: targetPage, size: 10 });
      setItems(data.content);
      setPage(data.page);
      setTotalPages(data.totalPages);
      await refreshUnreadCount();
    } catch (err) {
      setError(extractApiError(err, 'Failed to load notifications').message);
    } finally {
      setLoading(false);
    }
  }, [refreshUnreadCount]);

  useEffect(() => {
    loadNotifications(0);
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    try {
      await notificationService.markAsRead(id);
      setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
      await refreshUnreadCount();
    } catch (err) {
      setError(extractApiError(err, 'Failed to mark notification as read').message);
    }
  };

  return (
    <Container className="py-4">
      <div className="mb-3">
        <h1 className="h3 fw-bold mb-0">Notifications</h1>
        <p className="text-muted small mb-0">Updates from coordinator reading approvals and rejections.</p>
      </div>

      <ErrorAlert message={error} />

      {loading ? (
        <LoadingSpinner message="Loading notifications..." />
      ) : (
        <Card className="shadow-sm border-0">
          <ListGroup variant="flush">
            {items.length === 0 ? (
              <ListGroup.Item className="text-center text-muted py-5">No notifications yet.</ListGroup.Item>
            ) : (
              items.map((n) => (
                <ListGroup.Item
                  key={n.id}
                  className={`d-flex flex-wrap justify-content-between align-items-start gap-2 ${
                    n.read ? 'bg-white' : 'bg-light'
                  }`}
                >
                  <div>
                    <div className="d-flex align-items-center gap-2">
                      <span className={n.read ? 'fw-semibold' : 'fw-bold'}>{n.title}</span>
                      {!n.read && <StatusBadge status="PENDING" />}
                    </div>
                    <div className="small mt-1">{n.message}</div>
                    <div className="text-muted mt-1" style={{ fontSize: '0.75rem' }}>
                      {formatDateTime(n.createdAt)}
                      {n.relatedReadingId ? ` • Reading #${n.relatedReadingId}` : ''}
                    </div>
                  </div>
                  {!n.read && (
                    <Button size="sm" variant="outline-success" onClick={() => handleMarkRead(n.id)}>
                      Mark as Read
                    </Button>
                  )}
                </ListGroup.Item>
              ))
            )}
          </ListGroup>
        </Card>
      )}

      <PaginationBar page={page} totalPages={totalPages} onPageChange={loadNotifications} />
    </Container>
  );
}
