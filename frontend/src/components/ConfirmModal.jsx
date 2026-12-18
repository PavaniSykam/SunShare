import { Button, Modal, Spinner } from 'react-bootstrap';

export default function ConfirmModal({
  show,
  title = 'Confirm Action',
  body,
  confirmLabel = 'Confirm',
  confirmVariant = 'danger',
  loading = false,
  onCancel,
  onConfirm
}) {
  return (
    <Modal show={show} onHide={onCancel} centered>
      <Modal.Header closeButton={!loading}>
        <Modal.Title className="h5">{title}</Modal.Title>
      </Modal.Header>
      <Modal.Body className="small">{body}</Modal.Body>
      <Modal.Footer>
        <Button variant="secondary" onClick={onCancel} disabled={loading}>
          Cancel
        </Button>
        <Button
          variant={confirmVariant}
          onClick={onConfirm}
          disabled={loading}
          className="d-inline-flex align-items-center gap-2"
        >
          {loading && <Spinner animation="border" size="sm" role="status" aria-hidden="true" />}
          <span>{confirmLabel}</span>
        </Button>
      </Modal.Footer>
    </Modal>
  );
}
