import { Route, Routes } from "react-router-dom";
import Layout from "./components/Layout.jsx";
import ProtectedRoute from "./auth/ProtectedRoute.jsx";
import ComenziPage from "./pages/ComenziPage.jsx";
import ComandaDetaliuPage from "./pages/ComandaDetaliuPage.jsx";
import DesprePage from "./pages/DesprePage.jsx";
import LoginPage from "./pages/LoginPage.jsx";
import RegisterPage from "./pages/RegisterPage.jsx";
import NotFoundPage from "./pages/NotFoundPage.jsx";

// Harta rutelor. Layout înconjoară fiecare pagină.
// Resursa din tw.json este "comenzi", deci detaliul este /comenzi/:id
export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        {/* Publice */}
        <Route path="/despre" element={<DesprePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<RegisterPage />} />

        {/* Private: doar pentru utilizatori autentificați */}
        <Route element={<ProtectedRoute />}>
          <Route path="/" element={<ComenziPage />} />
          <Route path="/comenzi/:id" element={<ComandaDetaliuPage />} />
        </Route>

        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  );
}
