import { useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import StateMessage from '../components/StateMessage.jsx';
import AreaDrawer from '../components/AreaDrawer.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api } from '../services/api.js';

const EMPTY_FORM = { code: '', name: '', thresholdCm: '', latitude: '', longitude: '' };

export default function SensorConfig() {
  const { data: sensors, loading, error, reload } = useAsync(api.getSensors);
  const [editing, setEditing] = useState(null); // null = closed, {} = new, sensor = edit
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [saving, setSaving] = useState(false);

  const openDrawer = (sensor = null) => {
    setEditing(sensor ?? {});
    setForm(sensor ? { ...EMPTY_FORM, ...sensor } : EMPTY_FORM);
    setFormError('');
  };
  const closeDrawer = () => setEditing(null);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setFormError('');
    const payload = {
      ...form,
      thresholdCm: Number(form.thresholdCm),
      latitude: Number(form.latitude),
      longitude: Number(form.longitude),
    };
    try {
      if (editing.id) await api.updateSensor(editing.id, payload);
      else await api.createSensor(payload);
      closeDrawer();
      reload();
    } catch (err) {
      setFormError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (sensor) => {
    if (!window.confirm(`Remove ${sensor.name}? Its readings will no longer appear.`)) return;
    try {
      await api.deleteSensor(sensor.id);
      reload();
    } catch (err) {
      window.alert(err.message);
    }
  };

  return (
    <>
      <PageHeader title="Sensor Config" description="Register sensors and set their flood thresholds.">
        <button type="button" className="btn btn-primary" onClick={() => openDrawer()}>
          Add sensor
        </button>
      </PageHeader>

      <StateMessage
        loading={loading && !sensors}
        error={error}
        empty={sensors?.length === 0}
        emptyText="No sensors registered yet. Add your first sensor to start collecting readings."
        onRetry={reload}
      />

      {sensors?.length > 0 && (
        <section className="card table-card">
          <div className="table-scroll">
            <table className="table">
              <thead>
                <tr>
                  <th>Sensor / location</th>
                  <th>Sensor ID</th>
                  <th>Flood threshold</th>
                  <th>Coordinates</th>
                  <th aria-label="Actions" />
                </tr>
              </thead>
              <tbody>
                {sensors.map((sensor) => (
                  <tr key={sensor.id}>
                    <td className="cell-strong">{sensor.name}</td>
                    <td>{sensor.code}</td>
                    <td>{sensor.thresholdCm} cm</td>
                    <td>{sensor.latitude}, {sensor.longitude}</td>
                    <td className="cell-actions">
                      <button type="button" className="btn btn-secondary btn-sm" onClick={() => openDrawer(sensor)}>Edit</button>
                      <button type="button" className="btn btn-danger btn-sm" onClick={() => handleDelete(sensor)}>Remove</button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      <AreaDrawer open={editing !== null} title={editing?.id ? 'Edit sensor' : 'Add sensor'} onClose={closeDrawer}>
        <form className="form" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Location name</span>
            <input name="name" required value={form.name} onChange={handleChange} />
          </label>
          <label className="field">
            <span className="field-label">Sensor ID</span>
            <input name="code" required value={form.code} onChange={handleChange} />
          </label>
          <label className="field">
            <span className="field-label">Flood threshold (cm)</span>
            <input name="thresholdCm" type="number" min="1" step="any" required value={form.thresholdCm} onChange={handleChange} />
          </label>
          <div className="field-row">
            <label className="field">
              <span className="field-label">Latitude</span>
              <input name="latitude" type="number" step="any" required value={form.latitude} onChange={handleChange} />
            </label>
            <label className="field">
              <span className="field-label">Longitude</span>
              <input name="longitude" type="number" step="any" required value={form.longitude} onChange={handleChange} />
            </label>
          </div>
          {formError && <p className="form-error" role="alert">{formError}</p>}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save sensor'}
          </button>
        </form>
      </AreaDrawer>
    </>
  );
}