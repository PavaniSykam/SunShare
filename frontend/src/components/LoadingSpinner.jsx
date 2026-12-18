import { Spinner } from 'react-bootstrap';

export default function LoadingSpinner({ message = 'Loading...' }) {
  return (
    <div className="d-flex flex-column align-items-center justify-content-center py-5 text-muted">
      <Spinner animation="border" variant="success" role="status" />
      <span className="mt-2 small">{message}</span>
    </div>
  );
}
