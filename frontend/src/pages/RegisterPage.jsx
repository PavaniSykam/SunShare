import { useState } from 'react';
import { Badge, Button, Card, Col, Container, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import { EyeIcon, SunIcon } from '../components/Icons';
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
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorState, setErrorState] = useState({ message: '', fieldErrors: {} });

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorState({ message: '', fieldErrors: {} });

    const fieldErrors = {};
    if (!form.fullName.trim()) fieldErrors.fullName = 'Full name is required.';
    if (!form.email.trim()) fieldErrors.email = 'Email address is required.';
    if (form.password.length < 8) fieldErrors.password = 'Password must be at least 8 characters long.';
    if (Object.keys(fieldErrors).length > 0) {
      setErrorState({ message: 'Please fix the highlighted fields.', fieldErrors });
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
        <Col lg={10} xl={9}>
          <Card className="border-0 shadow-sm overflow-hidden">
            <Row className="g-0">
              <Col md={5} className="sunshare-auth-panel-member p-4 p-lg-5 d-flex flex-column justify-content-between">
                <div>
                  <div className="d-flex align-items-center gap-2 mb-3">
                    <SunIcon size={26} />
                    <span className="fw-bold fs-5">SunShare</span>
                  </div>
                  <Badge bg="warning" text="dark" className="mb-3">
                    Member Registration
                  </Badge>
                  <h2 className="h4 fw-bold mb-2">Join Your Clean-Energy Cooperative</h2>
                  <p className="small opacity-75 mb-4">
                    Public registration creates a standard <strong>MEMBER</strong> account. Registering a solar or renewable installation upgrades your profile display to <strong>PROSUMER</strong>.
                  </p>
                  <ul className="small ps-3 mb-0 d-flex flex-column gap-2 opacity-90">
                    <li>Password hashed securely with BCrypt on the backend</li>
                    <li>Track monthly generation and household consumption</li>
                    <li>Receive instant notifications when readings are reviewed</li>
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-top border-light border-opacity-25 small">
                  <Link to="/login/member" className="text-warning text-decoration-none fw-semibold">
                    Already registered? Member Sign In &rarr;
                  </Link>
                </div>
              </Col>

              <Col md={7} className="bg-white p-4 p-lg-5">
                <h1 className="h3 fw-bold mb-1">Create a Member Account</h1>
                <p className="text-muted small mb-4">
                  Enter your details below to join SunShare.
                </p>

                <ErrorAlert
                  message={errorState.message}
                  fieldErrors={errorState.fieldErrors}
                  onClose={() => setErrorState({ message: '', fieldErrors: {} })}
                />

                <Form noValidate onSubmit={handleSubmit}>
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
                    {errorState.fieldErrors.fullName && (
                      <Form.Control.Feedback type="invalid">{errorState.fieldErrors.fullName}</Form.Control.Feedback>
                    )}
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
                    {errorState.fieldErrors.email && (
                      <Form.Control.Feedback type="invalid">{errorState.fieldErrors.email}</Form.Control.Feedback>
                    )}
                  </Form.Group>

                  <Form.Group className="mb-3" controlId="regPassword">
                    <Form.Label>Password (min. 8 characters)</Form.Label>
                    <InputGroup hasValidation>
                      <Form.Control
                        name="password"
                        type={showPassword ? 'text' : 'password'}
                        required
                        minLength={8}
                        maxLength={72}
                        placeholder="Choose a strong password"
                        value={form.password}
                        onChange={handleChange}
                        isInvalid={Boolean(errorState.fieldErrors.password)}
                      />
                      <Button
                        type="button"
                        variant="outline-secondary"
                        aria-label={showPassword ? 'Hide password' : 'Show password'}
                        onClick={() => setShowPassword((prev) => !prev)}
                      >
                        <EyeIcon off={showPassword} />
                      </Button>
                      {errorState.fieldErrors.password && (
                        <Form.Control.Feedback type="invalid">
                          {errorState.fieldErrors.password}
                        </Form.Control.Feedback>
                      )}
                    </InputGroup>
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

                  <Button
                    type="submit"
                    variant="success"
                    size="lg"
                    className="w-100 d-flex align-items-center justify-content-center gap-2"
                    disabled={submitting}
                  >
                    {submitting && <Spinner animation="border" size="sm" role="status" aria-hidden="true" />}
                    <span>{submitting ? 'Creating account...' : 'Create Account'}</span>
                  </Button>
                </Form>

                <div className="d-flex justify-content-between small mt-4 pt-3 border-top">
                  <span>
                    Have an account? <Link to="/login/member">Member Sign In</Link>
                  </span>
                  <Link to="/" className="text-decoration-none text-muted">
                    &larr; Back to Home
                  </Link>
                </div>
              </Col>
            </Row>
          </Card>
        </Col>
      </Row>
    </Container>
  );
}
