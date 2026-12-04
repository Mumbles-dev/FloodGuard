import { STATUS, STATUS_ORDER } from './StatusBadge.jsx';

const MOBILE_ORDER = ['flooded', 'rising', 'normal', 'offline'];

export default function StatusSummary({ sensors, thresholds, isMobile }) {
  const hints = thresholds && {
    flooded: `${thresholds.floodedCm} cm and up`,
    rising: `${thresholds.risingCm} to under ${thresholds.floodedCm} cm`,
    offline: `No data for ${thresholds.offlineAfterMin}+ min`,
    normal: `Under ${thresholds.risingCm} cm`,
  };
  return (
    <section className="summary" aria-label="Sensor status summary">
      {(isMobile ? MOBILE_ORDER : STATUS_ORDER).map((key) => {
        const { label, color, bg, Icon } = STATUS[key];
        return (
          <div className="card stat" key={key}>
            <div className="stat-top">
              <span className="stat-icon" style={{ color, background: bg }}>
                <Icon size={isMobile ? 15 : 18} aria-hidden="true" />
              </span>
              <span className="stat-label" style={{ color }}>{label}</span>
              <span className="stat-count">{sensors ? sensors.filter((s) => s.status === key).length : '—'}</span>
            </div>
            {hints && <div className="meta">{hints[key]}</div>}
          </div>
        );
      })}
    </section>
  );
}