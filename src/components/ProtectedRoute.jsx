import { useSelector } from "react-redux";
import { Navigate } from "react-router-dom";

const ProtectedRoute = ({ children, role }) => {
  const { user } = useSelector((state) => state.auth);

  // Not logged in → redirect to login
  if (!user) {
    console.info('[ProtectedRoute] No user, redirecting to /login');
    return <Navigate to="/login" />;
  }

  // If role-based protection is applied
  if (role && user.user.role !== role) {
    console.info('[ProtectedRoute] User role mismatch, redirecting to /login', { expectedRole: role, userRole: user.user.role });
    return <Navigate to="/login" />;
  }

  return children;
};

export default ProtectedRoute;
