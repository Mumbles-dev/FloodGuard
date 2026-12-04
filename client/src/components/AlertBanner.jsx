import { Link } from 'react-router-dom';
import { TriangleAlert, WifiOff } from 'lucide-react';

export default function AlertBanner({ sensors, error }) {
  if (error) {
    return (
      <div className="alert" role="alert">
        <WifiOff size={18} aria-hidden="true" />
        {sensors ? 'Cannot reach the server. Readings may be out of date.' : 'Cannot load sensor data. Retrying…'}
      </div>
    );
  }
  const flooded = sensors?.filter((s) => s.status === 'flooded').length ?? 0;
  if (flooded === 0) return null;
  return (
    <div className="alert" role="alert">
      <TriangleAlert size={18} aria-hidden="true" />
      <span>{flooded} {flooded === 1 ? 'sensor reports' : 'sensors report'} flooding. <Link to="/alerts">View alerts</Link></span>
    </div>
  );
}