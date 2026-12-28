import { Router } from "express";
import { pool } from "../db.js";
import { parseId, valideazaComanda } from "../validation.js";

const router = Router();

// Regula de proprietate: fiecare interogare filtrează după req.user.id,
// adică după id-ul din token, niciodată după un user_id trimis de client.

// JOIN cu categorii, ca răspunsul să conțină și numele categoriei
const SELECT_COMANDA = `
  SELECT c.id, c.titlu, c.tip, c.prioritate, c.client, c.etapa, c.gata, c.termen, c.pret,
         c.produs_id, c.descriere, c.livrare, c.adresa, c.categorie_id,
         k.nume AS categorie_nume, c.created_at
  FROM comenzi c
  LEFT JOIN categorii k ON k.id = c.categorie_id
`;

// Cheile primite de la client (validate) și coloanele lor din tabel.
// Numele coloanelor din UPDATE vin de aici, nu din ce trimite clientul.
const COLOANE = {
  titlu: "titlu",
  tip: "tip",
  prioritate: "prioritate",
  client: "client",
  etapa: "etapa",
  gata: "gata",
  termen: "termen",
  pret: "pret",
  produsId: "produs_id",
  descriere: "descriere",
  livrare: "livrare",
  adresa: "adresa",
  categorie_id: "categorie_id",
};

// MariaDB întoarce BOOLEAN ca 0 sau 1 și DATE gol ca NULL; frontendul așteaptă true/false și ""
function mapComanda(row) {
  const { produs_id, termen, ...rest } = row;
  return { ...rest, gata: Boolean(row.gata), termen: termen ?? "", produsId: produs_id };
}

// "" (fără termen) se salvează ca NULL
const pentruDB = (cheie, valoare) => (cheie === "termen" && valoare === "" ? null : valoare);

async function getComanda(id, userId) {
  const [rows] = await pool.query(`${SELECT_COMANDA} WHERE c.id = ? AND c.user_id = ?`, [id, userId]);
  return rows.length ? mapComanda(rows[0]) : null;
}

// Validează :id și încarcă comanda, sau răspunde cu 400 / 404
async function loadComanda(req, res) {
  const id = parseId(req.params.id);
  if (!id) {
    res.status(400).json({ error: "Id invalid" });
    return null;
  }
  const comanda = await getComanda(id, req.user.id);
  if (!comanda) {
    res.status(404).json({ error: "Comanda nu există" });
    return null;
  }
  return comanda;
}

// GET /comenzi (întâi cele active, apoi cele livrate; cele mai noi primele)
router.get("/", async (req, res) => {
  const [rows] = await pool.query(
    `${SELECT_COMANDA} WHERE c.user_id = ? ORDER BY c.gata ASC, c.created_at DESC, c.id DESC`,
    [req.user.id]
  );
  res.json(rows.map(mapComanda));
});

// GET /comenzi/:id
router.get("/:id", async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (comanda) res.json(comanda);
});

// POST /comenzi
router.post("/", async (req, res) => {
  const { erori, date } = valideazaComanda(req.body ?? {});
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }
  // Semnele de întrebare țin datele în afara textului SQL: fără SQL injection
  const [result] = await pool.query(
    `INSERT INTO comenzi
       (user_id, categorie_id, titlu, tip, prioritate, client, etapa, gata, termen, pret, produs_id, descriere, livrare, adresa)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
    [
      req.user.id,
      date.categorie_id,
      date.titlu,
      date.tip,
      date.prioritate,
      date.client,
      date.etapa,
      date.gata,
      pentruDB("termen", date.termen),
      date.pret,
      date.produsId,
      date.descriere,
      date.livrare,
      date.adresa,
    ]
  );
  res.status(201).json(await getComanda(result.insertId, req.user.id));
});

// PATCH /comenzi/:id (modificare parțială)
router.patch("/:id", async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (!comanda) return;

  const { erori, date } = valideazaComanda(req.body ?? {}, { partial: true, existent: comanda });
  if (erori.length > 0) {
    return res.status(400).json({ error: erori.join("; ") });
  }

  const chei = Object.keys(date).filter((k) => k in COLOANE); // doar câmpurile acceptate de valideazaComanda
  if (chei.length === 0) {
    return res.status(400).json({ error: "Nimic de actualizat" });
  }

  const set = chei.map((k) => `${COLOANE[k]} = ?`).join(", ");
  await pool.query(`UPDATE comenzi SET ${set} WHERE id = ? AND user_id = ?`, [
    ...chei.map((k) => pentruDB(k, date[k])),
    comanda.id,
    req.user.id,
  ]);
  res.json(await getComanda(comanda.id, req.user.id));
});

// DELETE /comenzi/:id
router.delete("/:id", async (req, res) => {
  const comanda = await loadComanda(req, res);
  if (!comanda) return;
  await pool.query("DELETE FROM comenzi WHERE id = ? AND user_id = ?", [comanda.id, req.user.id]);
  res.status(204).end();
});

export default router;
