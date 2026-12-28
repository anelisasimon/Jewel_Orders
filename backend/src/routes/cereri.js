import { Router } from "express";
import { pool } from "../db.js";
import { requireAdmin } from "../middleware/auth.js";
import { creeazaNotificare } from "../notificari-db.js";
import { parseId, valideazaComanda } from "../validation.js";
import { COLOANE, mapCerere, pentruDB } from "./comenzi.js";

const router = Router();

// Cererile cu datele comenzii și ale clientului; clientul vede doar cererile lui, administratorul pe toate
const SELECT_CERERE = `
  SELECT r.*, c.titlu AS comanda_titlu, c.client AS comanda_client, u.nume AS cont_nume
  FROM cereri_modificare r
  JOIN comenzi c ON c.id = r.comanda_id
  JOIN users u ON u.id = r.user_id
`;

// GET /cereri?status=in_asteptare
router.get("/", async (req, res) => {
  const conditii = [];
  const parametri = [];
  if (req.user.rol !== "admin") {
    conditii.push("r.user_id = ?");
    parametri.push(req.user.id);
  }
  if (["in_asteptare", "aprobata", "respinsa"].includes(req.query.status)) {
    conditii.push("r.status = ?");
    parametri.push(req.query.status);
  }
  const where = conditii.length ? `WHERE ${conditii.join(" AND ")}` : "";
  const [rows] = await pool.query(`${SELECT_CERERE} ${where} ORDER BY r.id DESC`, parametri);
  res.json(rows.map(mapCerere));
});

// Încarcă o cerere în așteptare sau răspunde cu 400 / 404 / 409
async function cerereInAsteptare(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Id invalid" });
    return null;
  }
  const [rows] = await pool.query(`${SELECT_CERERE} WHERE r.id = ?`, [id]);
  if (rows.length === 0) {
    res.status(404).json({ error: "Cererea nu există" });
    return null;
  }
  if (rows[0].status !== "in_asteptare") {
    res.status(409).json({ error: "Cererea a fost deja rezolvată" });
    return null;
  }
  return mapCerere(rows[0]);
}

// POST /cereri/:id/aproba (doar administratorul): modificarea cerută se aplică comenzii
router.post("/:id/aproba", requireAdmin, async (req, res) => {
  const cerere = await cerereInAsteptare(req, res);
  if (!cerere) return;

  const [comenzi] = await pool.query("SELECT * FROM comenzi WHERE id = ?", [cerere.comanda_id]);
  const comanda = comenzi[0];
  // Se verifică din nou: între cerere și aprobare comanda s-ar fi putut schimba (de exemplu plătită)
  const { erori, date } = valideazaComanda(cerere.modificari, { partial: true, existent: { ...comanda, produsId: comanda.produs_id } });
  if (erori.length > 0) {
    return res.status(400).json({ error: `Cererea nu mai poate fi aplicată: ${erori.join("; ")}` });
  }
  if (comanda.plata_status === "platita" && ["pret", "cantitate", "plata_metoda"].some((k) => k in date)) {
    return res.status(400).json({ error: "Comanda a fost între timp plătită: prețul, cantitatea și plata nu se mai pot schimba. Respinge cererea." });
  }

  const chei = Object.keys(date).filter((k) => k in COLOANE);
  const set = chei.map((k) => `${COLOANE[k]} = ?`).join(", ");
  await pool.query(`UPDATE comenzi SET ${set} WHERE id = ?`, [...chei.map((k) => pentruDB(k, date[k])), comanda.id]);
  await pool.query("UPDATE cereri_modificare SET status = 'aprobata', rezolvata_la = NOW(), raspuns = ? WHERE id = ?", [
    String(req.body?.raspuns ?? "").trim().slice(0, 300),
    cerere.id,
  ]);
  await creeazaNotificare({
    userId: cerere.user_id,
    comandaId: comanda.id,
    subiect: "Cererea ta de modificare a fost aprobată",
    mesaj: `Modificarea cerută la comanda „${comanda.titlu}” a fost aprobată și aplicată.`,
  });
  const [rows] = await pool.query(`${SELECT_CERERE} WHERE r.id = ?`, [cerere.id]);
  res.json(mapCerere(rows[0]));
});

// POST /cereri/:id/respinge (doar administratorul): comanda rămâne neschimbată
router.post("/:id/respinge", requireAdmin, async (req, res) => {
  const cerere = await cerereInAsteptare(req, res);
  if (!cerere) return;
  const raspuns = String(req.body?.raspuns ?? "").trim();
  if (raspuns.length > 300) {
    return res.status(400).json({ error: "raspuns are maximum 300 de caractere" });
  }
  await pool.query("UPDATE cereri_modificare SET status = 'respinsa', rezolvata_la = NOW(), raspuns = ? WHERE id = ?", [raspuns, cerere.id]);
  await creeazaNotificare({
    userId: cerere.user_id,
    comandaId: cerere.comanda_id,
    subiect: "Cererea ta de modificare a fost respinsă",
    mesaj: `Cererea la comanda „${cerere.comanda_titlu}” a fost respinsă.${raspuns ? ` Motiv: ${raspuns}` : ""}`,
  });
  const [rows] = await pool.query(`${SELECT_CERERE} WHERE r.id = ?`, [cerere.id]);
  res.json(mapCerere(rows[0]));
});

export default router;
