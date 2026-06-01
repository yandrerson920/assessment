import { Navigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

interface ProtectedRouteProps {
  children: React.ReactNode;
  requireManager?: boolean;
}

// Higher-order component that enforces authentication and role-based access
// Redirects to login if not authenticated, or to home if manager access required but user is customer
export default function ProtectedRoute({ children, requireManager = false }: ProtectedRouteProps) {
  const { isAuthenticated, isManager } = useAuth();

  if (!isAuthenticated) {
    return <Navigate to="/login" replace />;
  }

  if (requireManager && !isManager) {
    // User is authenticated but not a manager - redirect to menu
    return <Navigate to="/menu" replace />;
  }

  return <>{children}</>;
}
