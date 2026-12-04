import { TREND_ARROW, WATER_STATUS, formatTime } from '../utils/water.js';

export default function ReadingsTable({ sensors, updatedAt }) {
  return (
    <section className="card table-card">
      <div className="panel-header panel-header-padded">
        <h2 className="card-title">Latest readings</h2>
        <span className="muted small">
          {sensors.length} {sensors.length === 1 ? 'sensor' : 'sensors'}
          {updatedAt && ` · Updated ${formatTime(updatedAt)}`}
        </span>
      </div>

      <div className="table-scroll">
        <table className="table">
          <thead>
            <tr>
              <th>Sensor / location</th>
              <th>Device</th>
              <th>Water level</th>
              <th>Water status</th>
              <th>Last seen</th>
              <th>Sensor ID</th>
            </tr>
          </thead>
          <tbody>
            {sensors.map((sensor) => {
              const online = sensor.deviceStatus === 'online';
              const status = WATER_STATUS[sensor.status];
              return (
                <tr key={sensor.id}>
                  <td className="cell-strong">{sensor.name}</td>
                  <td>{online ? '● Online' : '○ Offline'}</td>
                  <td>
                    {online && sensor.waterLevelCm != null
                      ? `${sensor.waterLevelCm} cm ${TREND_ARROW[sensor.trend] ?? ''}`
                      : '—'}
                  </td>
                  <td className={online && status ? `tone-${status.tone}` : ''}>
                    {online && status ? status.label : 'No recent data'}
                  </td>
                  <td>{formatTime(sensor.lastSeen)}</td>
                  <td>{sensor.code}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </section>
  );
}