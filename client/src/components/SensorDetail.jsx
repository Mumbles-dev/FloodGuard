import { useLayoutEffect, useRef } from 'react';
import { X } from 'lucide-react';
import StatusBadge, { formatDateTime, timeAgo } from './StatusBadge.jsx';
import WaterLevelChart, { HISTORY_HOURS } from './WaterLevelChart.jsx';
import { useReadings } from '../hooks/useSensors.js';

// Side panel shown when a sensor is clicked
export default function SensorDetail({ sensor, onClose }) {
  const ref = useRef(null);
  const { readings, error } = useReadings(sensor.id);
  const offline = sensor.status === 'offline';

  useLayoutEffect(() => {
    const dialog = ref.current;
    dialog.showModal(); // traps keyboard focus and dims the page
    return () => dialog.close();
  }, []);

  return (
    <dialog
      ref={ref}
      className="drawer"
      aria-labelledby="sensor-detail-name"
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onClose={() => { if (!ref.current?.open) onClose(); }}
      onClick={(e) => { if (e.target === e.currentTarget) onClose(); }}
    >
      <div className="drawer-body">
        <div className="drawer-top">
          <span className="eyebrow">SENSOR DETAIL</span>
          <button type="button" className="icon-button" aria-label="Close sensor detail" onClick={onClose}>
            <X size={20} aria-hidden="true" />
          </button>
        </div>

        <div>
          <h2 id="sensor-detail-name" className="drawer-title">{sensor.name}</h2>
          <p className="drawer-sub">{sensor.area} · Sensor ID {sensor.code ?? sensor.id}</p>
        </div>

        <section className="depth-panel">
          <div className="depth-head">
            <span>Current depth</span>
            <StatusBadge status={sensor.status} />
          </div>
          <div className="depth-value">
            {offline ? '—' : <>{sensor.depthCm}<small>cm</small></>}
          </div>
          <p className="meta">
            {sensor.recordedAt
              ? `${offline ? 'Last reading' : 'Read'} ${formatDateTime(sensor.recordedAt)} · ${timeAgo(sensor.recordedAt)}`
              : 'No readings yet'}
          </p>
        </section>

        <section>
          <div className="history-head">
            <h3>Recent history</h3>
            <span className="meta">Last {HISTORY_HOURS} hours</span>
          </div>
          <p className="meta">Water depth (cm)</p>
          <WaterLevelChart readings={readings} error={error} status={sensor.status} height={300} />
        </section>
      </div>
    </dialog>
  );
}