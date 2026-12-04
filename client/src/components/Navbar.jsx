import { Link, NavLink } from 'react-router-dom';
import { Waves, Clock, Wifi, WifiOff } from 'lucide-react';
import { formatTime, timeAgo } from './StatusBadge.jsx';

const LINKS = [
  ['/', 'Home'],
  ['/alerts', 'Alerts'],
  ['/about', 'About'],
];

export default function Navbar({ updatedAt, error }) {
  const tone = error ? 'bad' : updatedAt ? 'good' : 'idle';
  const label = error ? 'Connection lost' : updatedAt ? 'Connected' : 'Not connected';
  const Icon = error ? WifiOff : Wifi;

  return (
    <header className="header">
      <Link to="/" className="brand">
        <span className="logo"><Waves size={22} aria-hidden="true" /></span>
        FloodWatch
      </Link>
      <nav aria-label="Main">
        {LINKS.map(([to, text]) => <NavLink key={to} to={to} end>{text}</NavLink>)}
      </nav>
      {updatedAt && (
        <span className="updated"><Clock size={16} aria-hidden="true" />Updated {formatTime(updatedAt)} · {timeAgo(updatedAt)}</span>
      )}
      <span className={`connection ${tone}`} role="status">
        <Icon size={14} aria-hidden="true" />{label}
      </span>
    </header>
  );
}