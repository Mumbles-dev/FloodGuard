import { CircleCheck, ShieldCheck, TrendingUp, TriangleAlert, Waves, WifiOff } from 'lucide-react';
import { MapContainer, TileLayer } from 'react-leaflet';

const CITY_CENTER = [14.7, 121.0]; // Caloocan City (approximate)

const LEGEND = [
  ['Flooded', '#B91C1C', '#FEF2F2', TriangleAlert],
  ['Rising', '#B45309', '#FFFBEB', TrendingUp],
  ['Normal', '#15803D', '#F0FDF4', CircleCheck],
  ['Offline', '#4B5563', '#F3F4F6', WifiOff],
];

// Decorative map preview: no data, no interaction
function MapPreview() {
  return (
    <div className="preview">
      <div className="preview-head">
        <h2>Sensor map</h2>
        <p>Caloocan City</p>
      </div>
      <MapContainer
        className="preview-map"
        center={CITY_CENTER}
        zoom={12}
        zoomControl={false}
        dragging={false}
        touchZoom={false}
        doubleClickZoom={false}
        scrollWheelZoom={false}
        boxZoom={false}
        keyboard={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
      </MapContainer>
      <ul className="legend">
        {LEGEND.map(([label, color, bg, Icon]) => (
          <li key={label} style={{ color }}>
            <span style={{ background: bg }}><Icon size={12} aria-hidden="true" /></span>
            {label}
          </li>
        ))}
      </ul>
    </div>
  );
}

// UI only. Pass these props in when authentication is connected.
export default function Login({ onGoogleSignIn, loading = false, error = '' }) {
  return (
    <div className="login">
      <header className="topbar">
        <span className="logo"><Waves size={22} aria-hidden="true" /></span>
        <span className="brand">FloodWatch</span>
        <span className="tag">ADMIN</span>
        <span className="city">Caloocan City</span>
        <span className="secure"><ShieldCheck size={16} aria-hidden="true" />Secure administration</span>
      </header>

      <main className="split">
        <section className="intro">
          <p className="eyebrow">CALOOCAN CITY</p>
          <p className="headline">A clearer view.<br />A faster response.</p>
          <p className="lead">Keep sensors connected, water levels in view, and your community one step ahead.</p>
          <MapPreview />
          <p className="caption">One workspace for your entire sensor network.</p>
        </section>

        <section className="signin">
          <div className="signin-box">
            <div>
              <p className="eyebrow">ADMIN PORTAL</p>
              <h1>Welcome back</h1>
              <p className="signin-sub">Sign in to manage your flood monitoring network.</p>
            </div>

            {error && <p className="error" role="alert">{error}</p>}

            <button type="button" className="google" onClick={onGoogleSignIn} disabled={loading} aria-busy={loading}>
              {loading ? 'Signing in…' : 'Sign in with Google'}
            </button>

            <div className="notice">
              <h2>Authorized personnel only</h2>
              <p>Need access? Contact your system administrator.</p>
            </div>

            <p className="fineprint">FloodWatch · Secure sensor administration</p>
          </div>
        </section>
      </main>
    </div>
  );
}