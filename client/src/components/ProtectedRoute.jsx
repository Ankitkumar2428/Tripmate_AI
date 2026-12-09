import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Sparkles } from 'lucide-react';

export default function ProtectedRoute({ children }) {
  const { isAuthenticated, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#060914]">
        <div className="glass-card rounded-2xl px-6 py-5 flex items-center gap-3">
          <Sparkles className="w-5 h-5 text-cyan-400 animate-spin" />
          <span className="text-sm text-slate-300 font-medium">Verifying your session...</span>
        </div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
