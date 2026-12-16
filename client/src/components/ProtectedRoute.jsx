import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext";
import homePath from "../utils/homePath";

const ProtectedRoute = ({ roles, children }) => {
  const { user, loading } = useAuth();

  if (loading) return <p className="p-6">Loading...</p>;

  if (!user) return <Navigate to="/login" replace />;

  // logged in but wrong role → send them to their own page
  if (roles && !roles.includes(user.role)) {
    return <Navigate to={homePath(user.role)} replace />;
  }

  return children;
};

export default ProtectedRoute;