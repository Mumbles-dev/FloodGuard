import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function ProtectedRoute({ children }) {
  const { authorized, loading } = useAuth();

  if (loading) {
    return (
      <div className="admin app-shell">
        <main className="main">
          <div className="state-message">Checking session…</div>
        </main>
      </div>
    );
  }
  if (!authorized) return <Navigate to="/login" replace />;

  return children;
}
