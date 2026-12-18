import { useState } from 'react';
import { Button, Card, Col, Container, Form, Row } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import { useAuth } from '../hooks/useAuth';
import { extractApiError } from '../utils/errorUtils';

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    locality: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [errorState, setErrorState] = useState({ message: '', fieldErrors: {} });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorState({ message: '', fieldErrors: {} });

    if (form.password.length < 8) {
      setErrorState({
        message: 'Validation Failed',
        fieldErrors: { password: 'Password must be at least 8 characters long' }
      });
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName.trim(),
        email: form.email.trim(),
        password: form.password,
        locality: form.locality.trim() || null
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrorState(extractApiError(err, 'Registration failed'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <Container className="py-5">
      <Row className="justify-content-center">
        <Col md={7} lg={5}>
          <Card className="shadow-sm border-0">
            <Card.Body className="p-4">
              <h2 className="h4 fw-bold text-success mb-1">Join SunShare Community</h2>
              <p className="text-muted small mb-4">
                Register as a community member. You become a Prosumer automatically once you register a solar or renewable installation.
              </p>

              <ErrorAlert
                message={errorState.message}
                fieldErrors={errorState.fieldErrors}
                onClose={() => setErrorState({ message: '', fieldErrors: {} })}
              />

              <Form onSubmit={handleSubmit}>
                <Form.Group className="mb-3" controlId="regFullName">
                  <Form.Label>Full Name</Form.Label>
                  <Form.Control
                    name="fullName"
                    required
                    maxLength={100}
                    placeholder="Aarav Sharma"
                    value={form.fullName}
                    onChange={handleChange}
                    isInvalid={Boolean(errorState.fieldErrors.fullName)}
                  />
                </Form.Group>

                <Form.Group className="mb-3" controlId="regEmail">
                  <Form.Label>Email</Form.Label>
                  <Form.Control
                    name="email"
                    type="email"
                    required
                    placeholder="aarav@example.com"
                    value={form.email}
                    onChange={handleChange}
                    isInvalid={Boolean(errorState.fieldErrors.email)}
                  />
                </Form.Group>

                <Form.Group className="mb-3" controlId="regPassword">
                  <Form.Label>Password (min. 8 characters)</Form.Label>
                  <Form.Control
                    name="password"
                    type="password"
                    required
                    minLength={8}
                    maxLength={72}
                    placeholder="Choose a strong password"
                    value={form.password}
                    onChange={handleChange}
                    isInvalid={Boolean(errorState.fieldErrors.password)}
                  />
                </Form.Group>

                <Form.Group className="mb-4" controlId="regLocality">
                  <Form.Label>Neighborhood / Locality (optional)</Form.Label>
                  <Form.Control
                    name="locality"
                    maxLength={100}
                    placeholder="e.g. Green Park Block B"
                    value={form.locality}
                    onChange={handleChange}
                  />
                </Form.Group>

                <Button type="submit" variant="success" className="w-100" disabled={submitting}>
                  {submitting ? 'Creating account...' : 'Create Account'}
                </Button>
              </Form>

              <div className="text-center small mt-3">
                Already have an account? <Link to="/login">Sign in</Link>
              </div>
            </Card.Body>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
