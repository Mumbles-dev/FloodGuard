import { Link, Route, Routes } from 'react-router-dom';
import { Info } from 'lucide-react';
import Navbar from './components/Navbar.jsx';
import AlertBanner from './components/AlertBanner.jsx';
import Home from './pages/Home.jsx';
import AreaDetails from './pages/AreaDetails.jsx';
import Alerts from './pages/Alerts.jsx';
import About from './pages/About.jsx';
import { useSensors } from './hooks/useSensors.js';

export default function App() {
  const data = useSensors();

  return (
    <>
      <Navbar updatedAt={data.updatedAt} error={data.error} />
      <main>
        <AlertBanner sensors={data.sensors} error={data.error} />
        <Routes>
          <Route path="/" element={<Home {...data} />} />
          <Route path="/areas/:id" element={<AreaDetails {...data} />} />
          <Route path="/alerts" element={<Alerts {...data} />} />
          <Route path="/about" element={<About />} />
          <Route path="*" element={<p>Page not found. <Link to="/">Go to home</Link></p>} />
        </Routes>
        <p className="footnote">
          <Info size={14} aria-hidden="true" />
          Depth thresholds are a guide only. Follow official local flood warnings.
        </p>
      </main>
    </>
  );
}