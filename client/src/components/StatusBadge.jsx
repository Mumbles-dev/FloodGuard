import { TriangleAlert, TrendingUp, CircleCheck, WifiOff } from 'lucide-react';

// Order here = order of urgency
export const STATUS = {
  flooded: { label: 'Flooded', color: '#B91C1C', bg: '#FEF2F2', Icon: TriangleAlert },
  rising: { label: 'Rising', color: '#B45309', bg: '#FFFBEB', Icon: TrendingUp },
  offline: { label: 'Offline', color: '#4B5563', bg: '#F3F4F6', Icon: WifiOff },
  normal: { label: 'Normal', color: '#15803D', bg: '#F0FDF4', Icon: CircleCheck },
};

export const STATUS_ORDER = Object.keys(STATUS);

export const byUrgency = (a, b) =>
  STATUS_ORDER.indexOf(a.status) - STATUS_ORDER.indexOf(b.status) || (b.depthCm ?? 0) - (a.depthCm ?? 0);

export const formatDateTime = (value) =>
  new Date(value).toLocaleString([], { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const formatTime = (value) =>
  new Date(value).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' });

export function timeAgo(value) {
  const min = Math.max(0, Math.floor((Date.now() - new Date(value).getTime()) / 60000));
  if (min < 1) return 'just now';
  if (min < 120) return `${min} min ago`;
  if (min < 2880) return `${Math.floor(min / 60)} h ago`;
  return `${Math.floor(min / 1440)} days ago`;
}

export default function StatusBadge({ status }) {
  const { label, color, bg, Icon } = STATUS[status];
  return (
    <span className="badge" style={{ color, background: bg }}>
      <Icon size={14} aria-hidden="true" />
      {label}
    </span>
  );
}