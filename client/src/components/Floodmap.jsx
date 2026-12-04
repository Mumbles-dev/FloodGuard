import { useEffect } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import L from 'leaflet';
import { MapContainer, TileLayer, Marker, Tooltip, useMap } from 'react-leaflet';
import StatusBadge, { STATUS, STATUS_ORDER } from './StatusBadge.jsx';

// Change these to show a different city
const CITY_CENTER = [14.7, 121.0]; // Caloocan City (approximate), [latitude, longitude]
const CITY_ZOOM = 12;
const PHILIPPINES_BOUNDS = [[4.2, 116.0], [21.5, 127.0]]; // southwest, northeast

// Round marker with the status icon, so status does not rely on color alone
function markerIcon(status, selected) {
  const { color, Icon } = STATUS[status];
  const size = selected ? 40 : 32;
  return L.divIcon({
    className: 'sensor-marker',
    iconSize: [size, size],
    html: renderToStaticMarkup(
      <span style={{ background: color }}><Icon size={16} color="#fff" aria-hidden="true" /></span>,
    ),
  });
}

// Zooms to the sensors, and re-fits only when their locations change
function FitToSensors({ sensors }) {
  const map = useMap();
  const key = sensors.map((s) => `${s.latitude},${s.longitude}`).sort().join('|');
  useEffect(() => {
    if (!key) return;
    map.fitBounds(key.split('|').map((p) => p.split(',').map(Number)), { padding: [40, 40], maxZoom: 15 });
  }, [key, map]);
  return null;
}

export default function FloodMap({ sensors, selectedId, onSelect, isMobile }) {
  return (
    <section className="card map-card">
      <div className="card-head">
        <h2>{isMobile ? 'Sensor map' : 'Caloocan City sensor map'}</h2>
        <p className="meta">Select a marker for sensor details</p>
      </div>
      <MapContainer
        className="map"
        center={CITY_CENTER}
        zoom={CITY_ZOOM}
        minZoom={5}
        maxBounds={PHILIPPINES_BOUNDS}
        maxBoundsViscosity={1}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <FitToSensors sensors={sensors} />
        {sensors.map((s) => (
          <Marker
            key={s.id}
            position={[s.latitude, s.longitude]}
            icon={markerIcon(s.status, s.id === selectedId)}
            title={`${s.name}: ${STATUS[s.status].label}`}
            eventHandlers={{
              click: () => onSelect?.(s.id),
              keypress: (e) => { if (e.originalEvent.key === 'Enter') onSelect?.(s.id); },
            }}
          >
            <Tooltip>
              {s.name}: {STATUS[s.status].label}
              {s.status !== 'offline' && `, ${s.depthCm} cm`}
            </Tooltip>
          </Marker>
        ))}
      </MapContainer>
      <div className="legend">{(isMobile ? ['flooded', 'rising', 'normal', 'offline'] : STATUS_ORDER).map((k) => <StatusBadge key={k} status={k} />)}</div>
    </section>
  );
}