import { Alert } from 'react-bootstrap';

export default function DisclaimerBanner({ title = 'Educational Prototype Notice', children }) {
  return (
    <Alert variant="info" className="border-start border-4 border-info shadow-sm">
      <div className="fw-semibold mb-1">{title}</div>
      <div className="small mb-0">
        {children ||
          'SunShare is an educational community coordination prototype. It does not perform physical electricity trading, grid dispatch, or financial settlement. Any self-consumption or avoided CO2 figures are estimates based on documented assumptions.'}
      </div>
    </Alert>
  );
}
