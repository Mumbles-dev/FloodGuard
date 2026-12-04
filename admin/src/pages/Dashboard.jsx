import { useEffect, useMemo, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import StatCard from '../components/StatCard.jsx';
import StateMessage from '../components/StateMessage.jsx';
import DepthChart from '../components/DepthChart.jsx';
import AlertsPanel from '../components/AlertsPanel.jsx';
import ReadingsTable from '../components/ReadingsTable.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api } from '../services/api.js';
import { formatTime, isAlerting, minutesSince } from '../utils/water.js';

const REFRESH_MS = 60_000;
const PUBLIC_MAP_URL = import.meta.env.VITE_PUBLIC_MAP_URL;

export default function Dashboard() {
  const { data: sensors, error, loading, reload } = useAsync(api.getSensors, { intervalMs: REFRESH_MS });
  const [selectedId, setSelectedId] = useState('');

  const stats = useMemo(() => {
    const list = sensors ?? [];
    const offline = list.filter((s) => s.deviceStatus !== 'online');
    const alerts = list.filter(isAlerting);
    const latest = list.reduce((max, s) => (s.lastSeen > (max ?? '') ? s.lastSeen : max), null);
    return {
      total: list.length,
      online: list.length - offline.length,
      offline,
      alerts,
      flooded: alerts.filter((s) => s.status === 'flooded').length,
      rising: alerts.filter((s) => s.status === 'rising').length,
      latest,
    };
  }, [sensors]);

  // Default the chart to the most severe sensor.
  useEffect(() => {
    if (!sensors?.length || selectedId) return;
    setSelectedId((stats.alerts[0] ?? sensors[0]).id);
  }, [sensors, stats.alerts, selectedId]);

  const selectedSensor = sensors?.find((s) => s.id === selectedId);
  const readingsLoader = useMemo(
    () => () => (selectedId ? api.getSensorReadings(selectedId, 6) : Promise.resolve([])),
    [selectedId]
  );
  const {
    data: readings,
    loading: readingsLoading,
    error: readingsError,
    reload: reloadReadings,
  } = useAsync(readingsLoader, { intervalMs: REFRESH_MS });

  const handleRefresh = () => {
    reload();
    reloadReadings();
  };

  const offlineHint = stats.offline.length
    ? stats.offline
        .map((s) => {
          const mins = minutesSince(s.lastSeen);
          return mins == null ? s.name : `${s.name} · ${mins} min`;
        })
        .join(', ')
    : 'All devices reporting';

  return (
    <>
      <PageHeader title="Dashboard" description="Device health and live water conditions.">
        <a className="btn btn-secondary" href={PUBLIC_MAP_URL} target="_blank" rel="noreferrer">
          View public map
        </a>
        <button type="button" className="btn btn-primary" onClick={handleRefresh}>
          Refresh data
        </button>
      </PageHeader>

      <StateMessage loading={loading && !sensors} error={error} onRetry={reload} />

      {sensors && (
        <>
          <div className="stat-grid">
            <StatCard
              label="Devices online"
              value={`${stats.online} / ${stats.total}`}
              hint={stats.online === stats.total ? 'Reporting normally' : 'Some devices are not reporting'}
              tone={stats.online === stats.total ? 'success' : 'warning'}
            />
            <StatCard label="Devices offline" value={stats.offline.length} hint={offlineHint} />
            <StatCard
              label="Active water alerts"
              value={stats.alerts.length}
              hint={`${stats.flooded} flooded · ${stats.rising} rising`}
              tone={stats.alerts.length ? 'danger' : 'neutral'}
            />
            <StatCard
              label="Latest update"
              value={stats.latest ? formatTime(stats.latest) : '—'}
              hint="All times in local time"
              tone="primary"
              mono={false}
            />
          </div>

          <div className="dashboard-row">
            <section className="card panel chart-panel">
              <div className="panel-header">
                <h2 className="card-title">Water depth (cm)</h2>
                <label className="chart-select">
                  <span className="visually-hidden">Sensor</span>
                  <select value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
                    {sensors.map((s) => (
                      <option key={s.id} value={s.id}>{s.name}</option>
                    ))}
                  </select>
                  <span className="muted small"> Last 6 hours</span>
                </label>
              </div>

              <StateMessage
                loading={readingsLoading && !readings}
                error={readingsError}
                empty={readings && readings.length === 0}
                emptyText="No readings from this sensor in the last 6 hours."
                onRetry={reloadReadings}
              />
              {readings?.length > 0 && (
                <DepthChart readings={readings} thresholdCm={selectedSensor?.thresholdCm} />
              )}
            </section>

            <AlertsPanel alerts={stats.alerts} />
          </div>

          <StateMessage empty={sensors.length === 0} emptyText="No sensors registered yet. Add one in Sensor Config." />
          {sensors.length > 0 && <ReadingsTable sensors={sensors} updatedAt={stats.latest} />}
        </>
      )}

      <p className="footnote">Depth thresholds are set per sensor. Follow local flood guidance.</p>
    </>
  );
}