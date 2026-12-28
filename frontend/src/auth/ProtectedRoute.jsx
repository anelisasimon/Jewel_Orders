import { Navigate, Outlet, useLocation, useOutletContext } from "react-router-dom";
import { useAuth } from "./AuthContext.jsx";

// Înconjoară rutele private; trimite la /login și reține pagina cerută
export default function ProtectedRoute() {
  const { user, verificare } = useAuth();
  const location = useLocation();
  const context = useOutletContext(); // vine din Layout (showToast); trebuie transmis mai departe

  if (verificare) return <p className="info">Se verifică sesiunea...</p>;

  if (!user) {
    return <Navigate to="/login" replace state={{ from: location }} />;
  }

  return <Outlet context={context} />;
}
