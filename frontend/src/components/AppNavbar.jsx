import { Badge, Button, Container, Nav, Navbar, NavDropdown } from 'react-bootstrap';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../hooks/useAuth';

export default function AppNavbar() {
  const { user, isAuthenticated, isCoordinator, unreadNotifications, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <Navbar bg="dark" variant="dark" expand="lg" sticky="top" className="shadow-sm">
      <Container>
        <Navbar.Brand as={Link} to={isAuthenticated ? (isCoordinator ? '/coordinator' : '/dashboard') : '/login'}>
          <span className="text-warning fw-bold">Sun</span>
          <span className="text-success fw-bold">Share</span>
        </Navbar.Brand>
        <Navbar.Toggle aria-controls="sunshare-navbar" />
        <Navbar.Collapse id="sunshare-navbar">
          {isAuthenticated ? (
            <>
              <Nav className="me-auto">
                {isCoordinator ? (
                  <>
                    <Nav.Link as={NavLink} to="/coordinator">
                      Coordinator Home
                    </Nav.Link>
                    <Nav.Link as={NavLink} to="/coordinator/reviews">
                      Pending Reviews
                    </Nav.Link>
                    <Nav.Link as={NavLink} to="/reports">
                      Reports &amp; CSV
                    </Nav.Link>
                  </>
                ) : (
                  <>
                    <Nav.Link as={NavLink} to="/dashboard">
                      Dashboard
                    </Nav.Link>
                    <NavDropdown title="My Assets" id="assets-dropdown">
                      <NavDropdown.Item as={NavLink} to="/installations">
                        Installations
                      </NavDropdown.Item>
                      <NavDropdown.Item as={NavLink} to="/meters">
                        Consumption Meters
                      </NavDropdown.Item>
                    </NavDropdown>
                    <NavDropdown title="Readings" id="readings-dropdown">
                      <NavDropdown.Item as={NavLink} to="/readings/new">
                        Submit Reading
                      </NavDropdown.Item>
                      <NavDropdown.Item as={NavLink} to="/readings">
                        Reading History
                      </NavDropdown.Item>
                    </NavDropdown>
                  </>
                )}
                <Nav.Link as={NavLink} to="/insights">
                  Community Insights
                </Nav.Link>
                <Nav.Link as={NavLink} to="/community">
                  Initiatives
                </Nav.Link>
                <Nav.Link as={NavLink} to="/notifications">
                  Notifications{' '}
                  {unreadNotifications > 0 && (
                    <Badge bg="warning" text="dark" pill>
                      {unreadNotifications}
                    </Badge>
                  )}
                </Nav.Link>
              </Nav>
              <Nav className="align-items-lg-center gap-2">
                <span className="navbar-text small text-light me-2">
                  {user.fullName}{' '}
                  <Badge bg={isCoordinator ? 'info' : user.prosumer ? 'success' : 'secondary'}>
                    {isCoordinator ? 'COORDINATOR' : user.prosumer ? 'PROSUMER' : 'MEMBER'}
                  </Badge>
                </span>
                <Button variant="outline-light" size="sm" onClick={handleLogout}>
                  Logout
                </Button>
              </Nav>
            </>
          ) : (
            <Nav className="ms-auto">
              <Nav.Link as={NavLink} to="/login">
                Login
              </Nav.Link>
              <Nav.Link as={NavLink} to="/register">
                Register
              </Nav.Link>
            </Nav>
          )}
        </Navbar.Collapse>
      </Container>
    </Navbar>
  );
}
