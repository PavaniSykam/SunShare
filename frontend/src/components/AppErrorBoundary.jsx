import { Component } from 'react';
import { Button, Card, Container } from 'react-bootstrap';

export default class AppErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, errorMessage: '' };
  }

  static getDerivedStateFromError(error) {
    return {
      hasError: true,
      errorMessage: error?.message || 'An unexpected interface error occurred.'
    };
  }

  render() {
    if (this.state.hasError) {
      return (
        <Container className="py-5">
          <Card className="border-0 shadow-sm mx-auto" style={{ maxWidth: '560px' }}>
            <Card.Body className="p-4 text-center">
              <h1 className="h4 fw-bold text-danger mb-2">Something went wrong</h1>
              <p className="text-muted small mb-3">{this.state.errorMessage}</p>
              <div className="d-flex justify-content-center gap-2">
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => window.location.reload()}
                >
                  Reload Application
                </Button>
                <Button
                  variant="outline-secondary"
                  size="sm"
                  onClick={() => {
                    window.location.href = '/';
                  }}
                >
                  Go Home
                </Button>
              </div>
            </Card.Body>
          </Card>
        </Container>
      );
    }

    return this.props.children;
  }
}
