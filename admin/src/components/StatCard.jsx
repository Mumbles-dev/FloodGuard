export default function StatCard({ label, value, hint, tone = 'neutral', mono = true }) {
  return (
    <div className="card stat-card">
      <div className="stat-label">{label}</div>
      <div className={`stat-value tone-${tone}${mono ? ' mono' : ''}`}>{value}</div>
      <div className="stat-hint">{hint}</div>
    </div>
  );
}