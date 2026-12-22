import { Navigate, useLocation } from "react-router-dom";
import { useSelector } from "react-redux";

export default function ProtectedRoute({ children }) {
  const location = useLocation();
  const { user, isHydrating } = useSelector((state) => state.auth);

  if (isHydrating) {
    return <div style={{ padding: "2rem" }}>Restoring session...</div>;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return children;
}
