import { Alert, Badge, Button, Card, Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { ShieldCheckIcon, SunIcon } from '../components/Icons';
import { useAuth } from '../hooks/useAuth';

export default function LoginPortalPage() {
  const { sessionExpiredMessage, clearSessionExpiredMessage } = useAuth();

  return (
    <Container className="py-5">
      <div className="text-center mb-4">
        <Badge bg="success" className="mb-2">
          Role-Based Portals
        </Badge>
        <h1 className="h2 fw-bold">Choose Your SunShare Sign-In Portal</h1>
        <p className="text-muted mx-auto" style={{ maxWidth: '580px' }}>
          Select the portal matching your account role. Each browser tab maintains an independent session.
        </p>
      </div>

      {sessionExpiredMessage && (
        <Row className="justify-content-center mb-3">
          <Col md={8}>
            <Alert variant="warning" dismissible onClose={clearSessionExpiredMessage}>
              {sessionExpiredMessage}
            </Alert>
          </Col>
        </Row>
      )}

      <Row className="justify-content-center g-4">
        <Col md={5}>
          <Card className="h-100 border-0 shadow-sm sunshare-card-hover">
            <Card.Body className="p-4 d-flex flex-column">
              <div className="sunshare-icon-badge bg-success bg-opacity-10 text-success mb-3">
                <SunIcon />
              </div>
              <h2 className="h4 fw-bold">Member &amp; Prosumer</h2>
              <p className="text-muted small flex-grow-1">
                Sign in to register solar installations or meters, submit monthly energy readings, view review history, and check notifications.
              </p>
              <div className="d-grid gap-2">
                <Button as={Link} to="/login/member" variant="success">
                  Member Sign In
                </Button>
                <Button as={Link} to="/register" variant="outline-success" size="sm">
                  New Member? Register
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>

        <Col md={5}>
          <Card className="h-100 border-0 shadow-sm sunshare-card-hover">
            <Card.Body className="p-4 d-flex flex-column">
              <div className="sunshare-icon-badge bg-primary bg-opacity-10 text-primary mb-3">
                <ShieldCheckIcon />
              </div>
              <h2 className="h4 fw-bold">Cooperative Coordinator</h2>
              <p className="text-muted small flex-grow-1">
                Sign in to review pending submissions, approve or reject readings, moderate community initiatives, and export CSV energy reports.
              </p>
              <div className="d-grid">
                <Button as={Link} to="/login/coordinator" variant="primary">
                  Coordinator Sign In
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
