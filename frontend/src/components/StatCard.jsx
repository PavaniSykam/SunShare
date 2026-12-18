import { Card } from 'react-bootstrap';

export default function StatCard({ title, value, subtitle, accent = 'success' }) {
  return (
    <Card className={`h-100 shadow-sm border-0 border-top border-4 border-${accent}`}>
      <Card.Body>
        <div className="text-muted text-uppercase small fw-semibold">{title}</div>
        <div className="fs-3 fw-bold mt-1">{value}</div>
        {subtitle && <div className="text-muted small mt-1">{subtitle}</div>}
      </Card.Body>
    </Card>
  );
}
