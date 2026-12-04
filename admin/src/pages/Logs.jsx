import { useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import StateMessage from '../components/StateMessage.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api } from '../services/api.js';
import { formatDateTime } from '../utils/water.js';

const LEVELS = ['all', 'info', 'warning', 'error'];
const LEVEL_TONE = { info: 'neutral', warning: 'warning', error: 'danger' };

export default function Logs() {
  const [level, setLevel] = useState('all');
  const loader = useMemo(() => () => api.getLogs(level === 'all' ? {} : { level }), [level]);
  const { data: logs, loading, error, reload } = useAsync(loader);

  return (
    <>
      <PageHeader title="Logs" description="Device, alert, and system events.">
        <label className="inline-field">
          <span className="field-label">Level</span>
          <select value={level} onChange={(e) => setLevel(e.target.value)}>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {l === 'all' ? 'All levels' : l[0].toUpperCase() + l.slice(1)}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className="btn btn-secondary" onClick={() => reload()}>Refresh</button>
      </PageHeader>

      <StateMessage
        loading={loading}
        error={error}
        empty={logs?.length === 0}
        emptyText="No log entries match this filter."
        onRetry={reload}
      />

      {!loading && logs?.length > 0 && (
        <section className="card table-card">
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Time</th>
                  <th>Level</th>
                  <th>Source</th>
                  <th>Message</th>
                </tr>
              </thead>
              <tbody>
                {logs.map((log) => (
                  <tr key={log.id}>
                    <td className="nowrap">{formatDateTime(log.timestamp)}</td>
                    <td className={`tone-${LEVEL_TONE[log.level] ?? 'neutral'}`}>{log.level}</td>
                    <td>{log.source}</td>
                    <td>{log.message}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </>
  );
}