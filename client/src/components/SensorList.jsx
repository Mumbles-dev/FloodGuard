import { ArrowDown, ArrowRight, ArrowUp, ChevronRight, Info } from 'lucide-react';
import StatusBadge, { STATUS, byUrgency, formatDateTime, formatTime, timeAgo } from './StatusBadge.jsx';

const TRENDS = { up: [ArrowUp, 'Rising'], down: [ArrowDown, 'Falling'], steady: [ArrowRight, 'Steady'] };

const byDepth = (a, b) =>
  Number(a.status === 'offline') - Number(b.status === 'offline') || (b.depthCm ?? 0) - (a.depthCm ?? 0);

// Shows only if the sensor data includes `trend`
function Trend({ sensor }) {
  if (sensor.status === 'offline' || !TRENDS[sensor.trend]) return null;
  const [Icon, label] = TRENDS[sensor.trend];
  const color = sensor.trend === 'up' ? STATUS[sensor.status].color : '#475569';
  return <Icon size={12} color={color} role="img" aria-label={label} />;
}

export default function SensorList({ sensors, selectedId, onSelect, isMobile }) {
  const sorted = [...(sensors ?? [])].sort(isMobile ? byDepth : byUrgency);

  return (
    <section className="card list">
      <div className="card-head">
        <h2>
          {isMobile ? 'Flooded areas' : 'Sensor readings'}
          {sensors && <span className="count">{sensors.length} {sensors.length === 1 ? 'sensor' : 'sensors'}</span>}
        </h2>
        <p className="meta">{isMobile ? 'All sensors · deepest readings first' : 'Most urgent first'}</p>
      </div>
      {sorted.length === 0 && <p className="empty">No sensor data yet.</p>}
      <ul>
        {sorted.map((s) => (
          <li key={s.id}>
            <button type="button" className="row" aria-pressed={s.id === selectedId} onClick={() => onSelect(s.id)}>
              <span className="row-main">
                <span className="row-name">{s.name}</span>
                <span className="meta">
                  {!s.recordedAt && 'No readings yet'}
                  {s.recordedAt && (isMobile
                    ? `${formatTime(s.recordedAt)} · ${timeAgo(s.recordedAt)}`
                    : `${s.area} · ${formatDateTime(s.recordedAt)} · ${timeAgo(s.recordedAt)}`)}
                </span>
              </span>
              <StatusBadge status={s.status} />
              <span className="depth">
                {s.status === 'offline' ? '—' : <>{s.depthCm}<small>cm</small></>}
                <Trend sensor={s} />
              </span>
              <ChevronRight className="chevron" size={16} aria-hidden="true" />
            </button>
          </li>
        ))}
      </ul>
      {sorted.length > 0 && (
        <p className="list-hint"><Info size={16} aria-hidden="true" />Select a sensor to see its recent readings.</p>
      )}
    </section>
  );
}