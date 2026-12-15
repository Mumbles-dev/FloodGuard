import { NavLink } from 'react-router-dom';
import { LayoutDashboard, SlidersHorizontal, KeyRound, ScrollText } from 'lucide-react';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, end: true },
  { to: '/sensors', label: 'Sensor Config', icon: SlidersHorizontal },
  { to: '/api-config', label: 'API Config', icon: KeyRound },
  { to: '/logs', label: 'Logs', icon: ScrollText },
];

export default function Sidebar({ watershed }) {
  return (
    <aside className="sidebar">
      <nav aria-label="Admin navigation" className="sidebar-nav">
        <div className="sidebar-heading">WORKSPACE</div>
        {NAV_ITEMS.map(({ to, label, icon: Icon, end }) => (
          <NavLink
            key={to}
            to={to}
            end={end}
            className={({ isActive }) => `nav-item${isActive ? ' nav-item-active' : ''}`}
          >
            <Icon size={18} strokeWidth={1.8} aria-hidden="true" />
            {label}
          </NavLink>
        ))}
      </nav>

      {watershed && (
        <div className="sidebar-card">
          <div className="sidebar-card-title">{watershed.name}</div>
          <div className="sidebar-card-text">
            {watershed.sensorCount} registered {watershed.sensorCount === 1 ? 'sensor' : 'sensors'}
          </div>
        </div>
      )}
    </aside>
  );
}
