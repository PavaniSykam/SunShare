import { Alert } from 'react-bootstrap';

export default function ErrorAlert({ message, fieldErrors = {}, onClose }) {
  if (!message && Object.keys(fieldErrors).length === 0) return null;

  const entries = Object.entries(fieldErrors || {});

  return (
    <Alert variant="danger" dismissible={Boolean(onClose)} onClose={onClose} className="mb-3">
      <div className="fw-semibold">{message || 'Please fix the highlighted fields.'}</div>
      {entries.length > 0 && (
        <ul className="mb-0 mt-1 small">
          {entries.map(([field, msg]) => (
            <li key={field}>
              <strong>{field}:</strong> {msg}
            </li>
          ))}
        </ul>
      )}
    </Alert>
  );
}
