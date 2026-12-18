import { useCallback, useEffect, useState } from 'react';
import { Alert, Badge, Button, Card, Container, ListGroup, Nav, Spinner } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import LoadingSpinner from '../components/LoadingSpinner';
import PaginationBar from '../components/PaginationBar';
import { useAuth } from '../hooks/useAuth';
import { notificationService } from '../services/notificationService';
import { extractApiError } from '../utils/errorUtils';
import { formatDateTime } from '../utils/formatters';

export default function NotificationsPage() {
  const { isCoordinator, unreadNotifications, refreshUnreadCount } = useAuth();
  const [filterMode, setFilterMode] = useState('all'); // 'all' | 'unread'
  const [items, setItems] = useState([]);
  const [page, setPage] = useState(0);
  const [totalPages, setTotalPages] = useState(0);
  const [loading, setLoading] = useState(true);
  const [markingId, setMarkingId] = useState(null);
  const [markingAll, setMarkingAll] = useState(false);
  const [error, setError] = useState('');
  const [feedback, setFeedback] = useState('');

  const loadNotifications = useCallback(
    async (targetPage = 0) => {
      setLoading(true);
      setError('');
      try {
        const data = await notificationService.list({
          unreadOnly: filterMode === 'unread',
          page: targetPage,
          size: 10
        });
        setItems(data.content);
        setPage(data.page);
        setTotalPages(data.totalPages);
        await refreshUnreadCount();
      } catch (err) {
        setError(extractApiError(err, 'Failed to load notifications').message);
      } finally {
        setLoading(false);
      }
    },
    [filterMode, refreshUnreadCount]
  );

  useEffect(() => {
    loadNotifications(0);
  }, [loadNotifications]);

  const handleMarkRead = async (id) => {
    if (markingId !== null || markingAll) return;
    setMarkingId(id);
    setError('');
    try {
      await notificationService.markAsRead(id);
      if (filterMode === 'unread') {
        const nextPage = items.length === 1 && page > 0 ? page - 1 : page;
        await loadNotifications(nextPage);
      } else {
        setItems((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
        await refreshUnreadCount();
      }
    } catch (err) {
      setError(extractApiError(err, 'Failed to mark notification as read').message);
    } finally {
      setMarkingId(null);
    }
  };

  const handleMarkAllRead = async () => {
    if (markingAll || unreadNotifications === 0) return;
    setMarkingAll(true);
    setError('');
    try {
      await notificationService.markAllAsRead();
      setFeedback('All notifications marked as read.');
      await loadNotifications(0);
    } catch (err) {
      setError(extractApiError(err, 'Failed to mark all notifications as read').message);
    } finally {
      setMarkingAll(false);
    }
  };

  return (
    <Container className="py-4">
      <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-3">
        <div>
          <div className="d-flex align-items-center gap-2">
            <h1 className="h3 fw-bold mb-0">Notifications</h1>
            <Badge bg={unreadNotifications > 0 ? 'warning' : 'secondary'} text={unreadNotifications > 0 ? 'dark' : undefined}>
              {unreadNotifications} unread
            </Badge>
          </div>
          <p className="text-muted small mb-0">
            Updates from coordinator reading approvals, rejections, and review feedback.
          </p>
        </div>
        <Button
          size="sm"
          variant="outline-success"
          disabled={unreadNotifications === 0 || markingAll}
          onClick={handleMarkAllRead}
        >
          {markingAll ? (
            <>
              <Spinner animation="border" size="sm" className="me-1" />
              Marking all...
            </>
          ) : (
            'Mark All as Read'
          )}
        </Button>
      </div>

      {feedback && (
        <Alert variant="success" dismissible onClose={() => setFeedback('')}>
          {feedback}
        </Alert>
      )}
      <ErrorAlert message={error} />

      <Nav variant="pills" className="mb-3 gap-2">
        <Nav.Item>
          <Nav.Link active={filterMode === 'all'} onClick={() => setFilterMode('all')}>
            All Notifications
          </Nav.Link>
        </Nav.Item>
        <Nav.Item>
          <Nav.Link
            active={filterMode === 'unread'}
            onClick={() => setFilterMode('unread')}
            className="d-flex align-items-center gap-2"
          >
            <span>Unread Only</span>
            {unreadNotifications > 0 && (
              <Badge bg={filterMode === 'unread' ? 'light' : 'warning'} text="dark">
                {unreadNotifications}
              </Badge>
            )}
          </Nav.Link>
        </Nav.Item>
      </Nav>

      {loading ? (
        <LoadingSpinner message="Loading notifications..." />
      ) : (
        <Card className="shadow-sm border-0">
          <ListGroup variant="flush">
            {items.length === 0 ? (
              <ListGroup.Item className="text-center text-muted py-5">
                <div className="fw-semibold text-dark mb-1">
                  {filterMode === 'unread' ? 'No unread notifications' : 'No notifications yet'}
                </div>
                <div className="small">
                  {filterMode === 'unread'
                    ? 'You are all caught up on reading review updates.'
                    : 'Notifications appear here automatically whenever a coordinator approves or rejects a reading.'}
                </div>
              </ListGroup.Item>
            ) : (
              items.map((n) => (
                <ListGroup.Item
                  key={n.id}
                  className={`d-flex flex-wrap justify-content-between align-items-start gap-3 ${
                    n.read ? 'bg-white' : 'bg-light border-start border-4 border-warning'
                  }`}
                >
                  <div>
                    <div className="d-flex flex-wrap align-items-center gap-2">
                      <span className={n.read ? 'fw-semibold' : 'fw-bold'}>{n.title}</span>
                      <Badge bg={n.read ? 'secondary' : 'warning'} text={n.read ? undefined : 'dark'}>
                        {n.read ? 'READ' : 'UNREAD'}
                      </Badge>
                    </div>
                    <div className="small mt-1">{n.message}</div>
                    <div className="text-muted mt-1 small" style={{ fontSize: '0.78rem' }}>
                      {formatDateTime(n.createdAt)}
                      {n.relatedReadingId ? (
                        <>
                          {' '}
                          •{' '}
                          <Link
                            to={isCoordinator ? '/coordinator/reviews' : '/readings'}
                            className="text-decoration-none fw-semibold"
                          >
                            Reading #{n.relatedReadingId}
                          </Link>
                        </>
                      ) : null}
                    </div>
                  </div>
                  {!n.read && (
                    <Button
                      size="sm"
                      variant="outline-success"
                      disabled={markingId === n.id || markingAll}
                      onClick={() => handleMarkRead(n.id)}
                    >
                      {markingId === n.id ? 'Saving...' : 'Mark as Read'}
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
