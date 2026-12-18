import { Alert, Badge, Button, Card, Col, Container, Row } from 'react-bootstrap';
import { Link } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';
import {
  ChartBarIcon,
  ClockIcon,
  LeafIcon,
  ShieldCheckIcon,
  SolarHeroIllustration,
  SunIcon,
  UsersIcon
} from '../components/Icons';

const SAMPLE_TRENDS = [
  { month: 'Aug (Sample)', gen: 1840, cons: 1420 },
  { month: 'Sep (Sample)', gen: 2120, cons: 1510 },
  { month: 'Oct (Sample)', gen: 2490, cons: 1680 }
];

export default function LandingPage() {
  const { isAuthenticated, isCoordinator } = useAuth();
  const dashboardPath = isCoordinator ? '/coordinator' : '/dashboard';

  return (
    <div>
      {/* Hero Section */}
      <section className="sunshare-hero py-5">
        <Container className="py-lg-4 position-relative" style={{ zIndex: 1 }}>
          <Row className="align-items-center g-5">
            <Col lg={6}>
              <Badge bg="warning" text="dark" className="mb-3 px-3 py-2 fw-semibold">
                TechForChange 2026 • Community Clean-Energy Visibility
              </Badge>
              <h1 className="display-5 fw-bold mb-3">
                Share Energy. Build a Greener Community.
              </h1>
              <p className="lead text-light opacity-75 mb-4">
                SunShare makes local clean-energy generation and neighborhood consumption transparent.
                Prosumers and residents log monthly readings, cooperative coordinators verify submissions,
                and communities discover verified renewable trends and daytime solar opportunities.
              </p>
              <div className="d-flex flex-wrap gap-3">
                {isAuthenticated ? (
                  <Button as={Link} to={dashboardPath} variant="warning" size="lg" className="fw-semibold px-4">
                    Go to My Dashboard
                  </Button>
                ) : (
                  <>
                    <Button as={Link} to="/register" variant="warning" size="lg" className="fw-semibold px-4">
                      Get Started
                    </Button>
                    <Button as={Link} to="/login/member" variant="outline-light" size="lg" className="px-4">
                      Member Sign In
                    </Button>
                    <Button as={Link} to="/login/coordinator" variant="outline-info" size="lg" className="px-4">
                      Coordinator Sign In
                    </Button>
                  </>
                )}
              </div>
              <div className="mt-4 small text-light opacity-75">
                Educational prototype • Transparent verification • No physical grid dispatch or financial trading
              </div>
            </Col>
            <Col lg={6}>
              <SolarHeroIllustration />
            </Col>
          </Row>
        </Container>
      </section>

      {/* Three User Roles Section */}
      <section className="py-5 bg-white border-bottom">
        <Container>
          <div className="text-center mb-5">
            <Badge bg="success" className="mb-2">
              Community Roles
            </Badge>
            <h2 className="fw-bold">Built for Every Neighborhood Participant</h2>
            <p className="text-muted mx-auto" style={{ maxWidth: '640px' }}>
              SunShare separates everyday community participation from cooperative verification so official statistics remain accurate and auditable.
            </p>
          </div>
          <Row className="g-4">
            <Col md={4}>
              <Card className="h-100 border-0 shadow-sm sunshare-card-hover">
                <Card.Body className="p-4">
                  <div className="sunshare-icon-badge bg-primary bg-opacity-10 text-primary mb-3">
                    <UsersIcon />
                  </div>
                  <Badge bg="secondary" className="mb-2">
                    Account Role: MEMBER
                  </Badge>
                  <h3 className="h5 fw-bold">Community Member</h3>
                  <p className="text-muted small mb-0">
                    Registers household electricity meters, submits monthly consumption readings, follows local clean-energy trends, and joins group energy-saving initiatives.
                  </p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="h-100 border-0 shadow-sm sunshare-card-hover">
                <Card.Body className="p-4">
                  <div className="sunshare-icon-badge bg-success bg-opacity-10 text-success mb-3">
                    <SunIcon />
                  </div>
                  <Badge bg="success" className="mb-2">
                    MEMBER with Solar / Clean Asset
                  </Badge>
                  <h3 className="h5 fw-bold">Prosumer</h3>
                  <p className="text-muted small mb-0">
                    A member who registers rooftop solar, community solar, wind, or biogas installations—reporting monthly renewable generation alongside household consumption.
                  </p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="h-100 border-0 shadow-sm sunshare-card-hover">
                <Card.Body className="p-4">
                  <div className="sunshare-icon-badge bg-info bg-opacity-10 text-info mb-3">
                    <ShieldCheckIcon />
                  </div>
                  <Badge bg="info" text="dark" className="mb-2">
                    Account Role: COORDINATOR
                  </Badge>
                  <h3 className="h5 fw-bold">Cooperative Coordinator</h3>
                  <p className="text-muted small mb-0">
                    Reviews pending reading submissions, records approval/rejection comments, moderates community posts, configures emission factors, and exports CSV reports.
                  </p>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>

      {/* How It Works Section */}
      <section className="py-5 bg-light">
        <Container>
          <div className="text-center mb-5">
            <Badge bg="warning" text="dark" className="mb-2">
              Workflow
            </Badge>
            <h2 className="fw-bold">How SunShare Works</h2>
            <p className="text-muted">Three transparent steps from local meter reading to verified community insight.</p>
          </div>
          <Row className="g-4">
            <Col md={4}>
              <Card className="h-100 border-0 shadow-sm sunshare-card-hover">
                <Card.Body className="p-4">
                  <div className="text-success fw-bold small mb-2">STEP 01</div>
                  <h3 className="h5 fw-bold">1. Register Renewable Assets</h3>
                  <p className="text-muted small mb-0">
                    Prosumers register solar, small-wind, or biogas capacity (kW) and commissioning dates, while members register consumption meters tied to their locality.
                  </p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="h-100 border-0 shadow-sm sunshare-card-hover">
                <Card.Body className="p-4">
                  <div className="text-success fw-bold small mb-2">STEP 02</div>
                  <h3 className="h5 fw-bold">2. Submit Monthly Energy Readings</h3>
                  <p className="text-muted small mb-0">
                    Members submit non-negative monthly generation and consumption figures (kWh). Duplicate source-period entries are prevented automatically, and every submission enters a pending review queue.
                  </p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={4}>
              <Card className="h-100 border-0 shadow-sm sunshare-card-hover">
                <Card.Body className="p-4">
                  <div className="text-success fw-bold small mb-2">STEP 03</div>
                  <h3 className="h5 fw-bold">3. Verify Community Insights and Estimated CO₂ Impact</h3>
                  <p className="text-muted small mb-0">
                    Only coordinator-approved readings count toward official neighborhood totals, monthly trend charts, CSV reports, and clearly labelled avoided CO₂ estimates.
                  </p>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>

      {/* Solar Window Recommendations & Illustrative Preview */}
      <section className="py-5 bg-white border-top border-bottom">
        <Container>
          <Row className="g-4 align-items-stretch">
            <Col lg={6}>
              <Card className="h-100 border-0 shadow-sm sunshare-solar-window-card">
                <Card.Body className="p-4">
                  <div className="d-flex align-items-center gap-2 text-warning-emphasis fw-semibold small mb-2">
                    <ClockIcon />
                    <span>GENERAL EDUCATIONAL RECOMMENDATION</span>
                  </div>
                  <h2 className="h4 fw-bold mb-2">Solar Window Recommendations</h2>
                  <p className="small text-muted mb-3">
                    Typical rooftop solar output peaks around midday. Shifting flexible household loads into a community’s suggested{' '}
                    <strong>10:00 AM – 2:00 PM</strong> solar utilization window helps align usage with clean daytime generation.
                  </p>
                  <Row className="g-2 mb-3 small">
                    <Col sm={6}>
                      <div className="bg-white rounded p-2 border">Washing Machines</div>
                    </Col>
                    <Col sm={6}>
                      <div className="bg-white rounded p-2 border">Water Pumps</div>
                    </Col>
                    <Col sm={6}>
                      <div className="bg-white rounded p-2 border">EV Charging</div>
                    </Col>
                    <Col sm={6}>
                      <div className="bg-white rounded p-2 border">Water Heaters</div>
                    </Col>
                  </Row>
                  <div className="small text-muted">
                    <strong>Transparency note:</strong> This configurable window is an educational guide only—SunShare does not measure live surplus, predict hourly output from monthly totals, or control appliances.
                  </div>
                </Card.Body>
              </Card>
            </Col>

            <Col lg={6}>
              <Card className="h-100 border-0 shadow-sm">
                <Card.Body className="p-4">
                  <div className="d-flex justify-content-between align-items-center mb-2">
                    <div className="d-flex align-items-center gap-2 text-success fw-semibold small">
                      <ChartBarIcon />
                      <span>COMMUNITY INSIGHTS PREVIEW</span>
                    </div>
                    <Badge bg="secondary">Illustrative Sample Data</Badge>
                  </div>
                  <h2 className="h4 fw-bold mb-2">Verified Energy Trends</h2>
                  <p className="small text-muted mb-3">
                    Once signed in, dashboards compute live totals exclusively from <code>APPROVED</code> MySQL records. Below is an illustrative example of how monthly solar generation compares with community consumption:
                  </p>
                  <div className="d-flex flex-column gap-2 mb-3">
                    {SAMPLE_TRENDS.map((row) => (
                      <div key={row.month} className="bg-light rounded p-2 px-3">
                        <div className="d-flex justify-content-between small fw-semibold mb-1">
                          <span>{row.month}</span>
                          <span>
                            Gen: {row.gen} kWh | Cons: {row.cons} kWh
                          </span>
                        </div>
                        <div className="progress" style={{ height: '8px' }}>
                          <div
                            className="progress-bar bg-success"
                            style={{ width: `${Math.min(100, Math.round((row.gen / 2600) * 100))}%` }}
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                  <div className="small text-muted">
                    Sign in to view your cooperative’s actual approved statistics, installation charts, and CSV exports.
                  </div>
                </Card.Body>
              </Card>
            </Col>
          </Row>
        </Container>
      </section>

      {/* SDG 7 and SDG 13 Section */}
      <section className="py-5 bg-light">
        <Container>
          <div className="text-center mb-4">
            <Badge bg="success" className="mb-2">
              UN Sustainable Development Goals
            </Badge>
            <h2 className="fw-bold">Aligned with SDG 7 &amp; SDG 13</h2>
          </div>
          <Row className="g-4">
            <Col md={6}>
              <Card className="h-100 border-0 shadow-sm sunshare-sdg-card-7">
                <Card.Body className="p-4">
                  <div className="d-flex align-items-center gap-2 text-warning fw-bold mb-2">
                    <SunIcon />
                    <span>SDG 7: Affordable and Clean Energy</span>
                  </div>
                  <p className="text-muted small mb-0">
                    Encourages community visibility into distributed rooftop solar and renewable assets, helping neighborhoods coordinate group solar maintenance, bulk purchasing, and clean-energy awareness.
                  </p>
                </Card.Body>
              </Card>
            </Col>
            <Col md={6}>
              <Card className="h-100 border-0 shadow-sm sunshare-sdg-card-13">
                <Card.Body className="p-4">
                  <div className="d-flex align-items-center gap-2 text-success fw-bold mb-2">
                    <LeafIcon />
                    <span>SDG 13: Climate Action</span>
                  </div>
                  <p className="text-muted small mb-0">
                    Translates verified renewable kilowatt-hours into clearly labelled estimated avoided CO₂ emissions using configurable, source-cited baseline grid factors and promotes daytime load awareness.
                  </p>
                </Card.Body>
              </Card>
            </Col>
          </Row>

          {/* Educational Prototype Disclaimer */}
          <Alert variant="info" className="mt-4 mb-0 border-start border-4 border-info shadow-sm">
            <div className="fw-semibold mb-1">Educational Prototype Disclaimer</div>
            <div className="small mb-0">
              SunShare is a third-year B.Tech hackathon educational prototype for TechForChange 2026. It does{' '}
              <strong>not</strong> perform actual electricity trading, peer-to-peer energy transfers, grid dispatch, smart-meter integration, or legally settled energy transactions. All self-consumption and avoided emissions values are clearly labelled estimates with documented assumptions.
            </div>
          </Alert>
        </Container>
      </section>

      {/* Landing CTA Banner */}
      <section className="py-5 bg-white border-top">
        <Container className="text-center">
          <h2 className="fw-bold mb-2">Ready to Explore Your Community Energy Exchange?</h2>
          <p className="text-muted mb-4">
            Choose the portal matching your account role or create a new member account in seconds.
          </p>
          <div className="d-flex flex-wrap justify-content-center gap-3">
            <Button as={Link} to="/register" variant="success" size="lg">
              Get Started (Member Registration)
            </Button>
            <Button as={Link} to="/login/member" variant="outline-success" size="lg">
              Member / Prosumer Sign In
            </Button>
            <Button as={Link} to="/login/coordinator" variant="outline-dark" size="lg">
              Coordinator Sign In
            </Button>
          </div>
        </Container>
      </section>
    </div>
  );
}
