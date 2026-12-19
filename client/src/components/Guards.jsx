import { Navigate, useLocation } from '../lib/router';
import { useAuth } from '../context/AuthContext';
import { Spinner } from './ui';

// Logged-out visitors are sent to /login, then brought back here after logging in
export function RequireAuth({ children }) {
  const { user, loading } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname + location.search }} />;
  return children;
}

// Admin pages: non-admins never see them, even by typing the URL.
// (The server checks the role again on every admin request.)
export function RequireAdmin({ children }) {
  const { user, loading, isAdmin } = useAuth();
  const location = useLocation();
  if (loading) return <Spinner />;
  if (!user) return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  if (!isAdmin) return <Navigate to="/" replace state={{ denied: true }} />;
  return children;
}
