import { useEffect, useState } from 'react';
import { Badge, Button, Card, Col, Form, Row } from 'react-bootstrap';
import { insightsService } from '../services/insightsService';
import { ClockIcon, SunIcon } from './Icons';

const FALLBACK_CONFIG = {
  startHour: 10,
  endHour: 14,
  classification: 'GENERAL_EDUCATIONAL_DEFAULT',
  rationale:
    'Shifting flexible household electricity usage into suitable daytime solar-generation hours can better align load with local solar output and improve estimated self-consumption.',
  assumptionsDisclaimer:
    'Uses a configurable general educational default window. Does not measure live solar surplus, predict actual generation from monthly readings, fabricate hourly community output, guarantee financial savings, or control appliances.'
};

const SUGGESTED_APPLIANCES = [
  { name: 'Washing Machines', tip: 'Run daytime wash & spin cycles' },
  { name: 'Water Pumps', tip: 'Fill overhead tanks during midday' },
  { name: 'EV Charging', tip: 'Schedule daytime top-up charging' },
  { name: 'Water Heaters', tip: 'Pre-heat storage tanks in peak sun' }
];

function formatHour12(hour24) {
  const h = ((hour24 % 24) + 24) % 24;
  const suffix = h >= 12 ? 'PM' : 'AM';
  const h12 = h % 12 === 0 ? 12 : h % 12;
  return `${h12}:00 ${suffix}`;
}

function getWindowPhase(currentHour, startHour, endHour) {
  const windowLabel = `${formatHour12(startHour)} – ${formatHour12(endHour)}`;
  if (currentHour >= startHour && currentHour < endHour) {
    return {
      badgeText: 'Solar Window Active Now',
      badgeBg: 'success',
      headline: `Current suggested solar utilization window: ${windowLabel}.`
    };
  }
  if (currentHour < startHour) {
    return {
      badgeText: 'Approaching Today',
      badgeBg: 'warning',
      headline: `Your suggested solar utilization window is approaching: ${windowLabel}.`
    };
  }
  return {
    badgeText: 'Next Window Tomorrow',
    badgeBg: 'secondary',
    headline: `Next suggested solar utilization window: Tomorrow, ${windowLabel}.`
  };
}

export default function SolarWindowCard({ showConfigurator = true }) {
  const [config, setConfig] = useState(FALLBACK_CONFIG);
  const [startHour, setStartHour] = useState(FALLBACK_CONFIG.startHour);
  const [endHour, setEndHour] = useState(FALLBACK_CONFIG.endHour);
  const [editing, setEditing] = useState(false);

  useEffect(() => {
    let active = true;
    insightsService
      .getSolarWindow()
      .then((res) => {
        if (!active || !res) return;
        setConfig(res);
        setStartHour(res.startHour ?? 10);
        setEndHour(res.endHour ?? 14);
      })
      .catch(() => {
        // Keep transparent educational fallback when endpoint is unavailable
      });
    return () => {
      active = false;
    };
  }, []);

  const currentHour = new Date().getHours();
  const phase = getWindowPhase(currentHour, startHour, endHour);
  const isCustom = startHour !== config.startHour || endHour !== config.endHour;

  const handleStartChange = (val) => {
    const nextStart = Number(val);
    setStartHour(nextStart);
    if (endHour <= nextStart) {
      setEndHour(Math.min(19, nextStart + 2));
    }
  };

  const resetToDefault = () => {
    setStartHour(config.startHour);
    setEndHour(config.endHour);
    setEditing(false);
  };

  return (
    <Card className="border-0 shadow-sm sunshare-solar-window-card h-100">
      <Card.Body className="p-4">
        <div className="d-flex flex-wrap justify-content-between align-items-center gap-2 mb-2">
          <div className="d-flex align-items-center gap-2 text-warning-emphasis fw-semibold small">
            <SunIcon size={18} />
            <span>SOLAR WINDOW RECOMMENDATION • GENERAL EDUCATIONAL GUIDE</span>
          </div>
          <div className="d-flex align-items-center gap-2">
            <Badge bg={phase.badgeBg} text={phase.badgeBg === 'warning' ? 'dark' : undefined}>
              <span className="d-inline-flex align-items-center gap-1">
                <ClockIcon size={13} /> {phase.badgeText}
              </span>
            </Badge>
            {showConfigurator && (
              <Button
                size="sm"
                variant="outline-secondary"
                className="py-0 px-2"
                onClick={() => setEditing((prev) => !prev)}
              >
                {editing ? 'Done' : 'Configure'}
              </Button>
            )}
          </div>
        </div>

        <h2 className="h5 fw-bold mb-2">{phase.headline}</h2>
        <p className="small text-muted mb-3">
          {config.rationale}
        </p>

        {editing && (
          <div className="bg-white rounded border p-3 mb-3 small">
            <div className="d-flex justify-content-between align-items-center mb-2">
              <strong className="text-dark">Configure Educational Default Window</strong>
              {isCustom && (
                <Button size="sm" variant="link" className="p-0 text-decoration-none" onClick={resetToDefault}>
                  Reset to default ({formatHour12(config.startHour)} – {formatHour12(config.endHour)})
                </Button>
              )}
            </div>
            <Row className="g-2">
              <Col sm={6}>
                <Form.Label className="mb-1">Start Hour</Form.Label>
                <Form.Select size="sm" value={startHour} onChange={(e) => handleStartChange(e.target.value)}>
                  {[7, 8, 9, 10, 11, 12, 13].map((h) => (
                    <option key={h} value={h}>
                      {formatHour12(h)}
                    </option>
                  ))}
                </Form.Select>
              </Col>
              <Col sm={6}>
                <Form.Label className="mb-1">End Hour</Form.Label>
                <Form.Select size="sm" value={endHour} onChange={(e) => setEndHour(Number(e.target.value))}>
                  {[11, 12, 13, 14, 15, 16, 17, 18]
                    .filter((h) => h > startHour)
                    .map((h) => (
                      <option key={h} value={h}>
                        {formatHour12(h)}
                      </option>
                    ))}
                </Form.Select>
              </Col>
            </Row>
          </div>
        )}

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

        <div className="bg-white bg-opacity-75 border rounded p-2 px-3 text-muted" style={{ fontSize: '0.75rem' }}>
          <strong>Transparent Assumptions &amp; Accuracy Scope:</strong> {config.assumptionsDisclaimer}
          {isCustom && (
            <span className="ms-1 text-primary fw-semibold">
              (Previewing custom window; platform default is {formatHour12(config.startHour)} – {formatHour12(config.endHour)}.)
            </span>
          )}
        </div>
      </Card.Body>
    </Card>
  );
}
