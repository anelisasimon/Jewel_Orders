import { Navigate, Outlet, useOutletContext } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

// Rute rezervate administratorului; se pune în interiorul lui ProtectedRoute.
// Un client care deschide /admin direct este dus la lista lui de comenzi.
export default function AdminRoute() {
  const { esteAdmin } = useAuth();
  const context = useOutletContext(); // se transmite mai departe, ca la ProtectedRoute

  if (!esteAdmin) return <Navigate to="/" replace />;
  return <Outlet context={context} />;
}
