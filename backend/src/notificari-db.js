import { pool } from "./db.js";

// Creează un mesaj pentru un utilizator. Tipul "email" este SIMULAT: se salvează în baza de date
// (și se vede în aplicație, pagina Notificări) și se scrie în consolă; nu se trimite nimic pe internet.
export async function creeazaNotificare({ userId, comandaId = null, tip = "info", subiect, mesaj, catre = null }) {
  await pool.query(
    "INSERT INTO notificari (user_id, comanda_id, tip, subiect, mesaj, catre) VALUES (?, ?, ?, ?, ?, ?)",
    [userId, comandaId, tip, subiect, mesaj, catre]
  );
  if (tip === "email") console.log(`[e-mail simulat] către ${catre}: ${subiect}`);
}
