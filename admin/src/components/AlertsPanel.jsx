import { WATER_STATUS } from '../utils/water.js';

export default function AlertsPanel({ alerts }) {
  return (
    <section className="card panel alerts-panel">
      <div className="panel-header">
        <h2 className="card-title">Active alerts</h2>
        <span className={`pill ${alerts.length ? 'pill-danger' : 'pill-success'}`}>
          {alerts.length} active
        </span>
      </div>

      {alerts.length === 0 ? (
        <p className="muted">No sensors are above their flood threshold.</p>
      ) : (
        <ul className="alert-list">
          {alerts.map((sensor) => (
            <li key={sensor.id}>
              <div className="alert-name">{sensor.name}</div>
              <div className={`alert-detail tone-${WATER_STATUS[sensor.status].tone}`}>
                {sensor.waterLevelCm} cm ·{' '}
                {sensor.status === 'flooded' ? 'Flood threshold exceeded' : 'Water level rising'}
              </div>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}