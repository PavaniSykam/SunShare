import { Button, Card, Col, Container, Row } from 'react-bootstrap';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function NotFoundPage() {
  const { isAuthenticated, isCoordinator } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const homeTarget = isAuthenticated ? (isCoordinator ? '/coordinator' : '/dashboard') : '/';
  const homeLabel = isAuthenticated
    ? isCoordinator
      ? 'Return to Coordinator Control Center'
      : 'Return to Member Dashboard'
    : 'Return to Home Page';

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={8} lg={6}>
          <Card className="border-0 shadow-sm text-center p-4">
            <Card.Body>
              <div className="display-4 fw-bold text-success mb-2">404</div>
              <h1 className="h4 fw-bold mb-2">Page Not Found</h1>
              <p className="text-muted small mb-4">
                The route <code>{location.pathname}</code> does not exist or may have moved.
              </p>
              <div className="d-flex flex-wrap justify-content-center gap-2">
                <Button variant="outline-secondary" size="sm" onClick={() => navigate(-1)}>
                  &larr; Go Back
                </Button>
                <Button as={Link} to={homeTarget} variant="success" size="sm">
                  {homeLabel}
                </Button>
                {!isAuthenticated && (
                  <Button as={Link} to="/login" variant="outline-primary" size="sm">
                    Sign In Portals
                  </Button>
                )}
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
