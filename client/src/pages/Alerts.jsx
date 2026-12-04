import { Link } from 'react-router-dom';
import StatusBadge, { byUrgency, timeAgo } from '../components/StatusBadge.jsx';

export default function Alerts({ sensors, error }) {
  const alerts = (sensors ?? []).filter((s) => s.status !== 'normal').sort(byUrgency);

  return (
    <>
      <div>
        <h1>Alerts</h1>
        <p className="subtitle">Flooded, rising and offline sensors.</p>
      </div>
      <section className="card list">
        {!sensors && <p className="empty">No sensor data yet.</p>}
        {sensors && alerts.length === 0 && (
          <p className="empty">{error || sensors.length === 0 ? 'No current sensor data.' : 'No active alerts. All sensors read normal.'}</p>
        )}
        <ul>
          {alerts.map((s) => (
            <li key={s.id}>
              <Link className="row" to={`/areas/${s.id}`}>
                <span className="row-main">
                  <span className="row-name">{s.name}</span>
                  <span className="meta">{s.area} · {s.recordedAt ? timeAgo(s.recordedAt) : 'No readings yet'}</span>
                </span>
                <StatusBadge status={s.status} />
                <span className="depth">{s.status === 'offline' ? '—' : <>{s.depthCm}<small>cm</small></>}</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </>
  );
}