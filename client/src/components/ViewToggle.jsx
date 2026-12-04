import { List, Map } from 'lucide-react';

const OPTIONS = [['list', 'List', List], ['map', 'Map', Map]];

export default function ViewToggle({ view, onChange }) {
  return (
    <div className="toggle" role="group" aria-label="Choose view">
      {OPTIONS.map(([value, label, Icon]) => (
        <button key={value} type="button" aria-pressed={view === value} onClick={() => onChange(value)}>
          <Icon size={16} aria-hidden="true" />{label}
        </button>
      ))}
    </div>
  );
}