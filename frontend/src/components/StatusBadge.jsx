import { Badge } from 'react-bootstrap';

const STATUS_VARIANTS = {
  PENDING: 'warning',
  APPROVED: 'success',
  REJECTED: 'danger',
  SUPERSEDED: 'secondary',
  VISIBLE: 'success',
  HIDDEN: 'secondary',
  FLAGGED: 'warning',
  ACTIVE: 'success',
  INACTIVE: 'secondary'
};

export default function StatusBadge({ status }) {
  const key = String(status || '').toUpperCase();
  const bg = STATUS_VARIANTS[key] || 'info';
  const textColor = bg === 'warning' ? 'dark' : undefined;
  return (
    <Badge bg={bg} text={textColor}>
      {key || '-'}
    </Badge>
  );
}
