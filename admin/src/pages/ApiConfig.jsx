import { useEffect, useState } from 'react';
import PageHeader from '../components/PageHeader.jsx';
import StateMessage from '../components/StateMessage.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api } from '../services/api.js';

export default function ApiConfig() {
  const { data: config, loading, error, reload } = useAsync(api.getApiConfig);
  const [form, setForm] = useState({ ingestUrl: '', pollIntervalSec: '', offlineAfterMin: '' });
  const [apiKey, setApiKey] = useState('');
  const [message, setMessage] = useState('');
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!config) return;
    setForm({
      ingestUrl: config.ingestUrl ?? '',
      pollIntervalSec: config.pollIntervalSec ?? '',
      offlineAfterMin: config.offlineAfterMin ?? '',
    });
    setApiKey(config.apiKeyMasked ?? '');
  }, [config]);

  const handleChange = (e) => setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));

  const handleSubmit = async (e) => {
    e.preventDefault();
    setSaving(true);
    setMessage('');
    try {
      await api.updateApiConfig({
        ...form,
        pollIntervalSec: Number(form.pollIntervalSec),
        offlineAfterMin: Number(form.offlineAfterMin),
      });
      setMessage('Changes saved.');
    } catch (err) {
      setMessage(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleRegenerate = async () => {
    if (!window.confirm('Generate a new key? Devices using the current key will stop reporting.')) return;
    try {
      const { apiKey: newKey } = await api.regenerateApiKey();
      setApiKey(newKey);
      setMessage('New key generated. Copy it now — it will not be shown again.');
    } catch (err) {
      setMessage(err.message);
    }
  };

  return (
    <>
      <PageHeader title="API Config" description="Control how sensors send data to FloodWatch." />
      <StateMessage loading={loading && !config} error={error} onRetry={reload} />

      {config && (
        <form className="card panel form form-narrow" onSubmit={handleSubmit}>
          <label className="field">
            <span className="field-label">Data ingestion URL</span>
            <input name="ingestUrl" type="url" required value={form.ingestUrl} onChange={handleChange} />
          </label>

          <div className="field">
            <span className="field-label">API key</span>
            <div className="field-inline">
              <input readOnly value={apiKey} className="mono-input" aria-label="API key" />
              <button type="button" className="btn btn-secondary" onClick={handleRegenerate}>
                Generate new key
              </button>
            </div>
          </div>

          <div className="field-row">
            <label className="field">
              <span className="field-label">Refresh interval (seconds)</span>
              <input name="pollIntervalSec" type="number" min="5" required value={form.pollIntervalSec} onChange={handleChange} />
            </label>
            <label className="field">
              <span className="field-label">Mark offline after (minutes)</span>
              <input name="offlineAfterMin" type="number" min="1" required value={form.offlineAfterMin} onChange={handleChange} />
            </label>
          </div>

          {message && <p className="form-note" role="status">{message}</p>}
          <button type="submit" className="btn btn-primary" disabled={saving}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </form>
      )}
    </>
  );
}