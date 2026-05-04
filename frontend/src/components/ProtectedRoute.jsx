import { Navigate, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext";

function ProtectedRoute({ children, requireProfile = false }) {
  const { isAuthenticated, isBootstrapping, profileComplete } = useAuth();
  const location = useLocation();

  if (isBootstrapping) {
    return <p className="page-status">Checking session...</p>;
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" replace state={{ from: location.pathname }} />;
  }

  if (requireProfile && !profileComplete) {
    return <Navigate to="/profile" replace state={{ from: location.pathname }} />;
  }

  return children;
}

export default ProtectedRoute;
