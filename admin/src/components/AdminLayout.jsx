import { Link, Outlet, useNavigate } from 'react-router-dom';
import { Waves } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { useAsync } from '../hooks/useAsync.js';
import { api } from '../services/api.js';
import Sidebar from './Sidebar.jsx';

export default function AdminLayout() {
  const { session, signOut } = useAuth();
  const navigate = useNavigate();
  const { data: watershed, error } = useAsync(api.getWatershed);

  const userName =
    session?.user?.user_metadata?.full_name ||
    session?.user?.user_metadata?.name ||
    session?.user?.email ||
    'Admin';

  const handleLogout = async () => {
    await signOut();
    navigate('/login', { replace: true });
  };

  return (
    <div className="admin app-shell">
      <header className="topbar">
        <Link to="/dashboard" className="brand">
          <span className="brand-mark">
            <Waves size={22} strokeWidth={1.8} aria-hidden="true" />
          </span>
          <span className="brand-name">FloodWatch</span>
        </Link>
        <span className="badge badge-admin">ADMIN</span>

        <span className="topbar-spacer">{watershed?.name}</span>
        <span className={error ? 'status-text tone-danger' : 'status-text tone-success'}>
          {error ? 'System unreachable' : 'System connected'}
        </span>
        <span className="topbar-divider">|</span>
        <span className="topbar-user">{userName}</span>
        <button type="button" className="btn btn-ghost btn-sm" onClick={handleLogout}>
          Sign out
        </button>
      </header>

      <div className="app-body">
        <Sidebar watershed={watershed} />
        <main className="main">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
