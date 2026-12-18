import { useState } from 'react';
import { Alert, Button, Card, Col, Container, Form, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import { useAuth } from '../hooks/useAuth';
import { extractApiError } from '../utils/errorUtils';

export default function LoginPage() {
  const { login, sessionExpiredMessage, clearSessionExpiredMessage } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [errorState, setErrorState] = useState({ message: '', fieldErrors: {} });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorState({ message: '', fieldErrors: {} });
    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password });
      navigate(loggedInUser.role === 'COORDINATOR' ? '/coordinator' : '/dashboard', { replace: true });
    } catch (err) {
      setErrorState(extractApiError(err, 'Invalid email or password'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={6} lg={5}>
          <Card className="shadow-sm border-0">
            <Card.Body className="p-4">
              <h2 className="h4 fw-bold text-success mb-1">Welcome back to SunShare</h2>
              <p className="text-muted small mb-4">
                Sign in to manage installations, submit readings, or review community energy data.
              </p>

              {sessionExpiredMessage && (
                <Alert variant="warning" dismissible onClose={clearSessionExpiredMessage}>
                  {sessionExpiredMessage}
                </Alert>
              )}

              <ErrorAlert
                message={errorState.message}
                fieldErrors={errorState.fieldErrors}
                onClose={() => setErrorState({ message: '', fieldErrors: {} })}
              />

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3" controlId="loginEmail">
                  <Form.Label>Email address</Form.Label>
                  <Form.Control
                    type="email"
                    required
                    placeholder="you@example.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    isInvalid={Boolean(errorState.fieldErrors.email)}
                  />
                </Form.Group>

                <Form.Group className="mb-4" controlId="loginPassword">
                  <Form.Label>Password</Form.Label>
                  <Form.Control
                    type="password"
                    required
                    placeholder="Enter your password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    isInvalid={Boolean(errorState.fieldErrors.password)}
                  />
                </Form.Group>

                <Button type="submit" variant="success" className="w-100" disabled={submitting}>
                  {submitting ? 'Signing in...' : 'Sign In'}
                </Button>
              </Form>

              <div className="text-center small mt-3">
                New to SunShare? <Link to="/register">Create a member account</Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
