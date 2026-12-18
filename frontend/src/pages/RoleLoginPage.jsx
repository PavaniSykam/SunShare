import { useState } from 'react';
import { Alert, Badge, Button, Card, Col, Container, Form, InputGroup, Row, Spinner } from 'react-bootstrap';
import { Link, useNavigate } from 'react-router-dom';
import ErrorAlert from '../components/ErrorAlert';
import { EyeIcon, ShieldCheckIcon, SunIcon } from '../components/Icons';
import { useAuth } from '../hooks/useAuth';
import { extractApiError } from '../utils/errorUtils';

const PORTAL_CONFIG = {
  member: {
    expectedRole: 'MEMBER',
    badge: 'Member & Prosumer Portal',
    heading: 'Member & Prosumer Sign In',
    subtitle: 'Access your renewable installations, household meters, monthly readings, and community insights.',
    panelClass: 'sunshare-auth-panel-member',
    buttonVariant: 'success',
    alternateLink: '/login/coordinator',
    alternateLabel: 'Are you a Coordinator? Use Coordinator Sign In',
    highlights: [
      'Register rooftop solar, small-wind, or biogas installations (Prosumer mode)',
      'Register household meters and submit monthly kWh readings',
      'Track verification status, review comments, and notifications',
      'Explore community energy trends and initiative posts'
    ]
  },
  coordinator: {
    expectedRole: 'COORDINATOR',
    badge: 'Coordinator Verification Portal',
    heading: 'Cooperative Coordinator Sign In',
    subtitle: 'Review pending energy submissions, moderate community posts, and export verified reports.',
    panelClass: 'sunshare-auth-panel-coordinator',
    buttonVariant: 'primary',
    alternateLink: '/login/member',
    alternateLabel: 'Are you a Member or Prosumer? Use Member Sign In',
    highlights: [
      'Approve or reject pending monthly reading submissions with audit logs',
      'Ensure only verified APPROVED readings enter official community statistics',
      'Moderate community initiative posts and configure CO2 emission factors',
      'Generate monthly energy reports and download CSV exports'
    ]
  }
};

export default function RoleLoginPage({ portal = 'member' }) {
  const cfg = PORTAL_CONFIG[portal] || PORTAL_CONFIG.member;
  const { login, sessionExpiredMessage, clearSessionExpiredMessage } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [portalMismatchRole, setPortalMismatchRole] = useState(null);
  const [errorState, setErrorState] = useState({ message: '', fieldErrors: {} });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setErrorState({ message: '', fieldErrors: {} });
    setPortalMismatchRole(null);

    const fieldErrors = {};
    if (!email.trim()) fieldErrors.email = 'Email address is required.';
    if (!password) fieldErrors.password = 'Password is required.';
    if (Object.keys(fieldErrors).length > 0) {
      setErrorState({ message: 'Please enter your email and password.', fieldErrors });
      return;
    }

    setSubmitting(true);
    try {
      const loggedInUser = await login({ email: email.trim(), password }, cfg.expectedRole);
      navigate(loggedInUser.role === 'COORDINATOR' ? '/coordinator' : '/dashboard', { replace: true });
    } catch (err) {
      if (err?.isPortalMismatch) {
        setPortalMismatchRole(err.actualRole);
        setErrorState({ message: err.message, fieldErrors: {} });
      } else {
        setErrorState(extractApiError(err, 'Invalid email or password'));
      }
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
              {/* Branding Panel */}
              <Col md={5} className={`${cfg.panelClass} p-4 p-lg-5 d-flex flex-column justify-content-between`}>
                <div>
                  <div className="d-flex align-items-center gap-2 mb-3">
                    {portal === 'coordinator' ? <ShieldCheckIcon size={26} /> : <SunIcon size={26} />}
                    <span className="fw-bold fs-5">SunShare</span>
                  </div>
                  <Badge bg="light" text="dark" className="mb-3">
                    {cfg.badge}
                  </Badge>
                  <h2 className="h4 fw-bold mb-2">
                    {portal === 'coordinator'
                      ? 'Keep Community Data Verified'
                      : 'Track Local Clean Energy'}
                  </h2>
                  <p className="small opacity-75 mb-4">{cfg.subtitle}</p>

                  <ul className="small ps-3 mb-0 d-flex flex-column gap-2 opacity-90">
                    {cfg.highlights.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-4 pt-3 border-top border-light border-opacity-25 small">
                  <Link to={cfg.alternateLink} className="text-warning text-decoration-none fw-semibold">
                    {cfg.alternateLabel} &rarr;
                  </Link>
                </div>
              </Col>

              {/* Login Form Column */}
              <Col md={7} className="bg-white p-4 p-lg-5">
                <div className="mb-4">
                  <h1 className="h3 fw-bold mb-1">{cfg.heading}</h1>
                  <p className="text-muted small mb-0">
                    Sessions are isolated per browser tab so Member and Coordinator portals can be tested side-by-side.
                  </p>
                </div>

                {sessionExpiredMessage && (
                  <Alert variant="warning" dismissible onClose={clearSessionExpiredMessage}>
                    {sessionExpiredMessage}
                  </Alert>
                )}

                <ErrorAlert
                  message={errorState.message}
                  fieldErrors={errorState.fieldErrors}
                  onClose={() => {
                    setErrorState({ message: '', fieldErrors: {} });
                    setPortalMismatchRole(null);
                  }}
                />

                {portalMismatchRole && (
                  <div className="mb-3 small">
                    <Link
                      to={portalMismatchRole === 'COORDINATOR' ? '/login/coordinator' : '/login/member'}
                      className="fw-semibold"
                    >
                      Go to {portalMismatchRole === 'COORDINATOR' ? 'Coordinator Sign In' : 'Member Sign In'} &rarr;
                    </Link>
                  </div>
                )}

                <Form noValidate onSubmit={handleSubmit}>
                  <Form.Group className="mb-3" controlId={`loginEmail-${portal}`}>
                    <Form.Label>Email address</Form.Label>
                    <Form.Control
                      type="email"
                      required
                      placeholder={portal === 'coordinator' ? 'coordinator@sunshare.org' : 'you@example.com'}
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      isInvalid={Boolean(errorState.fieldErrors.email)}
                    />
                    {errorState.fieldErrors.email && (
                      <Form.Control.Feedback type="invalid">{errorState.fieldErrors.email}</Form.Control.Feedback>
                    )}
                  </Form.Group>

                  <Form.Group className="mb-4" controlId={`loginPassword-${portal}`}>
                    <Form.Label>Password</Form.Label>
                    <InputGroup hasValidation>
                      <Form.Control
                        type={showPassword ? 'text' : 'password'}
                        required
                        placeholder="Enter your password"
                        value={password}
                        onChange={(e) => setPassword(e.target.value)}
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

                  <Button
                    type="submit"
                    variant={cfg.buttonVariant}
                    size="lg"
                    className="w-100 d-flex align-items-center justify-content-center gap-2"
                    disabled={submitting}
                  >
                    {submitting && <Spinner animation="border" size="sm" role="status" aria-hidden="true" />}
                    <span>{submitting ? 'Signing in...' : 'Sign In'}</span>
                  </Button>
                </Form>

                <div className="d-flex flex-wrap justify-content-between align-items-center small mt-4 pt-3 border-top gap-2">
                  {portal === 'member' ? (
                    <span>
                      New to SunShare? <Link to="/register">Create a member account</Link>
                    </span>
                  ) : (
                    <span className="text-muted">Coordinator accounts are provisioned by cooperative setup.</span>
                  )}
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
