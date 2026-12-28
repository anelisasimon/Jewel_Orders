import jwt from "jsonwebtoken";

// Protejează rutele: cere antetul "Authorization: Bearer <token>"
export function requireAuth(req, res, next) {
  const header = req.headers.authorization || "";
  const [tip, token] = header.split(" ");

  if (tip !== "Bearer" || !token) {
    return res.status(401).json({ error: "Autentificare necesară" });
  }

  try {
    const payload = jwt.verify(token, process.env.JWT_SECRET);
    // Singura sursă de încredere pentru id-ul utilizatorului
    req.user = { id: payload.sub, email: payload.email, rol: payload.rol || "client" };
    next();
  } catch {
    return res.status(401).json({ error: "Token invalid sau expirat" });
  }
}

// Rutele rezervate atelierului (admin); se folosește după requireAuth
export function requireAdmin(req, res, next) {
  if (req.user?.rol !== "admin") {
    return res.status(403).json({ error: "Acces permis doar administratorului" });
  }
  next();
}
