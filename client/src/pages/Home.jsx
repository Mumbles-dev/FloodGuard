import { useState } from 'react';
import FloodMap from '../components/Floodmap.jsx';
import SensorDetail from '../components/SensorDetail.jsx';
import SensorList from '../components/SensorList.jsx';
import StatusSummary from '../components/StatusSummary.jsx';
import ViewToggle from '../components/ViewToggle.jsx';
import { useIsMobile } from '../hooks/useIsMobile.js';

export default function Home({ sensors, thresholds }) {
  const isMobile = useIsMobile();
  const [view, setView] = useState('list');
  const [selectedId, setSelectedId] = useState(null);
  const selected = sensors?.find((s) => s.id === selectedId);

  const list = <SensorList sensors={sensors} selectedId={selectedId} onSelect={setSelectedId} isMobile={isMobile} />;
  const map = <FloodMap sensors={sensors ?? []} selectedId={selectedId} onSelect={setSelectedId} isMobile={isMobile} />;

  return (
    <>
      <div>
        <p className="eyebrow">CALOOCAN CITY</p>
        <h1>Flood monitoring</h1>
        <p className="subtitle">Water levels and sensor status across the city.</p>
      </div>
      <StatusSummary sensors={sensors} thresholds={thresholds} isMobile={isMobile} />

      {isMobile ? (
        <>
          <ViewToggle view={view} onChange={setView} />
          {view === 'list' ? list : map}
        </>
      ) : (
        <div className="columns">{list}{map}</div>
      )}

      {selected && <SensorDetail key={selected.id} sensor={selected} onClose={() => setSelectedId(null)} />}
    </>
  );
}