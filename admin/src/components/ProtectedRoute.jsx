import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';

// DEV ONLY: set VITE_BYPASS_AUTH=true in .env to skip the login while building the UI.
// Set it to false (or delete the line) once authentication is connected.
const BYPASS_AUTH = import.meta.env.VITE_BYPASS_AUTH === 'true';

export default function ProtectedRoute() {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (BYPASS_AUTH) return <Outlet />;

  if (loading) return <div className="screen-message">Checking your session…</div>;
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />;
  return <Outlet />;
}