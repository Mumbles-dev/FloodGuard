import { Link, useParams } from 'react-router-dom';
import FloodMap from '../components/Floodmap.jsx';
import WaterLevelChart from '../components/WaterLevelChart.jsx';
import StatusBadge, { formatDateTime, timeAgo } from '../components/StatusBadge.jsx';
import { useReadings } from '../hooks/useSensors.js';

export default function AreaDetails({ sensors }) {
  const { id } = useParams();
  const sensor = sensors?.find((s) => String(s.id) === id);
  const { readings, error } = useReadings(sensor?.id);

  if (!sensor) {
    return <p>{sensors ? 'Area not found.' : 'No sensor data yet.'} <Link to="/">Back to home</Link></p>;
  }

  return (
    <>
      <div>
        <Link to="/">Back to home</Link>
        <h1>{sensor.name}</h1>
        <p className="subtitle">{sensor.area}</p>
      </div>
      <section className="card detail current">
        <StatusBadge status={sensor.status} />
        <span className="depth">{sensor.status === 'offline' ? '—' : <>{sensor.depthCm}<small>cm</small></>}</span>
        <span className="meta">{sensor.recordedAt ? `${formatDateTime(sensor.recordedAt)} · ${timeAgo(sensor.recordedAt)}` : 'No readings yet'}</span>
      </section>
      <section className="card detail">
        <h2>Water depth (cm), last 6 hours</h2>
        <WaterLevelChart readings={readings} error={error} status={sensor.status} />
      </section>
      <FloodMap sensors={[sensor]} />
    </>
  );
}