import { Navigate, useLocation, Link } from 'react-router-dom';
import { ShieldAlert } from 'lucide-react';
import { useAuth } from '../../context/AuthContext';
import { PageLoader } from '../common/Spinner';

export function AdminRoute({ children }) {
  const { isAuthenticated, isAdmin, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <PageLoader label="Checking administrator access..." />;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (!isAdmin) {
    return (
      <div className="container-editorial flex min-h-[60vh] flex-col items-center justify-center py-20 text-center">
        <ShieldAlert size={36} className="mb-4 text-burgundy" strokeWidth={1.3} />
        <h1 className="font-serif text-4xl font-medium text-charcoal">Access Restricted</h1>
        <p className="mt-3 max-w-md text-sm text-stone">
          The Cart Flow management console is reserved for authorized administrators.
        </p>
        <Link to="/" className="btn-primary mt-6">
          Return to Storefront
        </Link>
      </div>
    );
  }

  return children;
}
