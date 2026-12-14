import { Navigate } from "react-router-dom";

function ProtectedRoute({ children }) {
  const isLoggedIn = Boolean(localStorage.getItem('adminToken'));
  return isLoggedIn ? children : <Navigate to="/admin/login" />;
}

export default ProtectedRoute;
