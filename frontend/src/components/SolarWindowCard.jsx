import { Badge, Card, Col, Row } from 'react-bootstrap';
import { ClockIcon, SunIcon } from './Icons';

const DEFAULT_WINDOW_START_HOUR = 10;
const DEFAULT_WINDOW_END_HOUR = 14;
const SUGGESTED_APPLIANCES = [
  { name: 'Washing Machines', tip: 'Run daytime wash/spin cycles' },
  { name: 'Water Pumps', tip: 'Fill overhead tanks at midday' },
  { name: 'EV Charging', tip: 'Schedule daytime top-ups' },
  { name: 'Water Heaters', tip: 'Pre-heat during peak sun' }
];

function getWindowPhase(hour) {
  if (hour >= DEFAULT_WINDOW_START_HOUR && hour < DEFAULT_WINDOW_END_HOUR) {
    return {
      badgeText: 'Solar Window Active Now',
      badgeBg: 'success',
      headline: 'Current suggested solar utilization window: 10:00 AM – 2:00 PM'
    };
  }
  if (hour < DEFAULT_WINDOW_START_HOUR) {
    return {
      badgeText: 'Approaching Today',
      badgeBg: 'warning',
      headline: 'Your suggested solar utilization window is approaching: 10:00 AM – 2:00 PM'
    };
  }
  return {
    badgeText: 'Next Window Tomorrow',
    badgeBg: 'secondary',
    headline: 'Next suggested solar utilization window: Tomorrow, 10:00 AM – 2:00 PM'
  };
}

export default function SolarWindowCard() {
  const hour = new Date().getHours();
  const phase = getWindowPhase(hour);

  return (
    <Card className="border-0 shadow-sm sunshare-solar-window-card h-100">
      <Card.Body className="p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div className="d-flex align-items-center gap-2 text-warning-emphasis fw-semibold small">
            <SunIcon size={18} />
            <span>SOLAR WINDOW RECOMMENDATION (EDUCATIONAL GUIDE)</span>
          </div>
          <Badge bg={phase.badgeBg} text={phase.badgeBg === 'warning' ? 'dark' : undefined}>
            <span className="d-inline-flex align-items-center gap-1">
              <ClockIcon size={13} /> {phase.badgeText}
            </span>
          </Badge>
        </div>

        <h2 className="h5 fw-bold mb-2">{phase.headline}</h2>
        <p className="small text-muted mb-3">
          Shifting flexible household electricity usage into midday solar-generation hours can help align demand with local clean generation and improve estimated self-consumption.
        </p>

        <Row className="g-2 mb-3">
          {SUGGESTED_APPLIANCES.map((item) => (
            <Col sm={6} key={item.name}>
              <div className="bg-white rounded border p-2 px-3 h-100">
                <div className="fw-semibold small">{item.name}</div>
                <div className="text-muted" style={{ fontSize: '0.75rem' }}>
                  {item.tip}
                </div>
              </div>
            </Col>
          ))}
        </Row>

        <div className="text-muted" style={{ fontSize: '0.75rem' }}>
          <strong>Assumptions &amp; Scope:</strong> Uses a configurable educational default window (10:00 AM – 2:00 PM) and does not measure live solar surplus, predict hourly output from monthly readings, or control appliances.
        </div>
      </Card.Body>
    </Card>
  );
}
